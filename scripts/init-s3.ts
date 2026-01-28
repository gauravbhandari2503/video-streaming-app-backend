import { CreateBucketCommand, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "../src/config/aws";

const createBucket = async () => {
  try {
    console.log(`Creating bucket: ${BUCKET_NAME}...`);
    await s3Client.send(new CreateBucketCommand({ Bucket: BUCKET_NAME }));
    console.log("Bucket created successfully!");
  } catch (error: any) {
    if (
      error.Code === "BucketAlreadyOwnedByYou" ||
      error.Code === "BucketAlreadyExists"
    ) {
      console.log("Bucket already exists.");
    } else {
      console.error("Error creating bucket:", error);
      process.exit(1);
    }
  }

  try {
    console.log("Configuring CORS...");
    await s3Client.send(
      new PutBucketCorsCommand({
        Bucket: BUCKET_NAME,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedHeaders: ["*"],
              AllowedMethods: ["GET", "PUT", "POST", "HEAD", "DELETE"],
              AllowedOrigins: ["http://localhost:5173", "*"],
              ExposeHeaders: ["ETag"],
              MaxAgeSeconds: 3000,
            },
          ],
        },
      }),
    );
    console.log("CORS configured successfully!");
  } catch (error) {
    console.error("Error configuring CORS:", error);
  }
};

createBucket();
