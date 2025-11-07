import cron from "node-cron";

// You can run these via Vercel Cron Jobs or locally using node-cron
// For Vercel, use vercel.json cron configuration instead

// Every day at 8 AM for summary
cron.schedule("0 8 * * *", async () => {
  await fetch("https://your-vercel-url.vercel.app/api/summary");
});

// Every 5 mins check for deadlines within 1 hour
cron.schedule("*/5 * * * *", async () => {
  await fetch("https://your-vercel-url.vercel.app/api/reminder");
});

// Note: When deploying to Vercel, use Vercel Cron Jobs
// You can just call those APIs directly instead of keeping node-cron running 24/7


