/**
 * One-off: remove specific customers and all of their bookings (+ related rows).
 * Users: 15 ramu, 18 deepak, 19 siva, 20 Fathima Nida M
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const db = require('../config/db');

const USER_IDS = [15, 18, 19, 20];

async function tableExists(conn, name) {
    const [rows] = await conn.execute(
        `SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1`,
        [name]
    );
    return rows.length > 0;
}

async function safeExecute(conn, sql, params = []) {
    try {
        const [r] = await conn.execute(sql, params);
        return r;
    } catch (e) {
        if (e.code === 'ER_NO_SUCH_TABLE') return null;
        throw e;
    }
}

async function run() {
    const placeholders = USER_IDS.map(() => '?').join(',');
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        const [users] = await conn.execute(
            `SELECT id, name, email, role FROM users WHERE id IN (${placeholders})`,
            USER_IDS
        );
        if (users.length === 0) {
            console.log('No matching users found (ids may differ in your DB).');
            await conn.rollback();
            return;
        }
        const nonUser = users.filter((u) => u.role !== 'USER');
        if (nonUser.length > 0) {
            console.error('Refusing to delete non-USER rows:', nonUser);
            await conn.rollback();
            return;
        }
        console.log('Deleting users:', users.map((u) => `${u.id} ${u.email}`).join(', '));

        const [bookRows] = await conn.execute(
            `SELECT id, vehicle_id, status FROM bookings WHERE user_id IN (${placeholders})`,
            USER_IDS
        );
        const bookingIds = bookRows.map((b) => b.id);
        const vehicleIds = [...new Set(bookRows.map((b) => b.vehicle_id))];

        console.log('Bookings to remove:', bookingIds.length, bookingIds);

        if (bookingIds.length > 0) {
            const bph = bookingIds.map(() => '?').join(',');
            if (await tableExists(conn, 'vehicle_returns')) {
                const r = await safeExecute(
                    conn,
                    `DELETE FROM vehicle_returns WHERE booking_id IN (${bph})`,
                    bookingIds
                );
                console.log('vehicle_returns deleted (or skipped):', r?.affectedRows ?? 0);
            }
            if (await tableExists(conn, 'damage_bills')) {
                const r = await safeExecute(
                    conn,
                    `DELETE FROM damage_bills WHERE booking_id IN (${bph})`,
                    bookingIds
                );
                console.log('damage_bills deleted:', r?.affectedRows ?? 0);
            }
        }

        const [delBook] = await conn.execute(
            `DELETE FROM bookings WHERE user_id IN (${placeholders})`,
            USER_IDS
        );
        console.log('bookings deleted:', delBook.affectedRows);

        if (await tableExists(conn, 'cancellations')) {
            const r = await safeExecute(
                conn,
                `DELETE FROM cancellations WHERE user_id IN (${placeholders})`,
                USER_IDS
            );
            console.log('cancellations deleted:', r?.affectedRows ?? 0);
        }

        const [delUsers] = await conn.execute(
            `DELETE FROM users WHERE id IN (${placeholders}) AND role = 'USER'`,
            USER_IDS
        );
        console.log('users deleted:', delUsers.affectedRows);

        for (const vid of vehicleIds) {
            const [still] = await conn.execute(
                `SELECT id FROM bookings WHERE vehicle_id = ? AND status IN ('PENDING', 'CONFIRMED') LIMIT 1`,
                [vid]
            );
            if (still.length === 0) {
                await conn.execute(`UPDATE vehicles SET isAvailable = 1 WHERE id = ?`, [vid]);
                console.log('Vehicle', vid, 'marked available (no active bookings).');
            }
        }

        await conn.commit();
        console.log('Done.');
    } catch (e) {
        await conn.rollback();
        console.error(e);
        process.exitCode = 1;
    } finally {
        conn.release();
        process.exit();
    }
}

run();
