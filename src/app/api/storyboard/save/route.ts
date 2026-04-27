import { NextResponse } from "next/server";
import path from "node:path";
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import {
  getScenes,
  recordEvent,
  setSavedFolder,
  setStatus,
} from "@/lib/storyboard-store";
import { publish } from "@/lib/event-bus";

export const runtime = "nodejs";

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SCENE_FILE_PATTERN = /^scene-\d{2,3}\.png$/;

function timestampSlug(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
  );
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const storyboardId = (body as { storyboardId?: unknown })?.storyboardId;
  const destinationFolder = (body as { destinationFolder?: unknown })
    ?.destinationFolder;

  if (typeof storyboardId !== "string" || !ID_PATTERN.test(storyboardId)) {
    return NextResponse.json(
      { error: "`storyboardId` is required" },
      { status: 400 },
    );
  }
  if (
    typeof destinationFolder !== "string" ||
    destinationFolder.trim().length === 0
  ) {
    return NextResponse.json(
      { error: "`destinationFolder` is required" },
      { status: 400 },
    );
  }

  const dest = destinationFolder.trim();
  if (!path.isAbsolute(dest)) {
    return NextResponse.json(
      { error: "Destination folder must be an absolute path" },
      { status: 400 },
    );
  }

  try {
    const destStat = await stat(dest);
    if (!destStat.isDirectory()) {
      return NextResponse.json(
        { error: "Destination is not a directory" },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: `Destination folder does not exist: ${dest}` },
      { status: 400 },
    );
  }

  const sourceDir = path.join(
    process.cwd(),
    "public",
    "generated",
    storyboardId,
  );

  let entries: string[];
  try {
    entries = await readdir(sourceDir);
  } catch {
    return NextResponse.json(
      { error: "No generated scenes found for this storyboard yet" },
      { status: 404 },
    );
  }

  const sceneFiles = entries
    .filter((name) => SCENE_FILE_PATTERN.test(name))
    .sort();

  if (sceneFiles.length === 0) {
    return NextResponse.json(
      { error: "No scene-*.png files found in source directory" },
      { status: 404 },
    );
  }

  const folderName = `${storyboardId}_${timestampSlug()}`;
  const targetDir = path.join(dest, folderName);
  await mkdir(targetDir, { recursive: true });

  const copied: string[] = [];
  for (const filename of sceneFiles) {
    const from = path.join(sourceDir, filename);
    const to = path.join(targetDir, filename);
    await copyFile(from, to);
    copied.push(filename);
  }

  setSavedFolder(storyboardId, targetDir);
  setStatus(storyboardId, "storyboard_ready");
  const scenes = getScenes(storyboardId);
  recordEvent(storyboardId, "storyboard.ready", {
    savedFolder: targetDir,
    files: copied,
  });
  publish({
    type: "storyboard.ready",
    storyboardId,
    savedFolder: targetDir,
    scenes: scenes.map((s) => ({
      sceneIndex: s.sceneIndex,
      imagePath: s.imagePath,
      imageUrl: s.imageUrl,
    })),
  });

  return NextResponse.json({
    storyboardId,
    savedFolder: targetDir,
    files: copied,
  });
}
