import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { generateImageWithCodex } from "@/lib/codex";
import {
  buildAssetPackPrompt,
  type AssetPackBackground,
  type AssetPackContext,
  type AssetPackEntry,
  type AssetPackMode,
  type AssetPackStyle,
  type CardEntry,
  type CharacterEntry,
  type DiceEntry,
  type DiceTokenKind,
  type FieldGuideEntry,
  type FieldGuideKind,
  type FlashcardEntry,
  type ItemEntry,
  type LootEntry,
  type LootRarity,
  type MechaEntry,
  type MenuEntry,
  type MoodboardEntry,
  type StickerEntry,
  type TarotEntry,
  type WorkoutEntry,
} from "@/lib/asset-pack-prompt";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_FIELD_LENGTH = 500;
const MAX_THEME_LENGTH = 500;

const MODES: AssetPackMode[] = [
  "items",
  "characters",
  "cards",
  "tarot",
  "stickers",
  "flashcards",
  "mood-board",
  "mecha",
  "menu",
  "loot",
  "dice",
  "workout",
  "field-guide",
];

const FIELD_GUIDE_KINDS: FieldGuideKind[] = [
  "plant",
  "animal",
  "insect",
  "creature",
];

const RARITIES: LootRarity[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
];

const DICE_KINDS: DiceTokenKind[] = [
  "d4",
  "d6",
  "d8",
  "d10",
  "d12",
  "d20",
  "token-round",
  "counter-square",
];
const STYLES: AssetPackStyle[] = [
  "pixel-art",
  "anime",
  "painterly",
  "flat-vector",
  "realistic-3d",
  "ink-bw",
];
const FRAME_SIZES = [256, 512, 1024];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const ITEM_INDEX_PATTERN = /^[0-9]{1,3}$/;
const NAME_SAFE = /[^a-zA-Z0-9_-]/g;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isObject(body)) {
    return NextResponse.json(
      { error: "Body must be a JSON object" },
      { status: 400 },
    );
  }

  const packId = body["packId"];
  if (typeof packId !== "string" || !ID_PATTERN.test(packId)) {
    return NextResponse.json(
      { error: "`packId` is required (alphanumeric/underscore/dash)" },
      { status: 400 },
    );
  }

  const itemIndex = body["itemIndex"];
  if (
    typeof itemIndex !== "string" ||
    !ITEM_INDEX_PATTERN.test(itemIndex)
  ) {
    return NextResponse.json(
      { error: "`itemIndex` must be a string of 1-3 digits" },
      { status: 400 },
    );
  }

  const contextResult = parseContext(body["context"]);
  if (!contextResult.ok) {
    return NextResponse.json({ error: contextResult.error }, { status: 400 });
  }

  const entryResult = parseEntry(contextResult.context.mode, body["entry"]);
  if (!entryResult.ok) {
    return NextResponse.json({ error: entryResult.error }, { status: 400 });
  }

  const projectRoot = process.cwd();
  const dir = path.join(projectRoot, "public", "generated", "asset-packs", packId);
  await mkdir(dir, { recursive: true });
  const safeName = entryResult.entry.name.replace(NAME_SAFE, "_").slice(0, 32);
  const filename = `${itemIndex}-${safeName}.png`;
  const outputPath = path.join(dir, filename);

  const prompt = buildAssetPackPrompt(contextResult.context, entryResult.entry);

  const result = await generateImageWithCodex({
    prompt,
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
    packId,
    itemIndex,
    name: entryResult.entry.name,
    imageUrl: `/generated/asset-packs/${packId}/${filename}`,
  });
}

type ParseResult<T> = { ok: true; context: T } | { ok: false; error: string };

function parseContext(
  raw: unknown,
): ParseResult<AssetPackContext> {
  if (!isObject(raw)) {
    return { ok: false, error: "`context` must be an object" };
  }
  const mode = raw["mode"];
  if (!isOneOf(mode, MODES)) {
    return {
      ok: false,
      error: `\`context.mode\` must be one of: ${MODES.join(", ")}`,
    };
  }
  const theme = raw["theme"];
  if (typeof theme !== "string" || theme.trim().length === 0) {
    return { ok: false, error: "`context.theme` is required" };
  }
  if (theme.length > MAX_THEME_LENGTH) {
    return {
      ok: false,
      error: `\`context.theme\` is too long (max ${MAX_THEME_LENGTH} chars)`,
    };
  }
  const style = raw["style"];
  if (!isOneOf(style, STYLES)) {
    return {
      ok: false,
      error: `\`context.style\` must be one of: ${STYLES.join(", ")}`,
    };
  }
  const frameSize = raw["frameSize"];
  if (typeof frameSize !== "number" || !FRAME_SIZES.includes(frameSize)) {
    return {
      ok: false,
      error: `\`context.frameSize\` must be one of: ${FRAME_SIZES.join(", ")}`,
    };
  }
  const bgRaw = raw["background"];
  if (!isObject(bgRaw)) {
    return { ok: false, error: "`context.background` must be an object" };
  }
  let background: AssetPackBackground;
  if (bgRaw["kind"] === "transparent") {
    background = { kind: "transparent" };
  } else if (bgRaw["kind"] === "solid") {
    const color = bgRaw["color"];
    if (typeof color !== "string" || !HEX_COLOR.test(color)) {
      return {
        ok: false,
        error: "`context.background.color` must be a hex string like #ff8800",
      };
    }
    background = { kind: "solid", color };
  } else {
    return {
      ok: false,
      error: "`context.background.kind` must be `transparent` or `solid`",
    };
  }

  return {
    ok: true,
    context: { mode, theme: theme.trim(), style, frameSize, background },
  };
}

type EntryResult =
  | { ok: true; entry: AssetPackEntry }
  | { ok: false; error: string };

function parseEntry(mode: AssetPackMode, raw: unknown): EntryResult {
  if (!isObject(raw)) {
    return { ok: false, error: "`entry` must be an object" };
  }
  const name = raw["name"];
  if (typeof name !== "string" || name.trim().length === 0) {
    return { ok: false, error: "`entry.name` is required" };
  }
  if (name.length > MAX_FIELD_LENGTH) {
    return { ok: false, error: "`entry.name` is too long" };
  }

  switch (mode) {
    case "items": {
      const description = raw["description"];
      if (description !== undefined && description !== null) {
        if (typeof description !== "string") {
          return {
            ok: false,
            error: "`entry.description` must be a string if provided",
          };
        }
        if (description.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.description` is too long" };
        }
      }
      const entry: ItemEntry = {
        name: name.trim(),
        description:
          typeof description === "string" ? description.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "characters": {
      const role = raw["role"];
      const personality = raw["personality"];
      if (typeof role !== "string" || role.trim().length === 0) {
        return { ok: false, error: "`entry.role` is required" };
      }
      if (
        typeof personality !== "string" ||
        personality.trim().length === 0
      ) {
        return { ok: false, error: "`entry.personality` is required" };
      }
      if (
        role.length > MAX_FIELD_LENGTH ||
        personality.length > MAX_FIELD_LENGTH
      ) {
        return {
          ok: false,
          error: `\`entry.role\` and \`entry.personality\` must be ≤ ${MAX_FIELD_LENGTH} chars`,
        };
      }
      const entry: CharacterEntry = {
        name: name.trim(),
        role: role.trim(),
        personality: personality.trim(),
      };
      return { ok: true, entry };
    }
    case "cards": {
      const cardType = raw["cardType"];
      if (typeof cardType !== "string" || cardType.trim().length === 0) {
        return { ok: false, error: "`entry.cardType` is required" };
      }
      if (cardType.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.cardType` is too long" };
      }
      const cost = raw["cost"];
      if (cost !== undefined && cost !== null) {
        if (typeof cost !== "string") {
          return { ok: false, error: "`entry.cost` must be a string" };
        }
        if (cost.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.cost` is too long" };
        }
      }
      const flavor = raw["flavor"];
      if (flavor !== undefined && flavor !== null) {
        if (typeof flavor !== "string") {
          return { ok: false, error: "`entry.flavor` must be a string" };
        }
        if (flavor.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.flavor` is too long" };
        }
      }
      const entry: CardEntry = {
        name: name.trim(),
        cardType: cardType.trim(),
        cost: typeof cost === "string" ? cost.trim() : undefined,
        flavor: typeof flavor === "string" ? flavor.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "tarot": {
      const meaning = raw["meaning"];
      if (typeof meaning !== "string" || meaning.trim().length === 0) {
        return { ok: false, error: "`entry.meaning` is required" };
      }
      if (meaning.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.meaning` is too long" };
      }
      const suit = raw["suit"];
      if (suit !== undefined && suit !== null) {
        if (typeof suit !== "string") {
          return { ok: false, error: "`entry.suit` must be a string" };
        }
        if (suit.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.suit` is too long" };
        }
      }
      const entry: TarotEntry = {
        name: name.trim(),
        meaning: meaning.trim(),
        suit: typeof suit === "string" ? suit.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "stickers": {
      const concept = raw["concept"];
      if (typeof concept !== "string" || concept.trim().length === 0) {
        return { ok: false, error: "`entry.concept` is required" };
      }
      if (concept.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.concept` is too long" };
      }
      const mood = raw["mood"];
      if (mood !== undefined && mood !== null) {
        if (typeof mood !== "string") {
          return { ok: false, error: "`entry.mood` must be a string" };
        }
        if (mood.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.mood` is too long" };
        }
      }
      const entry: StickerEntry = {
        name: name.trim(),
        concept: concept.trim(),
        mood: typeof mood === "string" ? mood.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "flashcards": {
      const translation = raw["translation"];
      if (
        typeof translation !== "string" ||
        translation.trim().length === 0
      ) {
        return { ok: false, error: "`entry.translation` is required" };
      }
      if (translation.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.translation` is too long" };
      }
      const example = raw["example"];
      if (example !== undefined && example !== null) {
        if (typeof example !== "string") {
          return { ok: false, error: "`entry.example` must be a string" };
        }
        if (example.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.example` is too long" };
        }
      }
      const partOfSpeech = raw["partOfSpeech"];
      if (partOfSpeech !== undefined && partOfSpeech !== null) {
        if (typeof partOfSpeech !== "string") {
          return {
            ok: false,
            error: "`entry.partOfSpeech` must be a string",
          };
        }
        if (partOfSpeech.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.partOfSpeech` is too long" };
        }
      }
      const entry: FlashcardEntry = {
        name: name.trim(),
        translation: translation.trim(),
        example: typeof example === "string" ? example.trim() : undefined,
        partOfSpeech:
          typeof partOfSpeech === "string" ? partOfSpeech.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "mood-board": {
      const concept = raw["concept"];
      if (typeof concept !== "string" || concept.trim().length === 0) {
        return { ok: false, error: "`entry.concept` is required" };
      }
      if (concept.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.concept` is too long" };
      }
      const mood = raw["mood"];
      if (mood !== undefined && mood !== null) {
        if (typeof mood !== "string") {
          return { ok: false, error: "`entry.mood` must be a string" };
        }
        if (mood.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.mood` is too long" };
        }
      }
      const entry: MoodboardEntry = {
        name: name.trim(),
        concept: concept.trim(),
        mood: typeof mood === "string" ? mood.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "mecha": {
      const pilot = raw["pilot"];
      const combatRole = raw["combatRole"];
      const signature = raw["signature"];
      if (typeof pilot !== "string" || pilot.trim().length === 0) {
        return { ok: false, error: "`entry.pilot` is required" };
      }
      if (
        typeof combatRole !== "string" ||
        combatRole.trim().length === 0
      ) {
        return { ok: false, error: "`entry.combatRole` is required" };
      }
      if (typeof signature !== "string" || signature.trim().length === 0) {
        return { ok: false, error: "`entry.signature` is required" };
      }
      if (
        pilot.length > MAX_FIELD_LENGTH ||
        combatRole.length > MAX_FIELD_LENGTH ||
        signature.length > MAX_FIELD_LENGTH
      ) {
        return { ok: false, error: "mecha fields too long" };
      }
      const entry: MechaEntry = {
        name: name.trim(),
        pilot: pilot.trim(),
        combatRole: combatRole.trim(),
        signature: signature.trim(),
      };
      return { ok: true, entry };
    }
    case "menu": {
      const cuisine = raw["cuisine"];
      const ingredients = raw["ingredients"];
      if (typeof cuisine !== "string" || cuisine.trim().length === 0) {
        return { ok: false, error: "`entry.cuisine` is required" };
      }
      if (
        typeof ingredients !== "string" ||
        ingredients.trim().length === 0
      ) {
        return { ok: false, error: "`entry.ingredients` is required" };
      }
      if (
        cuisine.length > MAX_FIELD_LENGTH ||
        ingredients.length > MAX_FIELD_LENGTH
      ) {
        return { ok: false, error: "menu fields too long" };
      }
      const presentation = raw["presentation"];
      if (presentation !== undefined && presentation !== null) {
        if (typeof presentation !== "string") {
          return { ok: false, error: "`entry.presentation` must be a string" };
        }
        if (presentation.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.presentation` is too long" };
        }
      }
      const entry: MenuEntry = {
        name: name.trim(),
        cuisine: cuisine.trim(),
        ingredients: ingredients.trim(),
        presentation:
          typeof presentation === "string" ? presentation.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "loot": {
      const rarity = raw["rarity"];
      const itemType = raw["itemType"];
      const description = raw["description"];
      if (!isOneOf(rarity, RARITIES)) {
        return {
          ok: false,
          error: `\`entry.rarity\` must be one of: ${RARITIES.join(", ")}`,
        };
      }
      if (typeof itemType !== "string" || itemType.trim().length === 0) {
        return { ok: false, error: "`entry.itemType` is required" };
      }
      if (
        typeof description !== "string" ||
        description.trim().length === 0
      ) {
        return { ok: false, error: "`entry.description` is required" };
      }
      if (
        itemType.length > MAX_FIELD_LENGTH ||
        description.length > MAX_FIELD_LENGTH
      ) {
        return { ok: false, error: "loot fields too long" };
      }
      const entry: LootEntry = {
        name: name.trim(),
        rarity,
        itemType: itemType.trim(),
        description: description.trim(),
      };
      return { ok: true, entry };
    }
    case "dice": {
      const kind = raw["kind"];
      const motif = raw["motif"];
      if (!isOneOf(kind, DICE_KINDS)) {
        return {
          ok: false,
          error: `\`entry.kind\` must be one of: ${DICE_KINDS.join(", ")}`,
        };
      }
      if (typeof motif !== "string" || motif.trim().length === 0) {
        return { ok: false, error: "`entry.motif` is required" };
      }
      if (motif.length > MAX_FIELD_LENGTH) {
        return { ok: false, error: "`entry.motif` is too long" };
      }
      const faceDetail = raw["faceDetail"];
      if (faceDetail !== undefined && faceDetail !== null) {
        if (typeof faceDetail !== "string") {
          return { ok: false, error: "`entry.faceDetail` must be a string" };
        }
        if (faceDetail.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.faceDetail` is too long" };
        }
      }
      const entry: DiceEntry = {
        name: name.trim(),
        kind,
        motif: motif.trim(),
        faceDetail:
          typeof faceDetail === "string" ? faceDetail.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "workout": {
      const muscleGroup = raw["muscleGroup"];
      const keyForm = raw["keyForm"];
      if (
        typeof muscleGroup !== "string" ||
        muscleGroup.trim().length === 0
      ) {
        return { ok: false, error: "`entry.muscleGroup` is required" };
      }
      if (typeof keyForm !== "string" || keyForm.trim().length === 0) {
        return { ok: false, error: "`entry.keyForm` is required" };
      }
      if (
        muscleGroup.length > MAX_FIELD_LENGTH ||
        keyForm.length > MAX_FIELD_LENGTH
      ) {
        return { ok: false, error: "workout fields too long" };
      }
      const equipment = raw["equipment"];
      if (equipment !== undefined && equipment !== null) {
        if (typeof equipment !== "string") {
          return { ok: false, error: "`entry.equipment` must be a string" };
        }
        if (equipment.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.equipment` is too long" };
        }
      }
      const entry: WorkoutEntry = {
        name: name.trim(),
        muscleGroup: muscleGroup.trim(),
        keyForm: keyForm.trim(),
        equipment:
          typeof equipment === "string" ? equipment.trim() : undefined,
      };
      return { ok: true, entry };
    }
    case "field-guide": {
      const kind = raw["kind"];
      const habitat = raw["habitat"];
      const features = raw["features"];
      if (!isOneOf(kind, FIELD_GUIDE_KINDS)) {
        return {
          ok: false,
          error: `\`entry.kind\` must be one of: ${FIELD_GUIDE_KINDS.join(", ")}`,
        };
      }
      if (typeof habitat !== "string" || habitat.trim().length === 0) {
        return { ok: false, error: "`entry.habitat` is required" };
      }
      if (typeof features !== "string" || features.trim().length === 0) {
        return { ok: false, error: "`entry.features` is required" };
      }
      if (
        habitat.length > MAX_FIELD_LENGTH ||
        features.length > MAX_FIELD_LENGTH
      ) {
        return { ok: false, error: "field-guide fields too long" };
      }
      const scientificName = raw["scientificName"];
      if (scientificName !== undefined && scientificName !== null) {
        if (typeof scientificName !== "string") {
          return {
            ok: false,
            error: "`entry.scientificName` must be a string",
          };
        }
        if (scientificName.length > MAX_FIELD_LENGTH) {
          return { ok: false, error: "`entry.scientificName` is too long" };
        }
      }
      const entry: FieldGuideEntry = {
        name: name.trim(),
        kind,
        scientificName:
          typeof scientificName === "string"
            ? scientificName.trim()
            : undefined,
        habitat: habitat.trim(),
        features: features.trim(),
      };
      return { ok: true, entry };
    }
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isOneOf<T>(value: unknown, allowed: readonly T[]): value is T {
  return (allowed as readonly unknown[]).includes(value);
}
