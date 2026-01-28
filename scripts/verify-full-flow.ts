import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import ffmpeg from "fluent-ffmpeg";

const API_URL = "http://localhost:3001";
const TEST_FILE = path.join(__dirname, "../temp/test-video.mp4");

const generateVideo = async (filePath: string) => {
  return new Promise((resolve, reject) => {
    ffmpeg()
      .input("testsrc=size=640x360:rate=30:duration=5")
      .inputFormat("lavfi")
      .input("anullsrc=channel_layout=stereo:sample_rate=44100:duration=5")
      .inputFormat("lavfi")
      .outputOptions("-c:v libx264", "-c:a aac", "-shortest", "-y")
      .output(filePath)
      .on("end", resolve)
      .on("error", (err) => {
        console.error("FFmpeg Generation Error:", err);
        reject(err);
      })
      .run();
  });
};

const main = async () => {
  try {
    if (!fs.existsSync(path.dirname(TEST_FILE))) {
      fs.mkdirSync(path.dirname(TEST_FILE), { recursive: true });
    }
    // Always regenerate to ensure validity
    // await generateVideo(TEST_FILE);

    // 1. Signup/Login
    const email = `test-${uuidv4()}@example.com`;
    const password = "password123";
    console.log(`1. Registering user: ${email}...`);

    let res = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: `user-${uuidv4()}`, email, password }),
    });

    if (!res.ok) throw new Error(`Signup failed: ${res.statusText}`);

    // Login to get token
    console.log("2. Logging in...");
    res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) throw new Error(`Login failed: ${res.statusText}`);
    const { token } = await res.json();
    console.log("Got Token:", token ? "Yes" : "No");

    // 2. Get Upload URL
    console.log("3. Getting Upload URL...");
    res = await fetch(`${API_URL}/videos/upload-url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ filename: "test.mp4", contentType: "video/mp4" }),
    });

    if (!res.ok) throw new Error(`Get Upload URL failed: ${res.statusText}`);
    const { url, key } = await res.json();
    console.log("Upload URL:", url);

    // 3. Upload to S3
    console.log("4. Uploading to S3...");
    const fileContent = fs.readFileSync(TEST_FILE);
    res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "video/mp4" },
      body: fileContent,
    });

    if (!res.ok) throw new Error(`S3 Upload failed: ${res.statusText}`);
    console.log("Upload success!");

    // 4. Trigger Process
    console.log("5. Triggering Process...");
    res = await fetch(`${API_URL}/videos/process`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ filename: "test.mp4", key }),
    });

    if (!res.ok) throw new Error(`Process failed: ${res.statusText}`);
    const processData = await res.json();
    console.log("Process response:", processData);

    // 5. List Videos
    console.log("6. Listing Videos...");
    // Wait a bit for DB insert (although await createVideo should be immediate)
    await new Promise((r) => setTimeout(r, 1000));

    res = await fetch(`${API_URL}/videos`, {
      headers: { Authorization: `Bearer ${token}` }, // Optional if public
    });
    const videos = await res.json();

    const myVideo = videos.find((v: any) => v.id === processData.videoId);
    if (myVideo) {
      console.log("SUCCESS! Found video in list:");
      console.log(myVideo);
    } else {
      console.error("FAILURE! Video not found in list.");
      console.log("All videos:", videos);
    }
  } catch (error) {
    console.error("Verification Error:", error);
  }
};

main();
