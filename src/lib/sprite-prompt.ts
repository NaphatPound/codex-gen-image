export type AssetType =
  | "character"
  | "prop"
  | "scene"
  | "tileset"
  | "icon";

export type FrameSize = 16 | 32 | 64 | 128;

export type AnimationType =
  | "idle"
  | "walk"
  | "run"
  | "attack"
  | "jump"
  | "death"
  | "cast"
  | "explosion"
  | "impact"
  | "shockwave";

export type DirectionCount = 4 | 8;

export type Layout =
  | { kind: "single" }
  | { kind: "animation"; animation: AnimationType; frameCount: number }
  | { kind: "directions"; directionCount: DirectionCount }
  | {
      kind: "animation-directions";
      animation: AnimationType;
      frameCount: number;
      directionCount: DirectionCount;
    }
  | { kind: "autotile-16" }
  | { kind: "autotile-blob-47" }
  | { kind: "model-sheet" };

export type StylePreset =
  | "nes"
  | "gameboy"
  | "snes"
  | "modern"
  | "monochrome"
  | "voxel";

export type ModelPreset =
  | "flux-pixel"
  | "retro-diffusion"
  | "ideogram-crisp"
  | "qwen-soft"
  | "sana-sharp";

export type Background =
  | { kind: "transparent" }
  | { kind: "solid"; color: string };

export type SpriteConfig = {
  description: string;
  assetType: AssetType;
  frameSize: FrameSize;
  layout: Layout;
  style: StylePreset;
  model: ModelPreset;
  background: Background;
  hasReferenceImage?: boolean;
};

export type SheetMeta = {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  canvasWidth: number;
  canvasHeight: number;
  layoutDescription: string;
};

const ASSET_TYPE_LABEL: Record<AssetType, string> = {
  character: "game character sprite",
  prop: "game prop / item sprite (weapon, potion, chest, etc.)",
  scene: "small pixel-art scene / background tile cluster",
  tileset: "game tileset (terrain tiles such as grass, stone, water)",
  icon: "UI icon for a game (skill, item, status)",
};

const STYLE_LABEL: Record<StylePreset, string> = {
  nes: "NES-era 8-bit pixel art, ~25 color palette, hard pixels, no anti-aliasing, no gradients",
  gameboy:
    "original Game Boy monochrome 4-shade palette (light cream → olive → dark olive → near-black), hard pixels, no anti-aliasing",
  snes: "SNES-era 16-bit pixel art, richer 64+ color palette, dithering allowed, hard pixels, no anti-aliasing",
  modern:
    "modern indie pixel art, painterly limited palette (32-48 colors), light dithering, sharp pixel edges, no anti-aliasing",
  monochrome:
    "1-bit monochrome pixel art, pure black on white, no shades of gray, hard pixels",
  voxel:
    "chunky 3D voxel art (Minecraft / Crossy Road / Cube World aesthetic), every form built from visible cube blocks with stair-step silhouettes, soft cel-shading on each cube face (lit / mid / shadow), warm rendered look, isometric or three-quarter camera angle preferred",
};

const MODEL_LABEL: Record<ModelPreset, string> = {
  "flux-pixel":
    "Render with a clean, balanced modern pixel-art look: crisp pixel edges, well-defined shapes, neutral-balanced palette, illustrative-but-readable silhouettes.",
  "retro-diffusion":
    "Render with a nostalgic late-90s console aesthetic: slightly chunkier shapes, warm color bias, 1-2 pixel dark outlines, evoking 32/64-bit era game art.",
  "ideogram-crisp":
    "Render with an ultra-crisp illustrative pixel-art look: strong 1-pixel black outlines on every shape, high-contrast palette, very deliberate per-pixel placement, almost sticker-like.",
  "qwen-soft":
    "Render with a soft, painterly pixel art look: smooth shading within shapes, gentle dithering for color transitions, slightly diffused interior detail. Outlines stay hard pixels (no anti-aliasing on the silhouette).",
  "sana-sharp":
    "Render with a minimalist pixel-art look: fewer interior details, large flat color regions, very limited interior palette, strong recognizable silhouettes that read at small sizes.",
};

const ANIMATION_LABEL: Record<AnimationType, string> = {
  idle: "idle (subtle breathing / weight shift loop)",
  walk: "walk cycle (alternating foot contact, mid-step, opposite foot, mid-step)",
  run: "run cycle (more dynamic than walk: bigger stride, both feet off the ground in some frames)",
  attack: "melee attack swing (windup → strike → follow-through → recover)",
  jump: "jump (crouch → takeoff → mid-air → landing)",
  death: "death (hit reaction → falling → on-ground)",
  cast: "magic cast (gather energy → release → recover)",
  explosion:
    "explosion FX (ignition spark → expanding fireball → peak with smoke ring → dissipating embers); the 'subject' IS the effect itself, no character",
  impact:
    "impact FX (initial flash → radial burst → debris ring → fading dust); no character, just the impact effect frames",
  shockwave:
    "shockwave / energy ring (point source → expanding ring → wide diffuse pulse → dissipated); no character, just the wave effect",
};

const DEFAULT_FRAME_COUNTS: Record<AnimationType, number> = {
  idle: 4,
  walk: 6,
  run: 8,
  attack: 6,
  jump: 4,
  death: 5,
  cast: 6,
  explosion: 8,
  impact: 6,
  shockwave: 6,
};

export function defaultFrameCount(animation: AnimationType): number {
  return DEFAULT_FRAME_COUNTS[animation];
}

export function computeSheetMeta(config: SpriteConfig): SheetMeta {
  const fs = config.frameSize;
  const { layout } = config;
  switch (layout.kind) {
    case "single":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: 1,
        rows: 1,
        canvasWidth: fs,
        canvasHeight: fs,
        layoutDescription: "single sprite",
      };
    case "animation":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: layout.frameCount,
        rows: 1,
        canvasWidth: fs * layout.frameCount,
        canvasHeight: fs,
        layoutDescription: `${layout.frameCount}-frame ${layout.animation} animation in a single horizontal row`,
      };
    case "directions":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: layout.directionCount,
        rows: 1,
        canvasWidth: fs * layout.directionCount,
        canvasHeight: fs,
        layoutDescription: `${layout.directionCount}-direction view set in a single horizontal row`,
      };
    case "animation-directions":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: layout.frameCount,
        rows: layout.directionCount,
        canvasWidth: fs * layout.frameCount,
        canvasHeight: fs * layout.directionCount,
        layoutDescription: `${layout.directionCount} directions × ${layout.frameCount}-frame ${layout.animation} animation grid`,
      };
    case "autotile-16":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: 4,
        rows: 4,
        canvasWidth: fs * 4,
        canvasHeight: fs * 4,
        layoutDescription: "16-tile mini-blob autotile (4×4 grid)",
      };
    case "autotile-blob-47":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: 8,
        rows: 6,
        canvasWidth: fs * 8,
        canvasHeight: fs * 6,
        layoutDescription: "47-tile Wang blob autotile (8×6 grid, last cell unused)",
      };
    case "model-sheet":
      return {
        frameWidth: fs,
        frameHeight: fs,
        columns: 3,
        rows: 3,
        canvasWidth: fs * 3,
        canvasHeight: fs * 3,
        layoutDescription: "Character model sheet (3×3 — angles, expressions, poses)",
      };
  }
}

function describeDirections(count: DirectionCount): string {
  if (count === 4) {
    return "south (down), west (left), east (right), north (up) — in this exact column order from left to right";
  }
  return "south, south-west, west, north-west, north, north-east, east, south-east — in this exact column order from left to right";
}

function describeAnimationOrder(
  animation: AnimationType,
  frameCount: number,
): string {
  return `${frameCount} keyframes of ${ANIMATION_LABEL[animation]}, evenly spaced through the action and ordered left-to-right so they play as a smooth loop when read in sequence`;
}

function describeLayout(layout: Layout): string[] {
  switch (layout.kind) {
    case "single":
      return ["A single sprite, centered in the frame."];
    case "animation":
      return [
        `A horizontal animation strip with ${layout.frameCount} frames, all the same character/object.`,
        describeAnimationOrder(layout.animation, layout.frameCount) + ".",
      ];
    case "directions":
      return [
        `A horizontal direction-set strip with ${layout.directionCount} frames, all the same character/object.`,
        `Frames depict the same pose viewed from these directions: ${describeDirections(
          layout.directionCount,
        )}.`,
      ];
    case "animation-directions":
      return [
        `A 2D grid of sprites: ${layout.directionCount} rows × ${layout.frameCount} columns.`,
        `Each ROW is one direction. Top to bottom rows correspond to: ${describeDirections(
          layout.directionCount,
        )}.`,
        `Within each row, the columns are ${describeAnimationOrder(
          layout.animation,
          layout.frameCount,
        )}.`,
      ];
    case "autotile-16":
      return [
        `A 4×4 autotile mini-blob tileset (16 cells total) for terrain that connects to itself on 4 sides (N/E/S/W).`,
        `Each cell is one of the 16 unique tile permutations needed by a tilemap autotiler. The 16 cells correspond to every combination of "is the neighbor on side X also this terrain" for the four sides — so cells include: solid interior, all 4 single-side edges (N/E/S/W edge), all 4 outer corners (NE/SE/SW/NW outer), all 4 inner corners (NE/SE/SW/NW inner concave), pipe ends, and isolated single tile.`,
        `Lay out the 16 cells in a 4×4 grid that another developer could load into Tiled / Godot / Unity as a 16-tile autotile source. Every cell must seamlessly tile against neighboring cells of the same terrain.`,
        `The illustrated material in every cell is the SAME terrain (same color, texture, lighting) — only the EDGES of that terrain shape differ between cells.`,
      ];
    case "autotile-blob-47":
      return [
        `An 8×6 grid (48 cells, last cell may be left blank/transparent) representing all 47 unique Wang "blob" tiles for a self-connecting terrain.`,
        `These 47 tiles cover every possible combination of orthogonal AND diagonal neighbor presence (where diagonals only matter when both adjacent orthogonals are present), used by Wang/Blob autotile algorithms in engines like Godot's autotile-3 mode.`,
        `Lay them in a consistent rectangular grid so a developer can slice the sheet into 47 named tiles. Cells must seamlessly tile against neighbors of the same terrain.`,
        `The illustrated material in every cell is the SAME terrain — only the shape of the terrain edge differs between cells.`,
      ];
    case "model-sheet":
      return [
        `A 3×3 character model sheet (9 cells total). Same character in every cell, identical proportions / outfit / palette. Only the angle, expression, or pose changes per cell.`,
        `Cell layout (left-to-right, top-to-bottom):`,
        `  Row 1 (angle views): front view, three-quarter view, side profile view.`,
        `  Row 2 (expressions, head-and-shoulders crop): neutral, smile, angry/serious.`,
        `  Row 3 (action poses, full body): signature pose A, signature pose B, gear/outfit detail close-up.`,
        `Maintain a CONSISTENT pivot and silhouette across angle-view cells so a 3D modeler / sprite artist could reference them. Do not add captions, arrows, axis labels, or framing borders — clean cells only.`,
      ];
  }
}

function describeBackground(bg: Background): string {
  if (bg.kind === "transparent") {
    return "Background of every cell must be FULLY TRANSPARENT (alpha 0). Do not draw any background color, sky, ground, or shadow plane.";
  }
  return `Background of every cell must be a solid flat color: ${bg.color}. No gradients or extra elements.`;
}

export function buildSpritePrompt(config: SpriteConfig): string {
  const meta = computeSheetMeta(config);
  const layoutLines = describeLayout(config.layout);

  const lines: string[] = [
    `Generate a single PNG sprite sheet for 2D game development.`,
    ``,
    `Subject: ${ASSET_TYPE_LABEL[config.assetType]}.`,
    `Description from the user:`,
    `"""`,
    config.description,
    `"""`,
    ``,
  ];

  if (config.hasReferenceImage) {
    lines.push(
      `The user has also provided a REFERENCE IMAGE (path is supplied separately by the wrapping instruction). Inspect that reference and treat it as the primary visual guide for character design / silhouette / palette. The text description above clarifies what to draw; the reference shows how it should look. Stay faithful to the reference but adapt the subject to the sheet layout below.`,
      ``,
    );
  }

  lines.push(
    `Rendering preset: ${MODEL_LABEL[config.model]}`,
    `Pixel-art style: ${STYLE_LABEL[config.style]}.`,
    `Each cell in the sheet must read as ${config.frameSize}×${config.frameSize} pixel art (limited internal detail appropriate to that resolution). Treat the cell as a tiny canvas — do not render high-detail painterly art.`,
    ``,
    `Sheet layout:`,
    ...layoutLines.map((l) => `- ${l}`),
    `- Every cell is exactly the same width and height. Use a strict, perfectly aligned grid with no gaps, padding, borders, or labels.`,
    `- Keep the character/object pivot point and silhouette consistent across all cells so a game engine can slice the sheet on a fixed grid.`,
    `- Maintain visual consistency: same character design, palette, lighting direction, and proportions across every cell.`,
    ``,
    `Final canvas: ${meta.canvasWidth}×${meta.canvasHeight} pixels exactly (${meta.columns} columns × ${meta.rows} row${meta.rows === 1 ? "" : "s"} of ${config.frameSize}×${config.frameSize} cells).`,
    describeBackground(config.background),
    ``,
    `Do NOT add captions, frame numbers, watermarks, signatures, axis labels, or any text or UI chrome. Just the sprite sheet image.`,
  );

  return lines.join("\n");
}
