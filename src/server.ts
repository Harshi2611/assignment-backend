import "dotenv/config";
import app from "./app";
import sequelize from "./config/database";

const PORT = Number(process.env.PORT) || 8000;

const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log("✅ PostgreSQL connected");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);

    process.exit(1);
  }
};

startServer();
