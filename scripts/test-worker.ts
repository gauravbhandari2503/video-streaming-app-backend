import { videoQueue } from "../src/config/videoQueue";

const testProcessing = async () => {
  console.log("Adding test job to queue...");
  await videoQueue.add("process-video", {
    videoId: "test-run",
    filename: "test-video.mp4",
    s3Key: "raw/7f2c3a58-9c0c-4d84-bcab-2b9b345f82b7-test-video.mp4", // Use the key from previous upload
  });
  console.log("Job added!");
  process.exit(0);
};

testProcessing();
