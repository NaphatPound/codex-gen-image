import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { runRefinerWithCodex } from "@/lib/refiner-prompt";

export const runtime = "nodejs";
export const maxDuration = 900;

const MAX_PROMPT_LENGTH = 2000;
const MAX_CRITERIA_LENGTH = 2000;
const MIN_ROUNDS = 2;
const MAX_ROUNDS = 6;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body as { prompt?: unknown })?.prompt;
  const criteria = (body as { criteria?: unknown })?.criteria;
  const maxRoundsRaw = (body as { maxRounds?: unknown })?.maxRounds;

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
  if (typeof criteria !== "string" || criteria.trim().length === 0) {
    return NextResponse.json(
      { error: "`criteria` is required" },
      { status: 400 },
    );
  }
  if (criteria.length > MAX_CRITERIA_LENGTH) {
    return NextResponse.json(
      { error: `\`criteria\` is too long (max ${MAX_CRITERIA_LENGTH} chars)` },
      { status: 400 },
    );
  }

  const maxRounds =
    typeof maxRoundsRaw === "number" && Number.isFinite(maxRoundsRaw)
      ? Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, Math.round(maxRoundsRaw)))
      : 3;

  const sessionId = randomUUID();
  const projectRoot = process.cwd();
  const sessionDir = path.join(
    projectRoot,
    "public",
    "generated",
    "refiner",
    sessionId,
  );
  await mkdir(sessionDir, { recursive: true });
  const summaryPath = path.join(sessionDir, "summary.json");

  const result = await runRefinerWithCodex({
    prompt: prompt.trim(),
    criteria: criteria.trim(),
    maxRounds,
    sessionDir,
    summaryPath,
    workdir: projectRoot,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, log: result.log },
      { status: 500 },
    );
  }

  const urlBase = `/generated/refiner/${sessionId}`;
  return NextResponse.json({
    sessionId,
    summary: {
      ...result.summary,
      rounds: result.summary.rounds.map((r) => ({
        ...r,
        imageUrl: `${urlBase}/${r.imageRelativePath}`,
      })),
    },
  });
}
