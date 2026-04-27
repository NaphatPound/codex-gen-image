/**
 * GET /api/storyboards/:id/status
 *
 * Lightweight poll. Returns just the current status + key paths. Cheap to call
 * frequently from external workers.
 *
 * Response: { id, status, savedFolder, videoPath, finalVideoPath, updatedAt }
 *
 * ──────────────────────────────────────────────────────────────────────────────
 *
 * PATCH /api/storyboards/:id/status
 *
 * Transition the storyboard's status. Workers use this to "claim" work
 * (e.g. moving from `storyboard_ready` to `creating_video`) or to mark
 * an error.
 *
 * Body: { status: Status, errorMessage?: string }
 *
 * Allowed transitions:
 *   storyboard_ready  → creating_video         (video worker claims)
 *   video_ready       → editing_video          (editor worker claims)
 *   * (any state)     → error                  (any worker reports failure)
 *
 * Returns 409 if the requested transition is not allowed from the current state.
 *
 * Response: { storyboard: Storyboard }
 */
import { NextResponse } from "next/server";
import {
  getStoryboard,
  setStatus,
  recordEvent,
  STATUSES,
  type Status,
} from "@/lib/storyboard-store";
import { publish } from "@/lib/event-bus";

export const runtime = "nodejs";

const ALLOWED_TRANSITIONS: Partial<Record<Status, Status[]>> = {
  storyboard_ready: ["creating_video", "error"],
  video_ready: ["editing_video", "error"],
  creating_storyboard: ["error"],
  creating_video: ["error"],
  editing_video: ["error"],
  complete: [],
  error: [],
};

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const sb = getStoryboard(id);
  if (!sb) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: sb.id,
    status: sb.status,
    savedFolder: sb.savedFolder,
    videoPath: sb.videoPath,
    finalVideoPath: sb.finalVideoPath,
    errorMessage: sb.errorMessage,
    updatedAt: sb.updatedAt,
  });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const sb = getStoryboard(id);
  if (!sb) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requested = (body as { status?: unknown })?.status;
  const errorMessage = (body as { errorMessage?: unknown })?.errorMessage;

  if (
    typeof requested !== "string" ||
    !(STATUSES as readonly string[]).includes(requested)
  ) {
    return NextResponse.json(
      { error: `Invalid status. Allowed: ${STATUSES.join(", ")}` },
      { status: 400 },
    );
  }

  const next = requested as Status;
  const allowed = ALLOWED_TRANSITIONS[sb.status] ?? [];
  if (!allowed.includes(next)) {
    return NextResponse.json(
      {
        error: `Cannot transition from ${sb.status} to ${next}`,
        allowed,
      },
      { status: 409 },
    );
  }

  const updated = setStatus(id, next, {
    errorMessage:
      typeof errorMessage === "string" ? errorMessage : null,
  });
  recordEvent(id, `status.${next}`, { from: sb.status, to: next });
  if (next === "creating_video") {
    publish({ type: "video.creating", storyboardId: id });
  } else if (next === "editing_video") {
    publish({ type: "edit.creating", storyboardId: id });
  } else if (next === "error") {
    publish({
      type: "storyboard.error",
      storyboardId: id,
      errorMessage:
        (typeof errorMessage === "string" ? errorMessage : null) ?? "Unknown error",
    });
  }

  return NextResponse.json({ storyboard: updated });
}
