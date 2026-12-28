import { createHash, randomUUID } from "crypto";

const COOKIE = "doubt_uid";

const ADJECTIVES = [
  "Curious", "Sleepy", "Brave", "Fuzzy", "Clever", "Wobbly", "Cosmic", "Sneaky",
  "Jolly", "Mighty", "Quiet", "Zesty", "Dizzy", "Lucky", "Nerdy", "Turbo",
];
const ANIMALS = [
  "Otter", "Panda", "Gecko", "Llama", "Koala", "Falcon", "Badger", "Axolotl",
  "Penguin", "Quokka", "Mantis", "Walrus", "Ferret", "Toucan", "Lemur", "Yak",
];

// The browser's secret id. httpOnly, so page scripts never see it.
export function getUserId(req, res) {
  const existing = req.cookies[COOKIE];
  if (/^[0-9a-f-]{36}$/.test(existing || "")) return existing;

  const id = randomUUID();
  const secure = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`
  );
  return id;
}

// The public nickname shown on answers. It can't be turned back into the id.
export function persona(userId) {
  const hash = createHash("sha256").update(userId).digest();
  const adjective = ADJECTIVES[hash[0] % ADJECTIVES.length];
  const animal = ANIMALS[hash[1] % ANIMALS.length];
  return `${adjective} ${animal} ${hash.readUInt16BE(2) % 100}`;
}
