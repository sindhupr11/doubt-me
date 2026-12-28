// Drives the built app over HTTP against a throwaway database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

const PORT = 3987;
const BASE = `http://127.0.0.1:${PORT}`;
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);
const dir = mkdtempSync(join(tmpdir(), "doubt-me-"));
let server;

before(async () => {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT], {
    env: { ...process.env, DB_FILE: join(dir, "test.db") },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(BASE).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("server did not start");
});

after(async () => {
  if (server) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await exited;
  }
  rmSync(dir, { recursive: true, force: true });
});

async function visitor() {
  const first = await fetch(`${BASE}/api/doubts`);
  const cookie = first.headers.get("set-cookie").split(";")[0];
  const send = async (path, options = {}) => {
    const res = await fetch(BASE + path, { ...options, headers: { cookie, ...options.headers } });
    return { status: res.status, body: await res.json() };
  };
  const post = (path, body) =>
    send(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  return {
    secret: cookie.split("=")[1],
    get: () => send("/api/doubts").then((r) => r.body),
    post,
    ask: (text, image) => post("/api/doubts", { text, image: image?.toString("base64") }),
  };
}

test("asking, answering, voting and accepting", async () => {
  const [asker, helper] = [await visitor(), await visitor()];
  const { status, body: doubt } = await asker.ask("Why is the sky blue?");
  assert.equal(status, 201);
  const path = `/api/doubts/${doubt.id}`;

  const answered = await helper.post(`${path}/answers`, { text: "Rayleigh scattering" });
  assert.equal(answered.status, 201);
  const answerId = answered.body.id;

  const answer = async () =>
    (await helper.get()).doubts.find((d) => d.id === doubt.id).answers[0];

  // Voting twice counts once.
  await asker.post(`${path}/vote`, { on: true, answerId });
  await asker.post(`${path}/vote`, { on: true, answerId });
  assert.equal((await answer()).votes, 1);

  assert.equal((await helper.post(`${path}/accept`, { answerId, on: true })).status, 403);
  assert.equal((await asker.post(`${path}/accept`, { answerId, on: true })).status, 200);
  assert.equal((await answer()).accepted, true);

  await asker.post(`${path}/vote`, { on: false, answerId });
  await asker.post(`${path}/accept`, { answerId, on: false });
  assert.equal((await answer()).votes, 0);
  assert.equal((await answer()).accepted, false);
});

test("nobody can vote on or accept their own posts", async () => {
  const user = await visitor();
  const { body: doubt } = await user.ask("Talking to myself?");
  const path = `/api/doubts/${doubt.id}`;
  const answerId = (await user.post(`${path}/answers`, { text: "Yes" })).body.id;
  assert.equal((await user.post(`${path}/vote`, { on: true })).status, 403);
  assert.equal((await user.post(`${path}/vote`, { on: true, answerId })).status, 403);
  assert.equal((await user.post(`${path}/accept`, { answerId, on: true })).status, 403);
});

test("responses never identify who asked", async () => {
  const [asker, other] = [await visitor(), await visitor()];
  const { body: doubt } = await asker.ask("Secret question");
  const board = await other.get();
  const seen = board.doubts.find((d) => d.id === doubt.id);
  assert.deepEqual(
    Object.keys(seen).sort(),
    ["answers", "createdAt", "id", "image", "mine", "name", "text", "voted", "votes"]
  );
  assert.equal(seen.mine, false);
  assert.equal(seen.name, null);
  assert.ok(!JSON.stringify(board).includes(asker.secret));
});

test("a chosen name shows only on the posts that use it", async () => {
  const [user, other] = [await visitor(), await visitor()];
  const { body } = await user.post("/api/doubts", { text: "Named", name: "  Asha   R " });
  const path = `/api/doubts/${body.id}/answers`;
  await user.post(path, { text: "named answer", name: "Asha R" });
  await user.post(path, { text: "anonymous answer" });

  const doubt = (await other.get()).doubts.find((d) => d.id === body.id);
  assert.equal(doubt.name, "Asha R");
  const { nickname } = await user.get();
  assert.deepEqual(doubt.answers.map((a) => a.author), ["Asha R", nickname]);

  for (const name of ["  ", "\u202e\u200b", "x".repeat(31), { a: 1 }]) {
    assert.equal((await user.post(path, { text: "hi", name })).status, 400);
  }
});

test("images round-trip, and non-images are refused", async () => {
  const user = await visitor();
  const { body } = await user.ask("See picture", PNG);
  const doubt = (await user.get()).doubts.find((d) => d.id === body.id);
  const image = await fetch(BASE + doubt.image);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), PNG);

  assert.equal((await user.ask("Bad", Buffer.from("<svg onload='x'/>"))).status, 400);
  assert.equal((await user.ask("Huge", Buffer.alloc(4 * 1024 * 1024 + 1))).status, 413);
});

test("bad input gets a 4xx", async () => {
  const user = await visitor();
  assert.equal((await user.ask("   ")).status, 400);
  assert.equal((await user.ask("x".repeat(1001))).status, 400);
  assert.equal((await user.post("/api/doubts/nope/answers", { text: "hi" })).status, 404);
  assert.equal((await user.post("/api/doubts/nope/answers", { text: { a: 1 } })).status, 400);
});
