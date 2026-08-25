import "dotenv/config";
import http from "http";
import app from "./app";
import sequelize from "./config/database";
import { redisClient } from "./lib/redis";
import { initSocket } from "./lib/socket";
import "./queues/file.worker";

const PORT = Number(process.env.PORT) || 8000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    await redisClient.ping();
    console.log("Redis connected");
    console.log("✅ PostgreSQL connected");

    const server = http.createServer(app);
    initSocket(server);
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);

    process.exit(1);
  }
};

startServer();
