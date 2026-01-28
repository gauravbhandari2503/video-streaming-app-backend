import { S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";

dotenv.config();

const isLocal = process.env.NODE_ENV !== "production";

export const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
  // LocalStack configuration
  endpoint: isLocal ? "http://localhost:4566" : undefined,
  forcePathStyle: isLocal, // Required for LocalStack
});

export const BUCKET_NAME = process.env.AWS_BUCKET_NAME || "stream-app-videos";
