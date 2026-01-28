import { videoQueue } from "../src/config/videoQueue";

const main = async () => {
  const failed = await videoQueue.getFailed();
  console.log("Failed Jobs:", failed.length);
  if (failed.length > 0) {
    // Sort by ID is usually chronological for BullMQ
    failed.sort((a, b) => parseInt(a.id || "0") - parseInt(b.id || "0"));
    const lastFailed = failed[failed.length - 1];
    console.log(`Last Failed Job ${lastFailed.id}: ${lastFailed.failedReason}`);
    console.log("Stack:", lastFailed.stacktrace);
  }
  await videoQueue.close();
};

main();
