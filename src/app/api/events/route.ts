/**
 * GET /api/events  (Server-Sent Events stream)
 *
 * Long-lived HTTP connection. The server pushes one message per workflow
 * event. Workers subscribe to listen for the moment they should start work,
 * instead of polling.
 *
 * Query params:
 *   - types: comma-separated event-type filter. If omitted, you get all events.
 *            Example: ?types=storyboard.ready,video.ready,edit.complete
 *
 * Event types:
 *   storyboard.creating  — a new storyboard row was created
 *   storyboard.ready     — images are saved on disk; video worker can claim
 *                          payload: { storyboardId, savedFolder, scenes: [...] }
 *   video.creating       — a video worker has claimed a storyboard
 *   video.ready          — a video file is on disk; editor worker can claim
 *                          payload: { storyboardId, videoPath }
 *   edit.creating        — an editor worker has claimed a video
 *   edit.complete        — final video is on disk; pipeline done
 *                          payload: { storyboardId, finalVideoPath }
 *   storyboard.error     — any worker reported a failure
 *                          payload: { storyboardId, errorMessage }
 *
 * Wire format (per SSE spec):
 *   event: <event-type>
 *   data: <json payload>
 *
 *   (blank line terminates a message)
 *
 * Worker example (Node):
 *   const res = await fetch("http://host/api/events?types=storyboard.ready");
 *   const reader = res.body.getReader();
 *   // ... parse SSE frames, then on each `storyboard.ready`:
 *   //   PATCH /api/storyboards/:id/status { status: "creating_video" }
 *   //   ... do the work ...
 *   //   POST  /api/storyboards/:id/video  { videoPath: "/abs/path.mp4" }
 *
 * Notes:
 *   - The stream sends ":keepalive" comments every 25s so proxies don't drop.
 *   - This endpoint does NOT replay missed events. If a worker disconnects,
 *     it should fall back to polling /api/storyboards?status=... on reconnect
 *     to pick up anything broadcast while it was offline.
 */
import { getBus, type StoryboardEvent } from "@/lib/event-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function frame(eventType: string, data: unknown): string {
  return `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const typesParam = searchParams.get("types");
  const allowed = typesParam
    ? new Set(
        typesParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      )
    : null;

  const bus = getBus();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(": connected\n\n"));

      const handler = (evt: StoryboardEvent) => {
        if (allowed && !allowed.has(evt.type)) return;
        try {
          controller.enqueue(encoder.encode(frame(evt.type, evt)));
        } catch {
          // controller already closed
        }
      };
      bus.on("event", handler);

      const keepalive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          // ignore
        }
      }, 25_000);

      const onAbort = () => {
        clearInterval(keepalive);
        bus.off("event", handler);
        try {
          controller.close();
        } catch {
          // ignore
        }
      };
      req.signal.addEventListener("abort", onAbort);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
