import { Router } from "express";
import {
  getUploadUrl,
  processVideo,
  listVideos,
  getVideo,
} from "../controllers/videoController";
import { authenticateToken } from "../middlewares/authMiddleware";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Videos
 *   description: Video management API
 */

/**
 * @swagger
 * /videos/upload-url:
 *   post:
 *     summary: Get presigned URL for video upload
 *     tags: [Videos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - filename
 *               - contentType
 *             properties:
 *               filename:
 *                 type: string
 *               contentType:
 *                 type: string
 *     responses:
 *       200:
 *         description: Upload URL generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 url:
 *                   type: string
 *                 key:
 *                   type: string
 *       400:
 *         description: Filename and contentType are required
 *       500:
 *         description: Failed to generate upload URL
 */
router.post("/upload-url", authenticateToken, getUploadUrl);

/**
 * @swagger
 * /videos/process:
 *   post:
 *     summary: Trigger video processing
 *     tags: [Videos]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - filename
 *               - key
 *             properties:
 *               filename:
 *                 type: string
 *               key:
 *                 type: string
 *               videoId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Processing started
 */
router.post("/process", authenticateToken, processVideo);

/**
 * @swagger
 * /videos:
 *   get:
 *     summary: List videos
 *     tags: [Videos]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of videos
 */
router.get("/", listVideos);

/**
 * @swagger
 * /videos/{id}:
 *   get:
 *     summary: Get video details
 *     tags: [Videos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Video details
 *       404:
 *         description: Video not found
 */
router.get("/:id", getVideo);

export default router;
