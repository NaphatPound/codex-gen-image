import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { generateImageWithCodex } from "@/lib/codex";
import {
  buildImagePrompt,
  intentRequiresReference,
  type ImageIntent,
} from "@/lib/image-intent";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_PROMPT_LENGTH = 2000;
const MAX_SCENE_LENGTH = 1000;
const MAX_REFERENCE_BYTES = 5 * 1024 * 1024;
const REFERENCE_MIME_PREFIX = "image/";
const INTENTS: ImageIntent[] = [
  "custom",
  "diagram",
  "blog-hero",
  "product-mockup",
  "room-restyle",
];
const REFERENCE_EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") ?? "";

  let raw: Record<string, unknown>;
  let referenceFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart body" },
        { status: 400 },
      );
    }
    raw = {};
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") raw[key] = value;
    }
    const fileField = formData.get("referenceImage");
    if (fileField && fileField instanceof File && fileField.size > 0) {
      referenceFile = fileField;
    }
  } else {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Body must be a JSON object" },
        { status: 400 },
      );
    }
    raw = body as Record<string, unknown>;
  }

  const intentRaw = raw["intent"];
  const intent: ImageIntent =
    typeof intentRaw === "string" && (INTENTS as string[]).includes(intentRaw)
      ? (intentRaw as ImageIntent)
      : "custom";

  // Backward compat: legacy single `prompt` field maps to intent=custom + description=prompt.
  const promptRaw = raw["prompt"];
  const descriptionRaw =
    typeof raw["description"] === "string" ? raw["description"] : promptRaw;
  if (typeof descriptionRaw !== "string" || descriptionRaw.trim().length === 0) {
    return NextResponse.json(
      { error: "`description` is required" },
      { status: 400 },
    );
  }
  if (descriptionRaw.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `\`description\` is too long (max ${MAX_PROMPT_LENGTH} chars)` },
      { status: 400 },
    );
  }

  const sceneRaw = raw["scene"];
  let scene: string | undefined;
  if (sceneRaw !== undefined && sceneRaw !== null && sceneRaw !== "") {
    if (typeof sceneRaw !== "string") {
      return NextResponse.json(
        { error: "`scene` must be a string if provided" },
        { status: 400 },
      );
    }
    if (sceneRaw.length > MAX_SCENE_LENGTH) {
      return NextResponse.json(
        { error: `\`scene\` is too long (max ${MAX_SCENE_LENGTH} chars)` },
        { status: 400 },
      );
    }
    scene = sceneRaw;
  }

  const projectRoot = process.cwd();

  let referenceImagePath: string | undefined;
  if (referenceFile) {
    if (!referenceFile.type.startsWith(REFERENCE_MIME_PREFIX)) {
      return NextResponse.json(
        { error: "`referenceImage` must be an image file" },
        { status: 400 },
      );
    }
    if (referenceFile.size > MAX_REFERENCE_BYTES) {
      return NextResponse.json(
        {
          error: `\`referenceImage\` is too large (max ${
            MAX_REFERENCE_BYTES / 1024 / 1024
          } MB)`,
        },
        { status: 400 },
      );
    }
    const ext =
      REFERENCE_EXT_BY_MIME[referenceFile.type] ??
      (referenceFile.name.split(".").pop()?.toLowerCase() || "png");
    const refId = randomUUID();
    const refDir = path.join(projectRoot, "public", "uploads");
    await mkdir(refDir, { recursive: true });
    referenceImagePath = path.join(refDir, `${refId}.${ext}`);
    const buffer = Buffer.from(await referenceFile.arrayBuffer());
    await writeFile(referenceImagePath, buffer);
  }

  if (intentRequiresReference(intent) && !referenceImagePath) {
    return NextResponse.json(
      {
        error: `intent \`${intent}\` requires a reference image upload (multipart with \`referenceImage\` field)`,
      },
      { status: 400 },
    );
  }

  const codexPrompt = buildImagePrompt({
    intent,
    description: descriptionRaw,
    scene,
    hasReference: Boolean(referenceImagePath),
  });

  const id = randomUUID();
  const filename = `${id}.png`;
  const outDir = path.join(projectRoot, "public", "generated");
  await mkdir(outDir, { recursive: true });
  const outputPath = path.join(outDir, filename);

  const result = await generateImageWithCodex({
    prompt: codexPrompt,
    outputPath,
    workdir: projectRoot,
    referenceImagePath,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, log: result.log },
      { status: 500 },
    );
  }

  return NextResponse.json({
    id,
    imageUrl: `/generated/${filename}`,
    intent,
    description: descriptionRaw.trim(),
    scene: scene ?? null,
  });
}
