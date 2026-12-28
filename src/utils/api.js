import { getUserId } from "./identity";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps { GET, POST } handlers with the user id and error handling.
export function api(handlers) {
  return async (req, res) => {
    const handler = handlers[req.method];
    if (!handler) {
      res.setHeader("Allow", Object.keys(handlers).join(", "));
      return res.status(405).json({ error: "Method not allowed" });
    }
    try {
      await handler(req, res, getUserId(req, res));
    } catch (error) {
      if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error(`${req.method} ${req.url} failed:`, error);
      res.status(500).json({ error: "Something went wrong on our side. Try again." });
    }
  };
}

// The name someone chose to post under, or null when posting anonymously.
export function cleanName(value) {
  if (value === undefined || value === null) return null;
  // Drop invisible and text-direction characters, which could disguise a name.
  const name = typeof value === "string" ? value.replace(/\p{C}/gu, "").replace(/\s+/g, " ").trim() : "";
  if (!name) throw new HttpError(400, "Enter a name, or post anonymously");
  if (name.length > 30) throw new HttpError(400, "Keep the name under 30 characters");
  return name;
}

export function cleanText(value, max) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new HttpError(400, "Text is required");
  if (text.length > max) throw new HttpError(400, `Keep it under ${max} characters`);
  return text;
}
