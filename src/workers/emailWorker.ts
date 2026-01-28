import { Worker } from "bullmq";
import { sendEmail } from "../services/emailService";
import dotenv from "dotenv";

dotenv.config();

const redisConnection = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
};

const worker = new Worker(
  "email-queue",
  async (job) => {
    console.log(`Processing job ${job.id}: Sending email to ${job.data.to}`);
    await sendEmail(
      job.data.to,
      job.data.subject,
      job.data.text,
      job.data.html,
    );
    console.log(`Job ${job.id} completed`);
  },
  {
    connection: redisConnection,
  },
);

worker.on("completed", (job) => {
  console.log(`Email job ${job.id} has completed!`);
});

worker.on("failed", (job, err) => {
  console.error(`Email job ${job?.id} has failed with ${err.message}`);
});

console.log("📧 Email Worker started...");
