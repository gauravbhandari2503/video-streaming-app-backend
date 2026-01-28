import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./config/db";
import { connectRedis } from "./config/redis";
import authRoutes from "./routes/authRoutes";
import videoRoutes from "./routes/videoRoutes";
import { authenticateToken } from "./middlewares/authMiddleware";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Swagger Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use("/auth", authRoutes);
app.use("/videos", videoRoutes);

// Protected Route Example
app.get("/protected", authenticateToken, (req: Request, res: Response) => {
  res.json({ message: "This is a protected route", user: (req as any).user });
});

// Basic Route
app.get("/", (req: Request, res: Response) => {
  res.send("Video Streaming API is running");
});

// Health Check
app.get("/health", async (req: Request, res: Response) => {
  try {
    const dbRes = await pool.query("SELECT NOW()");
    res.json({
      status: "ok",
      database: "connected",
      time: dbRes.rows[0].now,
    });
  } catch (error) {
    res
      .status(500)
      .json({ status: "error", message: "Database connection failed" });
  }
});

// Start Server
const startServer = async () => {
  try {
    // Test DB Connection
    await pool.query("SELECT 1");

    // Connect Redis
    await connectRedis();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
