const { runOverdueCheck } = require('./services/cronJobs');

(async () => {
    console.log("Triggering runOverdueCheck manually...");
    await runOverdueCheck();
    process.exit(0);
})();
