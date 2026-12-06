import { parseUsage, type UsageEvent } from "./events";

export type UsageRecord = UsageEvent & { kind: "usage"; timestamp: string };

export function createUsageHandler(
  log: (value: UsageRecord) => void = (v) => console.log(JSON.stringify(v)),
) {
  const hits = new Map<string, { count: number; at: number }>();
  return async (request: Request) => {
    // Only same-origin JSON requests. An origin is required for this browser endpoint.
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return new Response(null, { status: 403 });
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return new Response(null, { status: 415 });
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    let bytes = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1024) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(value);
    }
    let event;
    try {
      const all = new Uint8Array(bytes);
      let offset = 0;
      for (const c of chunks) {
        all.set(c, offset);
        offset += c.length;
      }
      event = parseUsage(JSON.parse(new TextDecoder().decode(all)));
    } catch {
      return new Response(null, { status: 400 });
    }
    if (!event) return new Response(null, { status: 400 });
    const now = Date.now();
    const hit = hits.get(event.session);
    if (hit && now - hit.at < 60_000 && hit.count >= 30)
      return new Response(null, { status: 429 });
    if (hits.size > 5000) hits.clear();
    hits.set(
      event.session,
      hit && now - hit.at < 60_000
        ? { count: hit.count + 1, at: hit.at }
        : { count: 1, at: now },
    );
    log({ ...event, kind: "usage", timestamp: new Date(now).toISOString() });
    return new Response(null, { status: 204 });
  };
}
