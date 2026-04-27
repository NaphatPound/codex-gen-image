import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { generateImageWithCodex } from "@/lib/codex";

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

  const conceptId = (body as { conceptId?: unknown })?.conceptId;
  const assetIndex = (body as { assetIndex?: unknown })?.assetIndex;
  const imagePrompt = (body as { imagePrompt?: unknown })?.imagePrompt;

  if (typeof conceptId !== "string" || !ID_PATTERN.test(conceptId)) {
    return NextResponse.json(
      { error: "`conceptId` is required" },
      { status: 400 },
    );
  }
  if (
    typeof assetIndex !== "number" ||
    !Number.isFinite(assetIndex) ||
    !Number.isInteger(assetIndex) ||
    assetIndex < 1 ||
    assetIndex > 99
  ) {
    return NextResponse.json(
      { error: "`assetIndex` must be an integer 1-99" },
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
  const dir = path.join(
    projectRoot,
    "public",
    "generated",
    "game-concepts",
    conceptId,
  );
  await mkdir(dir, { recursive: true });
  const filename = `asset-${String(assetIndex).padStart(2, "0")}.png`;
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

  return NextResponse.json({
    conceptId,
    assetIndex,
    imageUrl: `/generated/game-concepts/${conceptId}/${filename}`,
  });
}
