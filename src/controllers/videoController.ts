import { Request, Response } from "express";
import { generatePresignedUrl } from "../services/storageService";
import { v4 as uuidv4 } from "uuid";
import { videoQueue } from "../config/videoQueue";
import { getVideos, getVideoById, createVideo } from "../services/videoService";

export const getUploadUrl = async (req: Request, res: Response) => {
  try {
    const { filename, contentType } = req.body;

    if (!filename || !contentType) {
      return res
        .status(400)
        .json({ message: "Filename and contentType are required" });
    }

    const key = `raw/${uuidv4()}-${filename}`;
    const url = await generatePresignedUrl(key, contentType);

    res.json({ url, key });
  } catch (error) {
    console.error("Upload URL Error:", error);
    res.status(500).json({ message: "Failed to generate upload URL" });
  }
};

export const processVideo = async (req: Request, res: Response) => {
  try {
    const { filename, key } = req.body;
    const userId = (req as any).user.id;
    const videoId = req.body.videoId || uuidv4();

    // Create initial DB record
    await createVideo({
      id: videoId,
      userId,
      title: filename,
      description: "Processing...",
      videoUrl: `http://localhost:4566/stream-app-videos/processed/${videoId}/master.m3u8`,
    });

    await videoQueue.add("video-uploaded", {
      videoId,
      filename,
      s3Key: key,
    });

    res.json({ message: "Video processing started", videoId });
  } catch (error) {
    console.error("Process Video Error:", error);
    res.status(500).json({ message: "Failed to start processing" });
  }
};

export const listVideos = async (req: Request, res: Response) => {
  try {
    const page = parseInt(String(req.query.page)) || 1;
    const limit = parseInt(String(req.query.limit)) || 10;

    const videos = await getVideos(page, limit);
    res.json(videos);
  } catch (error) {
    console.error("List Videos Error:", error);
    res.status(500).json({ message: "Failed to fetch videos" });
  }
};

export const getVideo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const video = await getVideoById(String(id));

    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    res.json(video);
  } catch (error) {
    console.error("Get Video Error:", error);
    res.status(500).json({ message: "Failed to fetch video" });
  }
};
