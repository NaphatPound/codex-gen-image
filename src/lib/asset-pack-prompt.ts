export type AssetPackMode =
  | "items"
  | "characters"
  | "cards"
  | "tarot"
  | "stickers"
  | "flashcards"
  | "mood-board"
  | "mecha"
  | "menu"
  | "loot"
  | "dice"
  | "workout"
  | "field-guide";

export type AssetPackStyle =
  | "pixel-art"
  | "anime"
  | "painterly"
  | "flat-vector"
  | "realistic-3d"
  | "ink-bw";

export type AssetPackBackground =
  | { kind: "transparent" }
  | { kind: "solid"; color: string };

export type ItemEntry = {
  name: string;
  description?: string;
};

export type CharacterEntry = {
  name: string;
  role: string;
  personality: string;
};

export type CardEntry = {
  name: string;
  cardType: string;
  cost?: string;
  flavor?: string;
};

export type TarotEntry = {
  name: string;
  meaning: string;
  suit?: string;
};

export type StickerEntry = {
  name: string;
  concept: string;
  mood?: string;
};

export type FlashcardEntry = {
  name: string;
  translation: string;
  example?: string;
  partOfSpeech?: string;
};

export type MoodboardEntry = {
  name: string;
  concept: string;
  mood?: string;
};

export type MechaEntry = {
  name: string;
  pilot: string;
  combatRole: string;
  signature: string;
};

export type MenuEntry = {
  name: string;
  cuisine: string;
  ingredients: string;
  presentation?: string;
};

export type LootRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "mythic";

export type LootEntry = {
  name: string;
  rarity: LootRarity;
  itemType: string;
  description: string;
};

export type DiceTokenKind =
  | "d4"
  | "d6"
  | "d8"
  | "d10"
  | "d12"
  | "d20"
  | "token-round"
  | "counter-square";

export type DiceEntry = {
  name: string;
  kind: DiceTokenKind;
  motif: string;
  faceDetail?: string;
};

export type WorkoutEntry = {
  name: string;
  muscleGroup: string;
  keyForm: string;
  equipment?: string;
};

export type FieldGuideKind = "plant" | "animal" | "insect" | "creature";

export type FieldGuideEntry = {
  name: string;
  kind: FieldGuideKind;
  scientificName?: string;
  habitat: string;
  features: string;
};

export type AssetPackEntry =
  | ItemEntry
  | CharacterEntry
  | CardEntry
  | TarotEntry
  | StickerEntry
  | FlashcardEntry
  | MoodboardEntry
  | MechaEntry
  | MenuEntry
  | LootEntry
  | DiceEntry
  | WorkoutEntry
  | FieldGuideEntry;

export type AssetPackContext = {
  mode: AssetPackMode;
  theme: string;
  style: AssetPackStyle;
  frameSize: number;
  background: AssetPackBackground;
};

const STYLE_LABEL: Record<AssetPackStyle, string> = {
  "pixel-art":
    "pixel art, hard pixels, no anti-aliasing, limited palette (~32-48 colors), crisp silhouettes",
  anime:
    "anime / manga illustration style, clean line art, cel-shaded coloring, expressive features",
  painterly:
    "painterly digital illustration, visible brushwork, rich color depth, soft edges within shapes",
  "flat-vector":
    "flat vector illustration, geometric shapes, no gradients, clean bold colors, minimal detail",
  "realistic-3d":
    "stylized 3D render, soft global illumination, semi-realistic materials, hero asset look",
  "ink-bw":
    "black-and-white ink illustration, hatching for shadows, no color, comic book aesthetic",
};

const MODE_LABEL: Record<AssetPackMode, string> = {
  items: "game item / inventory icon",
  characters: "character portrait (head and shoulders, three-quarter view)",
  cards: "complete trading card face (illustration + frame + name banner + stats area)",
  tarot: "complete tarot card face with ornate frame and symbolic illustration",
  stickers: "single die-cut sticker design (centered subject with thick white border)",
  flashcards: "vocabulary flashcard with the word and an illustrated visual context",
  "mood-board": "single Pinterest-style aesthetic image for a mood board collection",
  mecha: "mecha / giant robot hero shot (full-body three-quarter view, industrial detail)",
  menu: "restaurant-grade food photography of a single dish (top-down or 30° angle)",
  loot: "RPG loot drop — single item icon with rarity-appropriate visual treatment (frame, glow, FX)",
  dice: "tabletop game custom dice or token — single rendered piece with motif-based engraving",
  workout: "exercise form reference card — labeled illustration of a single exercise from front and side angles",
  "field-guide": "scientific field-guide plate — museum-quality labeled illustration of a single species (real or fictional)",
};

const DICE_KIND_LABEL: Record<DiceTokenKind, string> = {
  d4: "four-sided die (tetrahedron, three triangular faces visible from a 3/4 angle)",
  d6: "six-sided die (cube, three faces visible from a 3/4 angle)",
  d8: "eight-sided die (octahedron, multiple triangular faces visible)",
  d10: "ten-sided die (kite-shaped faces, classic D&D look)",
  d12: "twelve-sided die (dodecahedron, pentagonal faces)",
  d20: "twenty-sided die (icosahedron, many small triangular faces, the classic critical-roll die)",
  "token-round": "round flat token / counter (about coin-sized), embossed motif on the face",
  "counter-square": "small square counter chip (like a board-game token), motif printed on the face",
};

const RARITY_STYLE: Record<LootRarity, string> = {
  common:
    "no glow or aura. Plain frame in dull gray-brown. Subdued palette, slightly desaturated. Item looks well-used / mundane.",
  uncommon:
    "subtle green tint glow around the silhouette. Clean simple frame in muted forest green. Item feels well-crafted but standard.",
  rare:
    "moderate cool blue aura around the silhouette. Frame has small ornamental flourishes in steel-blue. Slight sparkle FX in 1-2 places.",
  epic:
    "strong purple magical glow / smoky aura. Ornate frame with intricate filigree in purple-violet. Several sparkle FX. Item feels imbued with power.",
  legendary:
    "dramatic gold radiant glow with light-rays emanating outward. Highly ornate frame with gold filigree and gem accents. Particle FX (sparks, embers) drifting up. Item visually 'reads as legendary' at a glance.",
  mythic:
    "intense rainbow / iridescent prismatic aura with shifting color bands. Elaborate frame combining multiple materials (gold + obsidian + crystal). Heavy particle FX. Item appears almost divine — slightly distorts the surrounding space.",
};

function describeBackground(bg: AssetPackBackground): string {
  if (bg.kind === "transparent") {
    return "Background must be FULLY TRANSPARENT (alpha 0). No background plane, no shadow.";
  }
  return `Background must be a solid flat color: ${bg.color}. No gradients or extras.`;
}

function describeItem(entry: ItemEntry): string[] {
  const lines = [`Item name: ${entry.name}.`];
  if (entry.description && entry.description.trim()) {
    lines.push(`Notes: ${entry.description.trim()}.`);
  }
  return lines;
}

function describeCharacter(entry: CharacterEntry): string[] {
  return [
    `Character name: ${entry.name}.`,
    `Role: ${entry.role}.`,
    `Personality / look notes: ${entry.personality}.`,
    `Show head and shoulders, three-quarter view, neutral confident expression. The character must be clearly identifiable — facial features, hair, signature outfit pieces should be readable at thumbnail size.`,
  ];
}

function describeCard(entry: CardEntry): string[] {
  const lines = [
    `Card name: ${entry.name}.`,
    `Card type: ${entry.cardType}.`,
  ];
  if (entry.cost && entry.cost.trim()) {
    lines.push(`Cost / power: ${entry.cost.trim()}.`);
  }
  if (entry.flavor && entry.flavor.trim()) {
    lines.push(`Flavor text: ${entry.flavor.trim()}.`);
  }
  lines.push(
    `Render the COMPLETE card face as a single rectangular image: title banner at top with the card name (rendered as readable text), large central illustration area filling most of the card, ornamental frame around the card, and a stats/cost area at the bottom with the cost/power value (also rendered as readable text). Use a layout consistent with trading-card games like MTG / Hearthstone.`,
  );
  return lines;
}

function describeTarot(entry: TarotEntry): string[] {
  const lines = [
    `Tarot card name: ${entry.name}.`,
    `Meaning to convey visually: ${entry.meaning}.`,
  ];
  if (entry.suit && entry.suit.trim()) {
    lines.push(`Suit / arcana: ${entry.suit.trim()}.`);
  }
  lines.push(
    `Render the COMPLETE tarot card face: a tall rectangular card centered on the canvas with an ornate decorative frame / border, the card name rendered as readable serif text in a banner at the bottom (or top), and a richly symbolic central illustration that represents the meaning. Use traditional tarot composition language — symmetrical, hieratic, dreamlike. The tarot card itself is taller than wide; pad the surrounding canvas on the left/right so the card sits centered with breathing room.`,
  );
  return lines;
}

function describeSticker(entry: StickerEntry): string[] {
  const lines = [
    `Sticker name: ${entry.name}.`,
    `Sticker concept: ${entry.concept}.`,
  ];
  if (entry.mood && entry.mood.trim()) {
    lines.push(`Emotional tone: ${entry.mood.trim()}.`);
  }
  lines.push(
    `Render as a single die-cut sticker: subject centered, expressive cartoony / bold-line style, surrounded by a thick uniform WHITE outer outline (the sticker border) — about 5-7% of the canvas wide on every side of the silhouette. Bold simple shapes that read clearly even at small size (Telegram / LINE / Discord scale). NO background scene, ground plane, or shadow. The area outside the white sticker border must be transparent.`,
  );
  return lines;
}

function describeFlashcard(entry: FlashcardEntry): string[] {
  const lines = [
    `Flashcard term: "${entry.name}".`,
    `Meaning / translation: ${entry.translation}.`,
  ];
  if (entry.partOfSpeech && entry.partOfSpeech.trim()) {
    lines.push(`Part of speech: ${entry.partOfSpeech.trim()}.`);
  }
  if (entry.example && entry.example.trim()) {
    lines.push(`Example use: "${entry.example.trim()}".`);
  }
  lines.push(
    `Render the COMPLETE flashcard face: a clean rectangular card with the term \"${entry.name}\" rendered as large readable text near the top center, and a simple illustrated visual context BELOW the term that immediately suggests the meaning at a glance. Keep the illustration uncluttered — one main subject, simple background, friendly cartoony style. The illustration's job is memory hook, not decoration. Card has a subtle border and lots of empty space.`,
  );
  return lines;
}

function describeMoodboard(entry: MoodboardEntry): string[] {
  const lines = [
    `Mood-board image label: "${entry.name}".`,
    `Visual concept: ${entry.concept}.`,
  ];
  if (entry.mood && entry.mood.trim()) {
    lines.push(`Emotional notes: ${entry.mood.trim()}.`);
  }
  lines.push(
    `Render as a single Pinterest / Tumblr-style aesthetic image — looks like an editorial photograph or curated still life. Cinematic composition, considered framing, naturalistic lighting that matches the pack's overall mood. NOT a product shot — an evocative scene. No subject explanation, no captions, no text on image. The whole point is the mood and atmosphere.`,
  );
  return lines;
}

function describeMecha(entry: MechaEntry): string[] {
  return [
    `Mecha designation: "${entry.name}".`,
    `Pilot: ${entry.pilot}.`,
    `Combat role: ${entry.combatRole}.`,
    `Signature equipment / visual hook: ${entry.signature}.`,
    `Render a hero shot of the mecha — full body, three-quarter view facing camera-left at a 45° angle, neutral standing pose with subtle weight on one leg. Show silhouette + scale + main weapons clearly. Industrial mechanical detail (panels, vents, joint articulation). Restate the pack's overall era and theme so this mecha looks like it belongs in the same fleet as the others.`,
  ];
}

function describeMenu(entry: MenuEntry): string[] {
  const lines = [
    `Dish name: "${entry.name}".`,
    `Cuisine: ${entry.cuisine}.`,
    `Key ingredients visible on the plate: ${entry.ingredients}.`,
  ];
  if (entry.presentation && entry.presentation.trim()) {
    lines.push(`Plating notes: ${entry.presentation.trim()}.`);
  }
  lines.push(
    `Render as restaurant-grade food photography — single hero shot of THIS DISH on a plate. Shoot top-down OR at a 30° angle (pick whichever flatters the dish). The pack's shared "theme" provides the table surface, props, and overall lighting mood — restate it so all dishes share a visual world (e.g. dark moody marble + warm key light, or bright cafe pine wood + window daylight). No text or labels on the image. Subject sharply focused, soft natural light.`,
  );
  return lines;
}

function describeLoot(entry: LootEntry): string[] {
  return [
    `Item name: "${entry.name}".`,
    `Item type: ${entry.itemType}.`,
    `Description: ${entry.description}.`,
    `Rarity tier: ${entry.rarity.toUpperCase()}.`,
    `Rarity visual treatment: ${RARITY_STYLE[entry.rarity]}`,
    `Render the item centered on the canvas, three-quarter or front view, with the rarity-appropriate frame and aura/glow as part of the image. The item silhouette must read clearly even with the FX. Match the pack's overall art direction (e.g. painterly fantasy / pixel art / 3D render).`,
  ];
}

function describeDice(entry: DiceEntry): string[] {
  const lines = [
    `Piece name: "${entry.name}".`,
    `Piece type: ${DICE_KIND_LABEL[entry.kind]}.`,
    `Motif / theme to engrave or print on the visible faces: ${entry.motif}.`,
  ];
  if (entry.faceDetail && entry.faceDetail.trim()) {
    lines.push(`Specific face detail: ${entry.faceDetail.trim()}.`);
  }
  lines.push(
    `Render the piece centered on the canvas, photorealistic 3D render with subtle drop shadow on a neutral surface. Show the piece large enough that the motif is clearly readable on the visible faces. For dice: standard pip / numeral arrangement is REPLACED by the motif (e.g. instead of "1 2 3" pips, the d6 face shows three small motif icons). The motif must integrate naturally with the piece's geometry. Match the pack's overall theme so all custom dice/tokens read as belonging to the same set.`,
  );
  return lines;
}

function describeWorkout(entry: WorkoutEntry): string[] {
  const lines = [
    `Exercise name: "${entry.name}".`,
    `Primary muscle group: ${entry.muscleGroup}.`,
    `Key form points to emphasize visually with arrows / cues: ${entry.keyForm}.`,
  ];
  if (entry.equipment && entry.equipment.trim()) {
    lines.push(`Equipment shown: ${entry.equipment.trim()}.`);
  }
  lines.push(
    `Render as a fitness reference card: SAME illustrated person shown from TWO angles side-by-side on the canvas — front view (left side) and side profile view (right side) — both performing the exercise's key position. Include thin dashed arrows / cue marks at the most important form-check points (knee tracking, spine angle, shoulder position, etc.). Clean educational illustration style — neutral palette, simple background. The exercise name appears as readable typography at the top of the card.`,
  );
  return lines;
}

function describeFieldGuide(entry: FieldGuideEntry): string[] {
  const lines = [
    `Subject common name: "${entry.name}".`,
    `Subject kind: ${entry.kind === "creature" ? "fictional creature (treat as if cataloging it for an in-world bestiary)" : `real ${entry.kind}`}.`,
  ];
  if (entry.scientificName && entry.scientificName.trim()) {
    lines.push(
      `Scientific / species name (italic in label): ${entry.scientificName.trim()}.`,
    );
  }
  lines.push(
    `Habitat / environment context: ${entry.habitat}.`,
    `Distinctive features to highlight on the plate: ${entry.features}.`,
    `Render as a museum-quality scientific illustration plate on aged off-white parchment background. Subject shown in 2-3 views (full body + at least one anatomical close-up) with thin elegant labels in English (and the scientific name in italics if real). Include a small scale-bar or "size compared to a human hand" reference. Vintage botanical / Audubon / D&D-bestiary aesthetic appropriate to the kind. Match the pack's overall art direction.`,
  );
  return lines;
}

function describeEntry(mode: AssetPackMode, entry: AssetPackEntry): string[] {
  switch (mode) {
    case "items":
      return describeItem(entry as ItemEntry);
    case "characters":
      return describeCharacter(entry as CharacterEntry);
    case "cards":
      return describeCard(entry as CardEntry);
    case "tarot":
      return describeTarot(entry as TarotEntry);
    case "stickers":
      return describeSticker(entry as StickerEntry);
    case "flashcards":
      return describeFlashcard(entry as FlashcardEntry);
    case "mood-board":
      return describeMoodboard(entry as MoodboardEntry);
    case "mecha":
      return describeMecha(entry as MechaEntry);
    case "menu":
      return describeMenu(entry as MenuEntry);
    case "loot":
      return describeLoot(entry as LootEntry);
    case "dice":
      return describeDice(entry as DiceEntry);
    case "workout":
      return describeWorkout(entry as WorkoutEntry);
    case "field-guide":
      return describeFieldGuide(entry as FieldGuideEntry);
  }
}

export function buildAssetPackPrompt(
  context: AssetPackContext,
  entry: AssetPackEntry,
): string {
  const lines = [
    `You are creating ONE image as part of a coordinated asset pack for a 2D game.`,
    `Asset role: ${MODE_LABEL[context.mode]}.`,
    ``,
    `Pack-wide theme: ${context.theme}.`,
    `Visual style for the entire pack: ${STYLE_LABEL[context.style]}.`,
    `All assets in this pack must share the same palette, lighting direction, line weight, and overall art direction so they look like a matched set when shown side by side.`,
    ``,
    `THIS specific asset:`,
    ...describeEntry(context.mode, entry).map((l) => `- ${l}`),
    ``,
    `Output specification:`,
    `- Final canvas: ${context.frameSize}×${context.frameSize} pixels, square.`,
    `- Subject must be centered and fill most of the frame with comfortable padding.`,
    `- ${describeBackground(context.background)}`,
    `- Do NOT add captions, watermarks, signatures, frame numbers, or external labels.`,
    context.mode === "cards" ||
    context.mode === "tarot" ||
    context.mode === "flashcards" ||
    context.mode === "workout" ||
    context.mode === "field-guide"
      ? `- Text IS allowed and required for this asset type — render it cleanly as part of the layout.`
      : `- No text anywhere on the image.`,
  ];
  return lines.join("\n");
}
