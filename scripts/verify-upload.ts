const filename = "test-video.mp4";
const contentType = "video/mp4";

const verifyUpload = async () => {
  try {
    // 1. Get Presigned URL
    console.log("Requesting upload URL...");
    const response = await fetch("http://localhost:3001/videos/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename, contentType }),
    });

    if (!response.ok) {
      throw new Error(`Failed to get upload URL: ${response.statusText}`);
    }

    const { url, key } = await response.json();
    console.log("Presigned URL received:", url);
    console.log("Key:", key);

    // 2. Upload File to S3 (LocalStack)
    console.log("Uploading file to S3...");
    const uploadResponse = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: "dummy video content",
    });

    if (uploadResponse.ok) {
      console.log("Upload successful!");
    } else {
      console.error(
        "Upload failed:",
        uploadResponse.status,
        uploadResponse.statusText,
      );
    }
  } catch (error) {
    console.error("Verification failed:", error);
  }
};

verifyUpload();
