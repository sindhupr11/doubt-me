import { api, HttpError } from "@/utils/api";
import { db } from "@/utils/db";

export default api({
  GET(req, res) {
    const row = db()
      .prepare("SELECT image, image_type FROM doubts WHERE id = ? AND image IS NOT NULL")
      .get(req.query.id);
    if (!row) throw new HttpError(404, "Image not found");
    res.setHeader("Content-Type", row.image_type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
    res.status(200).send(Buffer.from(row.image));
  },
});
