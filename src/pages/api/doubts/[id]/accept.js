import { api, HttpError } from "@/utils/api";
import { db } from "@/utils/db";

// Body: { answerId: string, on: boolean }. Only the asker can accept, and not their own answer.
export default api({
  POST(req, res, userId) {
    const answerId = String(req.body?.answerId);
    const { changes } = db()
      .prepare(
        `UPDATE doubts SET accepted = ?
         WHERE id = ? AND author = ? AND EXISTS (
           SELECT 1 FROM answers
           WHERE answers.id = ? AND doubt_id = doubts.id AND answers.author <> doubts.author
         )`
      )
      .run(req.body?.on ? answerId : null, req.query.id, userId, answerId);
    if (!changes) throw new HttpError(403, "Only the asker can accept someone else's answer");
    res.status(200).json({ ok: true });
  },
});
