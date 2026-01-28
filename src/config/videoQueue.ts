import { Queue } from "bullmq";
import dotenv from "dotenv";

dotenv.config();

const redisConnection = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
};

export const videoQueue = new Queue("video-processing-queue", {
  connection: redisConnection,
});
