import { Worker } from "bullmq";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";
import { s3Client, BUCKET_NAME } from "../config/aws";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "stream";
import { updateVideoUrl } from "../services/videoService";
import dotenv from "dotenv";

dotenv.config();

const redisConnection = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
};

// Helper: Download file from S3
async function downloadFromS3(key: string, outputPath: string) {
  const command = new GetObjectCommand({ Bucket: BUCKET_NAME, Key: key });
  const response = await s3Client.send(command);
  const stream = response.Body as Readable;

  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(outputPath);
    stream.pipe(file);
    stream.on("error", reject);
    file.on("finish", resolve);
  });
}

// Helper: Upload file to S3
async function uploadToS3(key: string, filePath: string, contentType: string) {
  const fileContent = fs.readFileSync(filePath);
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: fileContent,
    ContentType: contentType,
  });
  await s3Client.send(command);
}

const worker = new Worker(
  "video-processing-queue",
  async (job) => {
    const { videoId, s3Key, filename } = job.data;
    console.log(`Processing video job ${job.id}: ${filename}`);

    const tempDir = path.join(__dirname, "../../temp", videoId);
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const inputPath = path.join(tempDir, filename);
    const outputPath = path.join(tempDir, "output");
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }

    try {
      // 1. Download Video
      console.log(
        `[Job ${job.id}] ⬇️ Downloading from S3: ${s3Key} to ${inputPath}...`,
      );
      await downloadFromS3(s3Key, inputPath);
      console.log(`[Job ${job.id}] ✅ Download complete.`);

      // 2. Transcode to HLS (ABR: 1080p, 720p, 360p)
      console.log(
        `[Job ${job.id}] 🎬 Starting Transcoding to Multi-Bitrate HLS...`,
      );
      const masterPlaylistName = "master.m3u8";

      await new Promise((resolve, reject) => {
        ffmpeg.ffprobe(inputPath, (err, metadata) => {
          if (err) {
            console.error(`[Job ${job.id}] ❌ FFprobe error:`, err);
            return reject(err);
          }

          const hasAudio = metadata.streams.some(
            (s) => s.codec_type === "audio",
          );
          console.log(`[Job ${job.id}] Audio detected: ${hasAudio}`);

          // Base options for HLS and Video
          const outputOptions = ["-c:v libx264", "-crf 22", "-preset veryfast"];

          // If audio exists, add audio codec settings
          if (hasAudio) {
            outputOptions.push("-c:a aac", "-ar 44100");
          }

          // Define variants: 1080p, 720p, 360p
          const variants = [
            {
              width: 1920,
              height: 1080,
              bandwidth: 5000000,
              maxrate: "5000k",
              bufsize: "10000k",
            },
            {
              width: 1280,
              height: 720,
              bandwidth: 2800000,
              maxrate: "2800k",
              bufsize: "5600k",
            },
            {
              width: 640,
              height: 360,
              bandwidth: 800000,
              maxrate: "800k",
              bufsize: "1600k",
            },
          ];

          // Build maps and variant stream map string
          // We need to map the video stream 3 times (once for each variant)
          // And if audio exists, map the audio stream 3 times too.

          let varStreamMap = "";
          const maps: string[] = [];

          variants.forEach((v, index) => {
            // Add Map for this variant's video
            maps.push("-map 0:v:0");

            // Add Map for this variant's audio (if exists)
            if (hasAudio) {
              maps.push("-map 0:a:0");
            }

            // Configure scaling/bitrate for this variant
            outputOptions.push(
              `-filter:v:${index}`,
              `scale=w=${v.width}:h=${v.height}`,
              `-maxrate:v:${index}`,
              v.maxrate,
              `-bufsize:v:${index}`,
              v.bufsize,
            );
          });

          // Construct var_stream_map string
          // If audio: v:0,a:0 v:1,a:1 v:2,a:2
          // If no audio: v:0 v:1 v:2
          if (hasAudio) {
            varStreamMap = "v:0,a:0 v:1,a:1 v:2,a:2";
          } else {
            varStreamMap = "v:0 v:1 v:2";
          }

          outputOptions.push(
            "-var_stream_map",
            varStreamMap,
            "-master_pl_name",
            masterPlaylistName,
            "-f",
            "hls",
            "-hls_time",
            "10",
            "-hls_playlist_type",
            "vod",
            "-hls_list_size",
            "0",
            "-hls_segment_filename",
            path.join(outputPath, "stream_%v_seq_%03d.ts"),
          );

          // Combine maps + options
          const allOptions = [...maps, ...outputOptions];

          ffmpeg(inputPath)
            .output(path.join(outputPath, "stream_%v.m3u8"))
            .outputOptions(allOptions)
            .on("start", (commandLine) => {
              console.log(`[Job ${job.id}] 🎞️  FFmpeg spawned: ${commandLine}`);
            })
            .on("end", () => {
              console.log(`[Job ${job.id}] ✅ FFmpeg finished successfully.`);
              resolve(null);
            })
            .on("error", (err, stdout, stderr) => {
              console.error(`[Job ${job.id}] ❌ FFmpeg error:`, err.message);
              console.error(`[Job ${job.id}] FFmpeg stderr:`, stderr);
              reject(err);
            })
            .run();
        });
      });

      // 3. Upload Outputs to S3
      console.log(`[Job ${job.id}] 📤 Uploading processed files...`);
      const files = fs.readdirSync(outputPath);
      for (const file of files) {
        const mimeType = file.endsWith(".m3u8")
          ? "application/vnd.apple.mpegurl"
          : "video/MP2T";

        const key = `processed/${videoId}/${file}`;
        console.log(`[Job ${job.id}] Uploading ${file} to ${key}...`);

        await uploadToS3(key, path.join(outputPath, file), mimeType);
      }
      console.log(`[Job ${job.id}] ✅ All files uploaded.`);

      // VERIFICATION: Check if files exist in S3
      const { ListObjectsV2Command } = await import("@aws-sdk/client-s3");
      const listCmd = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `processed/${videoId}/`,
      });
      const listRes = await s3Client.send(listCmd);
      console.log(
        `[Job ${job.id}] 🧐 S3 Verification - Files found: ${listRes.Contents?.length || 0}`,
      );
      listRes.Contents?.forEach((c) =>
        console.log(` - ${c.Key} (${c.Size} bytes)`),
      );

      // 4. Update Database
      const masterUrl = `http://localhost:4566/${BUCKET_NAME}/processed/${videoId}/${masterPlaylistName}`;
      if (videoId !== "test-run") {
        await updateVideoUrl(videoId, masterUrl);
      }

      console.log(`Job ${job.id} completed. Master URL: ${masterUrl}`);
    } catch (error) {
      console.error(`Job ${job.id} failed:`, error);
      throw error;
    } finally {
      // Cleanup
      // console.log(`[Job ${job.id}] Cleaning up temp files...`);
      // fs.rmSync(tempDir, { recursive: true, force: true });
    }
  },
  {
    connection: redisConnection,
  },
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} has completed!`);
});

worker.on("failed", (job, err) => {
  console.log(`Job ${job?.id} has failed with ${err.message}`);
});

worker.on("error", (err) => {
  console.error("Worker error:", err);
});

console.log("🎬 Video Worker started...");
