const { startCronJobs } = require('./services/cronJobs');
console.log("Triggering startCronJobs...");
startCronJobs();
// The cron job is just scheduled. Wait, to test it, we need to extract the callback.
