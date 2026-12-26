import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT || 3000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(currentDir, "../dist");

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Better Auth handles parsing and validation for its own endpoints.
app.all(/^\/api\/auth(?:\/.*)?$/, toNodeHandler(auth));

app.use(express.static(distPath, {
  index: "index.html",
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0
}));

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use((_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(port, () => {
  console.log(`Fbwal listening on port ${port}`);
});