import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { generateStoryboardPlanWithCodex } from "@/lib/codex-storyboard";
import { createStoryboard, upsertScene } from "@/lib/storyboard-store";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_PROMPT_LENGTH = 2000;
const MIN_SCENES = 1;
const MAX_SCENES = 12;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body as { prompt?: unknown })?.prompt;
  const rawCount = (body as { sceneCount?: unknown })?.sceneCount;

  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return NextResponse.json(
      { error: "`prompt` is required" },
      { status: 400 },
    );
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `\`prompt\` is too long (max ${MAX_PROMPT_LENGTH} chars)` },
      { status: 400 },
    );
  }

  const suggestedSceneCount =
    typeof rawCount === "number" && Number.isFinite(rawCount)
      ? Math.max(MIN_SCENES, Math.min(MAX_SCENES, Math.round(rawCount)))
      : 3;

  const storyboardId = randomUUID();
  const projectRoot = process.cwd();
  const dir = path.join(projectRoot, "public", "generated", storyboardId);
  await mkdir(dir, { recursive: true });
  const planPath = path.join(dir, "plan.json");

  const result = await generateStoryboardPlanWithCodex({
    prompt: prompt.trim(),
    suggestedSceneCount,
    minScenes: MIN_SCENES,
    maxScenes: MAX_SCENES,
    outputPath: planPath,
    workdir: projectRoot,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, log: result.log },
      { status: 500 },
    );
  }

  createStoryboard({
    id: storyboardId,
    title: result.plan.title,
    prompt: prompt.trim(),
    enhancedPrompt: result.plan.enhancedPrompt,
  });
  for (const s of result.plan.scenes) {
    upsertScene({
      storyboardId,
      sceneIndex: s.index,
      title: s.title,
      description: s.description,
      imagePrompt: s.imagePrompt,
      imagePath: null,
      imageUrl: null,
    });
  }

  return NextResponse.json({
    storyboardId,
    title: result.plan.title,
    enhancedPrompt: result.plan.enhancedPrompt,
    scenes: result.plan.scenes,
  });
}
