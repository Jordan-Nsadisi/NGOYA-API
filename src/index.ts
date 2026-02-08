
import compression from "compression";
import dotenv from "dotenv";
import express, { type Application } from "express";
import helmet from "helmet";
import morgan from "morgan";
import cors from "cors";
import { createServer } from "node:http";
import authRoutes from "./routes/authRoutes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";




dotenv.config();

const app: Application = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

//middlewares
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan("dev"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

//home route
app.get("/", (req, res) => {
   res.json({
      success: true,
      message: "Welcome to the NGOYA API",
      version: '1.0.0',
      endpoints: {
         auth: "/api/auth",
         users: "/api/users",
      }
   })
})

//health check
app.get("/health", (req, res) => {
   res.json({
      success: true,
      status: "healthy",
      timestamp: new Date().toISOString(),
   })
})

app.use("/api/auth", authRoutes)

app.use(notFoundHandler);
app.use(errorHandler);

//start server
httpServer.listen(PORT, () => {
   console.log(`Server running on port ${PORT}`);
   console.log(`API: http://localhost:${PORT}`);
   console.log(`Health: http://localhost:${PORT}/health`);
})

export { app }