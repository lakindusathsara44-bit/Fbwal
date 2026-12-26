import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth, pool } from "./auth.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(currentDir, "../dist");

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// GitHub Pages and the Railway API are different origins. Handle browser
// preflight requests explicitly before Better Auth's route handler.
const allowedFrontendOrigin = process.env.FRONTEND_URL || "https://lakindusathsara44-bit.github.io";
app.options(/^\/api\/auth(?:\/.*)?$/, (req, res) => {
  const origin = req.headers.origin;
  if (origin !== allowedFrontendOrigin) {
    return res.status(403).end();
  }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "600");
  res.setHeader("Vary", "Origin");
  return res.status(204).end();
});

const authHandler = toNodeHandler(auth);
app.all(/^\/api\/auth(?:\/.*)?$/, (req, res) => {
  // Replace any client-supplied value. Express resolves req.ip through Railway's trusted proxy hop.
  req.headers["x-fbwal-client-ip"] = req.ip;
  return authHandler(req, res);
});

app.get("/healthz", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "unavailable", database: "disconnected" });
  }
});

app.use(express.static(distPath, {
  index: "index.html",
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  etag: true
}));

app.use((_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

const server = app.listen(port, () => {
  console.log("Fbwal listening on port " + port);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
