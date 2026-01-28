import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "./src/config/aws";

const BUCKET_NAME = "stream-app-videos";

const generatePresignedUrl = async () => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: "test-video.mp4",
    ContentType: "video/mp4",
  });

  const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  console.log("Generated URL:", url);
};

generatePresignedUrl();
