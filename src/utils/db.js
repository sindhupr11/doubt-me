import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { persona } from "./identity";

// Opened on first use and kept on globalThis so hot reloads share it.
export function db() {
  if (!globalThis._doubtDb) {
    const file = process.env.DB_FILE || ".data/doubts.db";
    mkdirSync(dirname(file), { recursive: true });
    const database = new DatabaseSync(file);
    database.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS doubts (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        author TEXT NOT NULL,
        image BLOB,
        image_type TEXT,
        accepted TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS answers (
        id TEXT PRIMARY KEY,
        doubt_id TEXT NOT NULL REFERENCES doubts(id) ON DELETE CASCADE,
        text TEXT NOT NULL,
        author TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      -- target is a doubt id or an answer id
      CREATE TABLE IF NOT EXISTS votes (
        target TEXT NOT NULL,
        voter TEXT NOT NULL,
        PRIMARY KEY (target, voter)
      ) WITHOUT ROWID;
    `);
    // Null means posted anonymously. Added later, so older files need it too.
    for (const table of ["doubts", "answers"]) {
      const columns = database.prepare(`PRAGMA table_info(${table})`).all();
      if (!columns.some((column) => column.name === "name")) {
        database.exec(`ALTER TABLE ${table} ADD COLUMN name TEXT`);
      }
    }
    globalThis._doubtDb = database;
  }
  return globalThis._doubtDb;
}

// Everything the page shows, for one viewer. Raw user ids never leave this function.
export function getBoard(userId) {
  const votes = `
    (SELECT COUNT(*) FROM votes WHERE target = t.id) AS votes,
    EXISTS (SELECT 1 FROM votes WHERE target = t.id AND voter = ?) AS voted`;
  const doubtRows = db()
    .prepare(
      `SELECT id, text, author, name, accepted, image_type, created_at, ${votes}
       FROM doubts t ORDER BY created_at DESC, rowid DESC`
    )
    .all(userId);
  const answerRows = db()
    .prepare(`SELECT *, ${votes} FROM answers t ORDER BY votes DESC, created_at, rowid`)
    .all(userId);

  const shared = (row) => ({
    id: row.id,
    text: row.text,
    createdAt: row.created_at,
    votes: row.votes,
    voted: Boolean(row.voted),
    mine: row.author === userId,
  });

  const doubts = doubtRows.map((row) => ({
    ...shared(row),
    name: row.name,
    image: row.image_type ? `/api/images/${row.id}` : null,
    answers: [],
  }));
  const byId = new Map(doubts.map((doubt) => [doubt.id, doubt]));
  const acceptedIds = new Set(doubtRows.map((row) => row.accepted));

  for (const row of answerRows) {
    const accepted = acceptedIds.has(row.id);
    const answer = { ...shared(row), author: row.name || persona(row.author), accepted };
    const list = byId.get(row.doubt_id)?.answers;
    if (accepted) list?.unshift(answer);
    else list?.push(answer);
  }

  return { doubts, nickname: persona(userId) };
}
