import { GetBucketCorsCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "../src/config/aws";

const checkCors = async () => {
  try {
    console.log(`Checking CORS for bucket: ${BUCKET_NAME}...`);
    const response = await s3Client.send(
      new GetBucketCorsCommand({ Bucket: BUCKET_NAME }),
    );
    console.log("CORS Configuration:");
    console.log(JSON.stringify(response.CORSRules, null, 2));
  } catch (error: any) {
    if (error.Code === "NoSuchCORSConfiguration") {
      console.log("No CORS configuration found.");
    } else {
      console.error("Error checking CORS:", error);
    }
  }
};

checkCors();
