import { randomUUID } from "node:crypto";
import { api, cleanName, cleanText, HttpError } from "@/utils/api";
import { db } from "@/utils/db";

// Body: { text: string, name?: string }
export default api({
  POST(req, res, userId) {
    const text = cleanText(req.body?.text, 2000);
    const name = cleanName(req.body.name);
    const id = randomUUID();
    const { changes } = db()
      .prepare(
        `INSERT INTO answers (id, doubt_id, text, author, name, created_at)
         SELECT ?, id, ?, ?, ?, ? FROM doubts WHERE id = ?`
      )
      .run(id, text, userId, name, Date.now(), req.query.id);
    if (!changes) throw new HttpError(404, "That doubt no longer exists");
    res.status(201).json({ id });
  },
});
