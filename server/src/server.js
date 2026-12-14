import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import simulationsRouter from "./routes/simulations.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173"
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "vehicle-simulator-server" });
});

app.use("/api/simulations", simulationsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(port, () => {
  console.log(`API listening at http://localhost:${port}`);
});
