import pool from "../config/db";

export interface VideoMetadata {
  id?: string;
  userId: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  duration?: number;
}

export const createVideo = async (metadata: VideoMetadata) => {
  const { id, userId, title, description, videoUrl, thumbnailUrl, duration } =
    metadata;

  if (id) {
    const result = await pool.query(
      `INSERT INTO videos (id, user_id, title, description, video_url, thumbnail_url, duration)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, userId, title, description, videoUrl, thumbnailUrl, duration],
    );
    return result.rows[0];
  } else {
    const result = await pool.query(
      `INSERT INTO videos (user_id, title, description, video_url, thumbnail_url, duration)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, title, description, videoUrl, thumbnailUrl, duration],
    );
    return result.rows[0];
  }
};

export const updateVideoUrl = async (videoId: string, videoUrl: string) => {
  const result = await pool.query(
    `UPDATE videos SET video_url = $1 WHERE id = $2 RETURNING *`,
    [videoUrl, videoId],
  );
  return result.rows[0];
};

export const getVideos = async (page = 1, limit = 10) => {
  const offset = (page - 1) * limit;
  const result = await pool.query(
    `SELECT v.*, u.username, u.avatar_url 
         FROM videos v
         JOIN users u ON v.user_id = u.id
         ORDER BY v.created_at DESC
         LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
};

export const getVideoById = async (videoId: string) => {
  // 1. Get Video Details
  const result = await pool.query(
    `SELECT v.*, u.username, u.avatar_url 
         FROM videos v
         JOIN users u ON v.user_id = u.id
         WHERE v.id = $1`,
    [videoId],
  );

  if (result.rows.length > 0) {
    // 2. Increment Views (Async - fire and forget)
    pool.query(
      `UPDATE videos SET views_count = views_count + 1 WHERE id = $1`,
      [videoId],
    );
  }

  return result.rows[0];
};
