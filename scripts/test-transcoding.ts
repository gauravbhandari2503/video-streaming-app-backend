import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";

// PATH TO THE USER'S PROBLEMATIC FILE
const INPUT_FILE = path.join(
  __dirname,
  "../temp/9573756-uhd_4096_2160_25fps.mp4",
);
const OUTPUT_DIR = path.join(__dirname, "../temp/test-output");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log(`Testing transcoding with file: ${INPUT_FILE}`);

ffmpeg.ffprobe(INPUT_FILE, (err, metadata) => {
  if (err) {
    console.error("❌ FFprobe error:", err);
    process.exit(1);
  }

  const hasAudio = metadata.streams.some((s) => s.codec_type === "audio");
  console.log(`🎵 Audio detected: ${hasAudio}`);

  const outputOptions = ["-c:v libx264", "-crf 22", "-preset veryfast"];

  if (hasAudio) {
    outputOptions.push("-c:a aac", "-ar 44100");
  }

  const variants = [
    { width: 1920, height: 1080, maxrate: "5000k", bufsize: "10000k" },
    { width: 1280, height: 720, maxrate: "2800k", bufsize: "5600k" },
    { width: 640, height: 360, maxrate: "800k", bufsize: "1600k" },
  ];

  let varStreamMap = "";
  const maps: string[] = [];

  variants.forEach((v, index) => {
    maps.push("-map 0:v:0");
    if (hasAudio) maps.push("-map 0:a:0");

    outputOptions.push(
      `-filter:v:${index}`,
      `scale=w=${v.width}:h=${v.height}`,
      `-maxrate:v:${index}`,
      v.maxrate,
      `-bufsize:v:${index}`,
      v.bufsize,
    );
  });

  if (hasAudio) {
    varStreamMap = "v:0,a:0 v:1,a:1 v:2,a:2";
  } else {
    varStreamMap = "v:0 v:1 v:2";
  }

  outputOptions.push(
    "-var_stream_map",
    varStreamMap,
    "-master_pl_name",
    "master.m3u8",
    "-f",
    "hls",
    "-hls_time",
    "10",
    "-hls_playlist_type",
    "vod",
    "-hls_list_size",
    "0",
    "-hls_segment_filename",
    path.join(OUTPUT_DIR, "stream_%v_seq_%03d.ts"),
  );

  const allOptions = [...maps, ...outputOptions];

  ffmpeg(INPUT_FILE)
    .output(path.join(OUTPUT_DIR, "stream_%v.m3u8"))
    .outputOptions(allOptions)
    .on("start", (cmd) => console.log(`🚀 Spawned: ${cmd}`))
    .on("end", () => console.log("✅ Transcoding success!"))
    .on("error", (err, stdout, stderr) => {
      console.error("❌ Error:", err.message);
      console.error("Stderr:", stderr);
    })
    .run();
});
