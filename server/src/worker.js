import { Queue, Worker } from 'bullmq';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { today } from './lib/dates.js';
import { logReminders } from './services/reminders.js';

const QUEUE = 'reminders';
const DAILY_AT_9_PM = '0 21 * * *';

if (!config.redisUrl) {
  console.error('The reminder worker needs REDIS_URL. Set it in .env.');
  process.exit(1);
}

const connection = { url: config.redisUrl };
const jobOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: 30,
  removeOnFail: 30,
};

const queue = new Queue(QUEUE, { connection });
const worker = new Worker(
  QUEUE,
  (job) => logReminders(today(new Date(job.opts.prevMillis ?? job.timestamp))),
  { connection },
);

queue.on('error', (error) => console.error('Reminder queue error:', error.message));
worker.on('error', (error) => console.error('Reminder worker error:', error.message));
worker.on('failed', (job, error) => console.error(`Reminder job ${job?.id} failed:`, error.message));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await worker.close();
    await queue.close();
    await pool.end();
    process.exit(0);
  });
}

await queue.upsertJobScheduler(
  'daily-reminder',
  { pattern: DAILY_AT_9_PM, tz: config.timezone },
  { name: 'daily-reminder', opts: jobOptions },
);
if (process.argv.includes('--now')) await queue.add('manual-reminder', {}, jobOptions);

console.log(`Reminder worker running, daily at 21:00 ${config.timezone}.`);
