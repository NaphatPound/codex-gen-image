/**
 * POST /api/storyboards/:id/final-video
 *
 * The editor worker calls this when it has produced the final edited video.
 * Records the path, transitions status to `complete`, and broadcasts
 * `edit.complete`.
 *
 * Caller responsibility:
 *   1. Worker must first PATCH status `video_ready` → `editing_video` to claim.
 *   2. Final video file must already be on disk at `finalVideoPath`.
 *
 * Body: { finalVideoPath: string }   // absolute path on this machine
 *
 * Allowed only when current status is `editing_video`.
 *
 * Response: { storyboard: Storyboard }
 */
import { NextResponse } from "next/server";
import path from "node:path";
import { stat } from "node:fs/promises";
import {
  getStoryboard,
  recordEvent,
  setFinalVideoPath,
  setStatus,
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
  if (sb.status !== "editing_video") {
    return NextResponse.json(
      {
        error: `Storyboard is in '${sb.status}'. PATCH status to 'editing_video' first.`,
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

  const finalVideoPath = (body as { finalVideoPath?: unknown })?.finalVideoPath;
  if (typeof finalVideoPath !== "string" || finalVideoPath.trim().length === 0) {
    return NextResponse.json(
      { error: "`finalVideoPath` is required" },
      { status: 400 },
    );
  }
  if (!path.isAbsolute(finalVideoPath)) {
    return NextResponse.json(
      { error: "`finalVideoPath` must be absolute" },
      { status: 400 },
    );
  }
  try {
    const s = await stat(finalVideoPath);
    if (!s.isFile()) {
      return NextResponse.json(
        { error: "`finalVideoPath` is not a file" },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: `Final video file does not exist: ${finalVideoPath}` },
      { status: 400 },
    );
  }

  setFinalVideoPath(id, finalVideoPath);
  const updated = setStatus(id, "complete");
  recordEvent(id, "edit.complete", { finalVideoPath });
  publish({ type: "edit.complete", storyboardId: id, finalVideoPath });

  return NextResponse.json({ storyboard: updated });
}
