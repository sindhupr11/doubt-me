import { api, HttpError } from "@/utils/api";
import { db } from "@/utils/db";

// Body: { on: boolean, answerId?: string }. Without answerId it votes on the doubt.
export default api({
  POST(req, res, userId) {
    const { on, answerId } = req.body || {};
    const doubtId = req.query.id;
    const target =
      answerId === undefined
        ? db().prepare("SELECT id, author FROM doubts WHERE id = ?").get(doubtId)
        : db()
            .prepare("SELECT id, author FROM answers WHERE id = ? AND doubt_id = ?")
            .get(String(answerId), doubtId);
    if (!target || target.author === userId) throw new HttpError(403, "You can't vote on that");

    db()
      .prepare(
        on
          ? "INSERT OR IGNORE INTO votes (target, voter) VALUES (?, ?)"
          : "DELETE FROM votes WHERE target = ? AND voter = ?"
      )
      .run(target.id, userId);
    res.status(200).json({ ok: true });
  },
});
