/**
 * Cron Job Setup
 * Handles scheduled tasks for notifications
 */

const cron = require('node-cron');
const { runDueFeeChecker } = require('./reminderService');

// Get cron schedule from env (default: every hour)
// Format: "0 * * * *" = every hour at minute 0
const NOTIFICATION_CRON = process.env.NOTIFICATION_CRON || '0 * * * *';

let feeReminderJob = null;

/**
 * Start cron jobs
 */
const startCronJobs = () => {
  console.log('Starting cron jobs...');
  console.log(`Fee reminder schedule: ${NOTIFICATION_CRON}`);

  // Validate cron expression
  if (!cron.validate(NOTIFICATION_CRON)) {
    console.error(`Invalid cron expression: ${NOTIFICATION_CRON}`);
    console.error('Using default: 0 * * * * (every hour)');
    feeReminderJob = cron.schedule('0 * * * *', runDueFeeChecker);
  } else {
    feeReminderJob = cron.schedule(NOTIFICATION_CRON, async () => {
      try {
        await runDueFeeChecker();
      } catch (error) {
        console.error('Error in scheduled fee reminder:', error);
      }
    });
  }

  console.log('✓ Cron jobs started');
};

/**
 * Stop cron jobs
 */
const stopCronJobs = () => {
  if (feeReminderJob) {
    feeReminderJob.stop();
    console.log('Cron jobs stopped');
  }
};

module.exports = {
  startCronJobs,
  stopCronJobs,
};

