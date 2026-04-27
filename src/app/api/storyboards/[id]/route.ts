/**
 * GET /api/storyboards/:id
 *
 * Returns the full storyboard record + all scenes (with disk paths and URLs).
 *
 * Use case: a video worker that has claimed a storyboard fetches the scene
 * list to know which images on disk to assemble into a video.
 *
 * Response: { storyboard: Storyboard, scenes: Scene[] }
 */
import { NextResponse } from "next/server";
import { getScenes, getStoryboard } from "@/lib/storyboard-store";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const storyboard = getStoryboard(id);
  if (!storyboard) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ storyboard, scenes: getScenes(id) });
}
