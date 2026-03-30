const nodemailer = require('nodemailer');

const createTransporter = async () => {
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        return nodemailer.createTransport({
            service: 'gmail', // or customize based on provider
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    } else {
        // Fallback to ethereal test account if no real credentials exist
        const testAccount = await nodemailer.createTestAccount();
        return nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false, 
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
    }
};

const sendOverdueInvoiceEmail = async (email, userName, vehicleName, returnDate, baseRent, penaltyAmount) => {
    try {
        const transporter = await createTransporter();
        
        const mailOptions = {
            from: '"RentWheels Admin" <admin@rentwheels.com>',
            to: email,
            subject: `Action Required: Your Rental is Overdue - Invoice`,
            html: `
                <h3>Hello ${userName},</h3>
                <p>This is an automated notification to let you know that your rental for the <strong>${vehicleName}</strong> is currently overdue.</p>
                <p>The original return date was <strong>${new Date(returnDate).toDateString()}</strong>.</p>
                
                <hr />
                <h4>Penalty Invoice Summary</h4>
                <ul>
                    <li>Current Base Rent: ₹${parseFloat(baseRent).toFixed(2)}</li>
                    <li><strong>Extra Penalty Amount (5%): ₹${parseFloat(penaltyAmount).toFixed(2)}</strong></li>
                </ul>
                <hr />
                
                <p>Please return the vehicle immediately and pay the <strong>extra ₹${parseFloat(penaltyAmount).toFixed(2)}</strong> penalty amount.</p>
                <p>Thank you,<br>RentWheels Team</p>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Overdue email sent to ${email}. Message ID: ${info.messageId}`);
        if(info.messageId && !process.env.EMAIL_USER) {
            console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
        }
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

// Send contact form message to admin
const sendContactMessage = async (name, email, phone, message) => {
    try {
        const transporter = await createTransporter();
        
        const adminEmail = 'rentwheels345@gmail.com';
        
        const mailOptions = {
            from: `"RentWheels Contact Form" <${email}>`,
            to: adminEmail,
            subject: `New Contact Form Submission from ${name}`,
            html: `
                <h3>New Contact Form Message</h3>
                <hr />
                <h4>Customer Details:</h4>
                <ul>
                    <li><strong>Name:</strong> ${name}</li>
                    <li><strong>Email:</strong> ${email}</li>
                    <li><strong>Phone:</strong> ${phone || 'Not provided'}</li>
                </ul>
                <hr />
                <h4>Message:</h4>
                <p>${message}</p>
                <hr />
                <p><small>Sent from RentWheels Contact Form</small></p>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Contact form email sent to ${adminEmail}. Message ID: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending contact email:', error);
        return { success: false, error: error.message };
    }
};

// Send payment notification to admin with screenshot
const sendPaymentNotification = async ({ to, userName, userEmail, vehicleName, vehicleBrand, bookingId, pickupDate, returnDate, totalCost, transactionId, paymentProof }) => {
    try {
        const transporter = await createTransporter();
        
        const mailOptions = {
            from: '"RentWheels Booking" <admin@rentwheels.com>',
            to: to,
            subject: `New Booking Payment - ${vehicleBrand} ${vehicleName} - Booking #${bookingId}`,
            html: `
                <h3>New Booking Payment Received</h3>
                <hr />
                <h4>Customer Details:</h4>
                <ul>
                    <li><strong>Name:</strong> ${userName}</li>
                    <li><strong>Email:</strong> ${userEmail}</li>
                </ul>
                <hr />
                <h4>Booking Details:</h4>
                <ul>
                    <li><strong>Booking ID:</strong> ${bookingId}</li>
                    <li><strong>Vehicle:</strong> ${vehicleBrand} ${vehicleName}</li>
                    <li><strong>Pickup Date:</strong> ${new Date(pickupDate).toDateString()}</li>
                    <li><strong>Return Date:</strong> ${new Date(returnDate).toDateString()}</li>
                    <li><strong>Total Cost:</strong> ₹${parseFloat(totalCost).toFixed(2)}</li>
                    <li><strong>Transaction ID:</strong> ${transactionId}</li>
                </ul>
                <hr />
                <p><strong>Payment Screenshot:</strong> See attached image below.</p>
                <hr />
                <p><small>Sent from RentWheels Booking System</small></p>
            `,
            attachments: paymentProof ? [
                {
                    filename: 'payment-screenshot.jpg',
                    content: paymentProof.split(',')[1],
                    encoding: 'base64'
                }
            ] : []
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Payment notification email sent. Message ID: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending payment notification email:', error);
        return { success: false, error: error.message };
    }
};

module.exports = {
    sendOverdueInvoiceEmail,
    sendContactMessage,
    sendPaymentNotification
};
