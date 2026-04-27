import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import {
  generateGameConceptPlanWithCodex,
  type GameConceptMode,
} from "@/lib/game-concept-prompt";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_SPEC_LENGTH = 4000;
const MODES: GameConceptMode[] = [
  "pitch-deck",
  "dungeon-map",
  "children-book",
  "comic-strip",
  "brand-kit",
  "album-cover",
  "coloring-book",
  "slide-deck",
  "wedding",
  "world-atlas",
  "dnd-session",
  "ad-campaign",
  "avatar-styles",
  "tattoo",
  "visual-novel",
  "boss-phases",
  "webtoon",
  "music-video",
  "restaurant-identity",
  "crowdfunding",
  "multi-platform-cover",
  "audiobook",
  "newsletter-pack",
  "saas-landing",
  "event-kit",
  "anatomy",
  "poetry",
  "history-timeline",
  "lab-procedure",
  "outfit-lookbook",
  "travel-itinerary",
  "sports-team",
  "greeting-cards",
  "gig-poster",
  "evolution",
  "changelog",
];

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const mode = (body as { mode?: unknown })?.mode;
  if (!isOneOf(mode, MODES)) {
    return NextResponse.json(
      { error: `\`mode\` must be one of: ${MODES.join(", ")}` },
      { status: 400 },
    );
  }

  const spec = (body as { spec?: unknown })?.spec;
  if (typeof spec !== "string" || spec.trim().length === 0) {
    return NextResponse.json(
      { error: "`spec` is required" },
      { status: 400 },
    );
  }
  if (spec.length > MAX_SPEC_LENGTH) {
    return NextResponse.json(
      { error: `\`spec\` is too long (max ${MAX_SPEC_LENGTH} chars)` },
      { status: 400 },
    );
  }

  const conceptId = randomUUID();
  const projectRoot = process.cwd();
  const dir = path.join(
    projectRoot,
    "public",
    "generated",
    "game-concepts",
    conceptId,
  );
  await mkdir(dir, { recursive: true });
  const planPath = path.join(dir, "plan.json");

  const result = await generateGameConceptPlanWithCodex({
    mode,
    spec: spec.trim(),
    outputPath: planPath,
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
    mode,
    title: result.plan.title,
    brief: result.plan.brief,
    assets: result.plan.assets,
  });
}

function isOneOf<T>(value: unknown, allowed: readonly T[]): value is T {
  return (allowed as readonly unknown[]).includes(value);
}
