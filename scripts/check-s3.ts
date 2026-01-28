import { s3Client, BUCKET_NAME } from "../src/config/aws";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";

const main = async () => {
  const videoId = process.argv[2];
  if (!videoId) {
    console.error("Please provide videoId");
    process.exit(1);
  }

  console.log(`Checking S3 for video: ${videoId}`);
  const command = new ListObjectsV2Command({
    Bucket: BUCKET_NAME,
    Prefix: `processed/${videoId}/`,
  });

  try {
    const response = await s3Client.send(command);
    if (!response.Contents || response.Contents.length === 0) {
      console.log("No files found.");
      return;
    }

    console.log("Found files:");
    response.Contents.forEach((c) =>
      console.log(` - ${c.Key} (${c.Size} bytes)`),
    );
  } catch (e) {
    console.error("Error:", e);
  }
};

main();
