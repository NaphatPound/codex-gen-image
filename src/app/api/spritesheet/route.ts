import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { generateImageWithCodex } from "@/lib/codex";
import {
  buildSpritePrompt,
  computeSheetMeta,
  type AnimationType,
  type AssetType,
  type Background,
  type DirectionCount,
  type FrameSize,
  type Layout,
  type ModelPreset,
  type SpriteConfig,
  type StylePreset,
} from "@/lib/sprite-prompt";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_REFERENCE_BYTES = 5 * 1024 * 1024;
const REFERENCE_MIME_PREFIX = "image/";
const REFERENCE_EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const ASSET_TYPES: AssetType[] = [
  "character",
  "prop",
  "scene",
  "tileset",
  "icon",
];
const FRAME_SIZES: FrameSize[] = [16, 32, 64, 128];
const STYLES: StylePreset[] = [
  "nes",
  "gameboy",
  "snes",
  "modern",
  "monochrome",
  "voxel",
];
const MODELS: ModelPreset[] = [
  "flux-pixel",
  "retro-diffusion",
  "ideogram-crisp",
  "qwen-soft",
  "sana-sharp",
];
const ANIMATIONS: AnimationType[] = [
  "idle",
  "walk",
  "run",
  "attack",
  "jump",
  "death",
  "cast",
  "explosion",
  "impact",
  "shockwave",
];
const DIRECTION_COUNTS: DirectionCount[] = [4, 8];

const MIN_FRAMES = 2;
const MAX_FRAMES = 12;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") ?? "";

  let configRaw: unknown;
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
    const configField = formData.get("config");
    if (typeof configField !== "string") {
      return NextResponse.json(
        { error: "`config` field is required" },
        { status: 400 },
      );
    }
    try {
      configRaw = JSON.parse(configField);
    } catch {
      return NextResponse.json(
        { error: "`config` must be valid JSON" },
        { status: 400 },
      );
    }
    const fileField = formData.get("referenceImage");
    if (fileField && fileField instanceof File && fileField.size > 0) {
      referenceFile = fileField;
    }
  } else {
    try {
      configRaw = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
  }

  const parsed = parseConfig(configRaw);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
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

  const config: SpriteConfig = {
    ...parsed.config,
    hasReferenceImage: Boolean(referenceImagePath),
  };

  const id = randomUUID();
  const filename = `${id}.png`;
  const outDir = path.join(projectRoot, "public", "generated", "sprites");
  await mkdir(outDir, { recursive: true });
  const outputPath = path.join(outDir, filename);

  const prompt = buildSpritePrompt(config);
  const meta = computeSheetMeta(config);

  const result = await generateImageWithCodex({
    prompt,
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
    imageUrl: `/generated/sprites/${filename}`,
    description: config.description,
    sheet: meta,
    config,
  });
}

type ParseResult =
  | { ok: true; config: SpriteConfig }
  | { ok: false; error: string };

function parseConfig(body: unknown): ParseResult {
  if (!isObject(body)) {
    return { ok: false, error: "Body must be a JSON object" };
  }

  const description = body["description"];
  if (typeof description !== "string" || description.trim().length === 0) {
    return { ok: false, error: "`description` is required" };
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `\`description\` is too long (max ${MAX_DESCRIPTION_LENGTH} chars)`,
    };
  }

  const assetType = body["assetType"];
  if (!isOneOf(assetType, ASSET_TYPES)) {
    return {
      ok: false,
      error: `\`assetType\` must be one of: ${ASSET_TYPES.join(", ")}`,
    };
  }

  const frameSize = body["frameSize"];
  if (typeof frameSize !== "number" || !isOneOf(frameSize, FRAME_SIZES)) {
    return {
      ok: false,
      error: `\`frameSize\` must be one of: ${FRAME_SIZES.join(", ")}`,
    };
  }

  const style = body["style"];
  if (!isOneOf(style, STYLES)) {
    return {
      ok: false,
      error: `\`style\` must be one of: ${STYLES.join(", ")}`,
    };
  }

  const model = body["model"];
  if (!isOneOf(model, MODELS)) {
    return {
      ok: false,
      error: `\`model\` must be one of: ${MODELS.join(", ")}`,
    };
  }

  const layoutResult = parseLayout(body["layout"]);
  if (!layoutResult.ok) {
    return layoutResult;
  }

  const backgroundResult = parseBackground(body["background"]);
  if (!backgroundResult.ok) {
    return backgroundResult;
  }

  return {
    ok: true,
    config: {
      description: description.trim(),
      assetType,
      frameSize,
      style,
      model,
      layout: layoutResult.layout,
      background: backgroundResult.background,
    },
  };
}

function parseLayout(
  raw: unknown,
):
  | { ok: true; layout: Layout }
  | { ok: false; error: string } {
  if (!isObject(raw)) {
    return { ok: false, error: "`layout` must be an object" };
  }
  const kind = raw["kind"];
  switch (kind) {
    case "single":
      return { ok: true, layout: { kind: "single" } };
    case "animation": {
      const animation = raw["animation"];
      if (!isOneOf(animation, ANIMATIONS)) {
        return {
          ok: false,
          error: `\`layout.animation\` must be one of: ${ANIMATIONS.join(", ")}`,
        };
      }
      const frameCount = raw["frameCount"];
      if (
        typeof frameCount !== "number" ||
        !Number.isInteger(frameCount) ||
        frameCount < MIN_FRAMES ||
        frameCount > MAX_FRAMES
      ) {
        return {
          ok: false,
          error: `\`layout.frameCount\` must be an integer ${MIN_FRAMES}-${MAX_FRAMES}`,
        };
      }
      return { ok: true, layout: { kind: "animation", animation, frameCount } };
    }
    case "directions": {
      const directionCount = raw["directionCount"];
      if (
        typeof directionCount !== "number" ||
        !isOneOf(directionCount, DIRECTION_COUNTS)
      ) {
        return {
          ok: false,
          error: `\`layout.directionCount\` must be one of: ${DIRECTION_COUNTS.join(", ")}`,
        };
      }
      return {
        ok: true,
        layout: { kind: "directions", directionCount },
      };
    }
    case "animation-directions": {
      const animation = raw["animation"];
      if (!isOneOf(animation, ANIMATIONS)) {
        return {
          ok: false,
          error: `\`layout.animation\` must be one of: ${ANIMATIONS.join(", ")}`,
        };
      }
      const frameCount = raw["frameCount"];
      if (
        typeof frameCount !== "number" ||
        !Number.isInteger(frameCount) ||
        frameCount < MIN_FRAMES ||
        frameCount > MAX_FRAMES
      ) {
        return {
          ok: false,
          error: `\`layout.frameCount\` must be an integer ${MIN_FRAMES}-${MAX_FRAMES}`,
        };
      }
      const directionCount = raw["directionCount"];
      if (
        typeof directionCount !== "number" ||
        !isOneOf(directionCount, DIRECTION_COUNTS)
      ) {
        return {
          ok: false,
          error: `\`layout.directionCount\` must be one of: ${DIRECTION_COUNTS.join(", ")}`,
        };
      }
      return {
        ok: true,
        layout: {
          kind: "animation-directions",
          animation,
          frameCount,
          directionCount,
        },
      };
    }
    case "autotile-16":
      return { ok: true, layout: { kind: "autotile-16" } };
    case "autotile-blob-47":
      return { ok: true, layout: { kind: "autotile-blob-47" } };
    case "model-sheet":
      return { ok: true, layout: { kind: "model-sheet" } };
    default:
      return {
        ok: false,
        error: "`layout.kind` must be: single | animation | directions | animation-directions | autotile-16 | autotile-blob-47 | model-sheet",
      };
  }
}

function parseBackground(
  raw: unknown,
):
  | { ok: true; background: Background }
  | { ok: false; error: string } {
  if (!isObject(raw)) {
    return { ok: false, error: "`background` must be an object" };
  }
  const kind = raw["kind"];
  if (kind === "transparent") {
    return { ok: true, background: { kind: "transparent" } };
  }
  if (kind === "solid") {
    const color = raw["color"];
    if (typeof color !== "string" || !HEX_COLOR.test(color)) {
      return {
        ok: false,
        error: "`background.color` must be a hex string like #ff8800",
      };
    }
    return { ok: true, background: { kind: "solid", color } };
  }
  return {
    ok: false,
    error: "`background.kind` must be `transparent` or `solid`",
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isOneOf<T>(value: unknown, allowed: readonly T[]): value is T {
  return (allowed as readonly unknown[]).includes(value);
}
