import { randomUUID } from "node:crypto";
import { api, cleanName, cleanText, HttpError } from "@/utils/api";
import { db, getBoard } from "@/utils/db";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// Images arrive base64 encoded, which makes them a third bigger.
export const config = { api: { bodyParser: { sizeLimit: "6mb" } } };

// Trust the bytes, not the browser's label. SVG is left out: it can carry scripts.
function imageType(buffer) {
  if (buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (buffer.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (/^GIF8[79]a/.test(buffer.toString("latin1", 0, 6))) return "image/gif";
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
  throw new HttpError(400, "Images must be PNG, JPEG, GIF or WebP");
}

// Body: { text: string, name?: string, image?: string (base64) }
function createDoubt(req, res, userId) {
  const text = cleanText(req.body?.text, 1000);
  const name = cleanName(req.body.name);
  let image = null;
  if (req.body.image) {
    image = Buffer.from(String(req.body.image), "base64");
    if (image.length > MAX_IMAGE_BYTES) throw new HttpError(413, "Images must be under 4MB");
  }
  const id = randomUUID();
  db()
    .prepare(
      `INSERT INTO doubts (id, text, author, name, image, image_type, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(id, text, userId, name, image, image && imageType(image), Date.now());
  res.status(201).json({ id });
}

export default api({
  GET(req, res, userId) {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json(getBoard(userId));
  },
  POST: createDoubt,
});
