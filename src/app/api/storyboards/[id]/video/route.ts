/**
 * POST /api/storyboards/:id/video
 *
 * The video-generation worker calls this when it has produced a video file
 * for the storyboard. The server records the absolute disk path, transitions
 * status to `video_ready`, and broadcasts a `video.ready` event so the editor
 * worker can pick it up.
 *
 * Caller responsibility:
 *   1. Before calling, the worker must already have transitioned the
 *      storyboard from `storyboard_ready` → `creating_video` via
 *      PATCH /api/storyboards/:id/status. (Acts as a soft "claim" lock.)
 *   2. The video file must already be written to disk at `videoPath`.
 *
 * Body: { videoPath: string }   // absolute path on this machine
 *
 * Allowed only when current status is `creating_video`.
 *
 * Response: { storyboard: Storyboard }
 */
import { NextResponse } from "next/server";
import path from "node:path";
import { stat } from "node:fs/promises";
import {
  getStoryboard,
  recordEvent,
  setStatus,
  setVideoPath,
} from "@/lib/storyboard-store";
import { publish } from "@/lib/event-bus";

export const runtime = "nodejs";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const sb = getStoryboard(id);
  if (!sb) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (sb.status !== "creating_video") {
    return NextResponse.json(
      {
        error: `Storyboard is in '${sb.status}'. PATCH status to 'creating_video' first.`,
      },
      { status: 409 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const videoPath = (body as { videoPath?: unknown })?.videoPath;
  if (typeof videoPath !== "string" || videoPath.trim().length === 0) {
    return NextResponse.json(
      { error: "`videoPath` is required" },
      { status: 400 },
    );
  }
  if (!path.isAbsolute(videoPath)) {
    return NextResponse.json(
      { error: "`videoPath` must be absolute" },
      { status: 400 },
    );
  }
  try {
    const s = await stat(videoPath);
    if (!s.isFile()) {
      return NextResponse.json(
        { error: "`videoPath` is not a file" },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: `Video file does not exist: ${videoPath}` },
      { status: 400 },
    );
  }

  setVideoPath(id, videoPath);
  const updated = setStatus(id, "video_ready");
  recordEvent(id, "video.ready", { videoPath });
  publish({ type: "video.ready", storyboardId: id, videoPath });

  return NextResponse.json({ storyboard: updated });
}
