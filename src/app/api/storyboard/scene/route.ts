import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { generateImageWithCodex } from "@/lib/codex";
import { getScenes, upsertScene } from "@/lib/storyboard-store";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_PROMPT_LENGTH = 4000;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const storyboardId = (body as { storyboardId?: unknown })?.storyboardId;
  const sceneIndex = (body as { sceneIndex?: unknown })?.sceneIndex;
  const imagePrompt = (body as { imagePrompt?: unknown })?.imagePrompt;

  if (typeof storyboardId !== "string" || !ID_PATTERN.test(storyboardId)) {
    return NextResponse.json(
      { error: "`storyboardId` is required" },
      { status: 400 },
    );
  }
  if (
    typeof sceneIndex !== "number" ||
    !Number.isFinite(sceneIndex) ||
    !Number.isInteger(sceneIndex) ||
    sceneIndex < 1 ||
    sceneIndex > 99
  ) {
    return NextResponse.json(
      { error: "`sceneIndex` must be an integer 1-99" },
      { status: 400 },
    );
  }
  if (typeof imagePrompt !== "string" || imagePrompt.trim().length === 0) {
    return NextResponse.json(
      { error: "`imagePrompt` is required" },
      { status: 400 },
    );
  }
  if (imagePrompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `\`imagePrompt\` is too long (max ${MAX_PROMPT_LENGTH} chars)` },
      { status: 400 },
    );
  }

  const projectRoot = process.cwd();
  const dir = path.join(projectRoot, "public", "generated", storyboardId);
  await mkdir(dir, { recursive: true });
  const filename = `scene-${String(sceneIndex).padStart(2, "0")}.png`;
  const outputPath = path.join(dir, filename);

  const result = await generateImageWithCodex({
    prompt: imagePrompt.trim(),
    outputPath,
    workdir: projectRoot,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, log: result.log },
      { status: 500 },
    );
  }

  const existing = getScenes(storyboardId).find(
    (s) => s.sceneIndex === sceneIndex,
  );
  upsertScene({
    storyboardId,
    sceneIndex,
    title: existing?.title ?? null,
    description: existing?.description ?? null,
    imagePrompt: imagePrompt.trim(),
    imagePath: outputPath,
    imageUrl: `/generated/${storyboardId}/${filename}`,
  });

  return NextResponse.json({
    storyboardId,
    sceneIndex,
    imageUrl: `/generated/${storyboardId}/${filename}`,
  });
}
