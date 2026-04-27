/**
 * GET /api/storyboards
 *
 * List storyboards, newest first. Supports polling by status.
 *
 * Query params:
 *   - status: filter by current status (creating_storyboard | storyboard_ready
 *             | creating_video | video_ready | editing_video | complete | error)
 *   - limit:  max rows (default 50, max 500)
 *
 * Use cases:
 *   - Video worker polling for new work:
 *       GET /api/storyboards?status=storyboard_ready
 *   - Editor worker polling for video-ready jobs:
 *       GET /api/storyboards?status=video_ready
 *
 * Response: { storyboards: Storyboard[] }
 */
import { NextResponse } from "next/server";
import { listStoryboards, STATUSES, type Status } from "@/lib/storyboard-store";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const limitParam = searchParams.get("limit");

  let status: Status | undefined;
  if (statusParam) {
    if (!(STATUSES as readonly string[]).includes(statusParam)) {
      return NextResponse.json(
        { error: `Invalid status. Allowed: ${STATUSES.join(", ")}` },
        { status: 400 },
      );
    }
    status = statusParam as Status;
  }

  const limit = limitParam ? Number(limitParam) : undefined;
  if (limit !== undefined && (!Number.isFinite(limit) || limit <= 0)) {
    return NextResponse.json({ error: "Invalid limit" }, { status: 400 });
  }

  return NextResponse.json({ storyboards: listStoryboards({ status, limit }) });
}
