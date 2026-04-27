import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { runAuditorWithCodex } from "@/lib/auditor-prompt";

export const runtime = "nodejs";
export const maxDuration = 600;

const MAX_STYLE_GUIDE_LENGTH = 4000;
const MAX_IMAGES = 10;
const MAX_BYTES_PER_IMAGE = 5 * 1024 * 1024;
const REFERENCE_MIME_PREFIX = "image/";
const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Content-Type must be multipart/form-data" },
      { status: 400 },
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart body" },
      { status: 400 },
    );
  }

  const styleGuide = formData.get("styleGuide");
  if (typeof styleGuide !== "string" || styleGuide.trim().length === 0) {
    return NextResponse.json(
      { error: "`styleGuide` is required" },
      { status: 400 },
    );
  }
  if (styleGuide.length > MAX_STYLE_GUIDE_LENGTH) {
    return NextResponse.json(
      {
        error: `\`styleGuide\` is too long (max ${MAX_STYLE_GUIDE_LENGTH} chars)`,
      },
      { status: 400 },
    );
  }

  const files = formData.getAll("images").filter(
    (v): v is File => v instanceof File && v.size > 0,
  );
  if (files.length === 0) {
    return NextResponse.json(
      { error: "at least one image must be uploaded as `images`" },
      { status: 400 },
    );
  }
  if (files.length > MAX_IMAGES) {
    return NextResponse.json(
      { error: `too many images (max ${MAX_IMAGES})` },
      { status: 400 },
    );
  }

  for (const file of files) {
    if (!file.type.startsWith(REFERENCE_MIME_PREFIX)) {
      return NextResponse.json(
        { error: `\`${file.name}\` is not an image file` },
        { status: 400 },
      );
    }
    if (file.size > MAX_BYTES_PER_IMAGE) {
      return NextResponse.json(
        {
          error: `\`${file.name}\` is too large (max ${
            MAX_BYTES_PER_IMAGE / 1024 / 1024
          } MB per file)`,
        },
        { status: 400 },
      );
    }
  }

  const sessionId = randomUUID();
  const projectRoot = process.cwd();
  const sessionDir = path.join(
    projectRoot,
    "public",
    "uploads",
    "auditor",
    sessionId,
  );
  await mkdir(sessionDir, { recursive: true });

  const imagePaths: { absolutePath: string; basename: string }[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext =
      EXT_BY_MIME[file.type] ??
      (file.name.split(".").pop()?.toLowerCase() || "png");
    const basename = `${String(i + 1).padStart(2, "0")}.${ext}`;
    const absolutePath = path.join(sessionDir, basename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(absolutePath, buffer);
    imagePaths.push({ absolutePath, basename });
  }

  const reportPath = path.join(sessionDir, "report.json");

  const result = await runAuditorWithCodex({
    styleGuide: styleGuide.trim(),
    imagePaths,
    reportPath,
    workdir: projectRoot,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, log: result.log },
      { status: 500 },
    );
  }

  const urlBase = `/uploads/auditor/${sessionId}`;
  return NextResponse.json({
    sessionId,
    imagesReviewed: result.report.imagesReviewed,
    items: result.report.items.map((it) => ({
      ...it,
      imageUrl: `${urlBase}/${it.imageRelativePath}`,
    })),
  });
}
