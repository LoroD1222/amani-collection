import { validTrip, validContact } from "@/components/trip";
const reply = (status: number, message: string) =>
  Response.json(
    { message, fixture: true },
    { status, headers: { "Cache-Control": "no-store" } },
  );
// Preview only. Bounded per-process throttle. No enquiry content is logged or persisted.
const windows = new Map<string, { expires: number; count: number }>();
function limited(request: Request) {
  const key = process.env.VERCEL
    ? request.headers.get("x-vercel-forwarded-for") || "shared"
    : "local";
  const now = Date.now();
  for (const [id, entry] of windows)
    if (entry.expires <= now) windows.delete(id);
  if (!windows.has(key) && windows.size >= 2048) return true;
  const entry = windows.get(key) ?? { expires: now + 60000, count: 0 };
  windows.set(key, entry);
  return ++entry.count > 12;
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const protocol = new URL(request.url).protocol;
  // Next's internal host can differ from the browser's loopback address.
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== protocol + "//" + host)
  )
    return reply(403, "Please submit from this site.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415, "Expected JSON.");
  if (limited(request))
    return reply(429, "Please wait a minute and try again.");
  const reader = request.body?.getReader();
  if (!reader) return reply(400, "Missing form data.");
  const decoder = new TextDecoder();
  let body = "",
    bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 12000) {
      await reader.cancel();
      return reply(413, "Please shorten your message.");
    }
    body += decoder.decode(value, { stream: true });
  }
  let data;
  try {
    data = JSON.parse(body + decoder.decode());
  } catch {
    return reply(400, "Invalid form data.");
  }
  if (data?.kind === "collection") {
    const valid =
      data.website === "" &&
      typeof data.name === "string" &&
      data.name.trim().length > 0 &&
      data.name.length <= 100 &&
      typeof data.replyTo === "string" &&
      data.replyTo.length <= 254 &&
      (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.replyTo) ||
        (/^\+?[()\d .-]{7,30}$/.test(data.replyTo) &&
          data.replyTo.replace(/\D/g, "").length >= 7)) &&
      typeof data.summary === "string" &&
      data.summary.length > 0 &&
      data.summary.length <= 3000 &&
      typeof data.message === "string" &&
      data.message.length <= 2000;
    return valid
      ? reply(200, "Preview request complete.")
      : reply(422, "Enter your name and a valid email or WhatsApp number.");
  }
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    data.website !== "" ||
    (data.kind === "contact" ? !validContact(data) : !validTrip(data)) ||
    (data.phone !== undefined &&
      (typeof data.phone !== "string" ||
        data.phone.length > 30 ||
        !/^[+()0-9 .-]*$/.test(data.phone)))
  )
    return reply(422, "Check the trip details and try again.");
  const { name, email, message } = data;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 100 ||
    /[\r\n]/.test(name) ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.split("@").length !== 2 ||
    typeof message !== "string" ||
    message.length > 2000
  )
    return reply(422, "Check your name, email and message.");
  // Synthetic fixture. Never forward to an inbox or booking service.
  return reply(200, "Test complete. Nothing was sent or saved.");
}
