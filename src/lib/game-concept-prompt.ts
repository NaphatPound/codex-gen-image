import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

export type GameConceptMode =
  | "pitch-deck"
  | "dungeon-map"
  | "children-book"
  | "comic-strip"
  | "brand-kit"
  | "album-cover"
  | "coloring-book"
  | "slide-deck"
  | "wedding"
  | "world-atlas"
  | "dnd-session"
  | "ad-campaign"
  | "avatar-styles"
  | "tattoo"
  | "visual-novel"
  | "boss-phases"
  | "webtoon"
  | "music-video"
  | "restaurant-identity"
  | "crowdfunding"
  | "multi-platform-cover"
  | "audiobook"
  | "newsletter-pack"
  | "saas-landing"
  | "event-kit"
  | "anatomy"
  | "poetry"
  | "history-timeline"
  | "lab-procedure"
  | "outfit-lookbook"
  | "travel-itinerary"
  | "sports-team"
  | "greeting-cards"
  | "gig-poster"
  | "evolution"
  | "changelog";

export type GameAsset = {
  index: number;
  role: string;
  title: string;
  description: string;
  imagePrompt: string;
};

export type GameConceptPlan = {
  title: string;
  brief: string;
  assets: GameAsset[];
};

export type PlanResult =
  | { ok: true; plan: GameConceptPlan; log: string }
  | { ok: false; error: string; log: string };

type PlanOptions = {
  mode: GameConceptMode;
  spec: string;
  outputPath: string;
  workdir: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 5 * 60_000;

function buildPitchDeckPrompt(spec: string, outputPath: string): string {
  return [
    "You are a creative director helping plan a small concept package for a 2D game pitch.",
    "",
    "Game pitch from the user:",
    '"""',
    spec,
    '"""',
    "",
    "Plan a concept package consisting of 6 to 10 image assets that together communicate this game pitch to investors / playtesters. The package must include AT LEAST:",
    '- 1 key visual / cover art ("role": "key-art")',
    '- 2 to 4 environment / location concept paintings ("role": "environment")',
    '- 1 to 3 character concept illustrations ("role": "character")',
    '- 1 UI mockup of an in-game screen ("role": "ui-mock")',
    "Use additional roles like \"prop\" or \"item\" only if the pitch asks for them.",
    "",
    "For each asset produce:",
    '- "role": one of: key-art | environment | character | ui-mock | prop | item',
    '- "title": short label (2-5 words)',
    '- "description": 1-2 sentences in the same language as the pitch (Thai if user wrote in Thai), explaining what this asset shows and why it sells the pitch',
    '- "imagePrompt": a detailed English image-generation prompt — describe subject, framing, composition, lighting, mood, art style. Across all assets keep style/world/palette CONSISTENT so the package reads as one game',
    "",
    "Output STRICT JSON conforming to this TypeScript type:",
    "",
    "type Plan = {",
    "  title: string;       // overall game title",
    "  brief: string;       // refined 2-3 sentence pitch",
    "  assets: Array<{",
    "    index: number;     // 1-based contiguous",
    "    role: string;",
    "    title: string;",
    "    description: string;",
    "    imagePrompt: string;",
    "  }>;",
    "};",
    "",
    "Write ONLY the JSON document — no markdown fences, no commentary — to exactly this absolute path:",
    outputPath,
    "",
    "Then print only the absolute path on its own line. Do not ask any follow-up questions.",
  ].join("\n");
}

function buildDungeonMapPrompt(spec: string, outputPath: string): string {
  return [
    "You are a tabletop RPG game master assistant helping prep visual assets for a dungeon session.",
    "",
    "Dungeon specification from the user:",
    '"""',
    spec,
    '"""',
    "",
    "Plan a visual asset package for this dungeon session, 5 to 9 image assets total. The package MUST include:",
    '- Exactly 1 top-down dungeon map ("role": "map") showing room layout, doors, corridors, and key features. Style: hand-drawn parchment / battlemap, top-down view, grid optional. The map prompt should describe the floor plan in detail.',
    '- 2 to 4 key room or encounter illustrations ("role": "encounter") in three-quarter or isometric view, atmospheric',
    '- 1 to 3 NPC / monster portraits or key item illustrations ("role": "npc" or "item")',
    "",
    "For each asset produce:",
    '- "role": one of: map | encounter | npc | item',
    '- "title": short label (2-5 words)',
    '- "description": 1-2 sentences in the same language as the spec, explaining what is shown and how the GM uses it',
    '- "imagePrompt": detailed English prompt for image generation — for the map, describe the floor plan layout in spatial terms; for encounters/NPCs, describe subject, mood, lighting; keep palette/era consistent across all assets',
    "",
    "Output STRICT JSON conforming to this TypeScript type:",
    "",
    "type Plan = {",
    "  title: string;       // dungeon name",
    "  brief: string;       // 2-3 sentence summary of the dungeon",
    "  assets: Array<{",
    "    index: number;     // 1-based contiguous",
    "    role: string;",
    "    title: string;",
    "    description: string;",
    "    imagePrompt: string;",
    "  }>;",
    "};",
    "",
    "Write ONLY the JSON document — no markdown fences, no commentary — to exactly this absolute path:",
    outputPath,
    "",
    "Then print only the absolute path on its own line. Do not ask any follow-up questions.",
  ].join("\n");
}

function buildChildrenBookPrompt(spec: string, outputPath: string): string {
  return [
    "You are a children's book editor planning a fully illustrated picture book.",
    "",
    "User's story:",
    '"""',
    spec,
    '"""',
    "",
    "Plan a book of 5 to 12 pages where every page has a custom illustration.",
    "",
    "CRITICAL CONSISTENCY RULE: identify the main characters explicitly. Every imagePrompt that features the same character must restate that character's full visual description (hair color, clothing, facial features, body shape, accessories) verbatim — otherwise illustrations will drift and look like different characters between pages.",
    "",
    "For each page produce:",
    '- "role": "cover" | "page" | "back-cover"',
    '- "title": short label (e.g. "Page 3 — Meeting the fox")',
    '- "description": 1-2 sentences in the SAME LANGUAGE AS THE USER STORY explaining what happens on this page (this is the actual page text)',
    '- "imagePrompt": detailed English illustration prompt. ALWAYS restate the character description. Specify framing (full-page bleed, two-page spread, centered, etc.), lighting, composition, and a SINGLE consistent illustration style explicitly stated in every prompt (e.g. "soft watercolor with warm pastel palette, gentle ink outlines, slight grain texture")',
    "",
    "Output STRICT JSON conforming to:",
    "type Plan = {",
    "  title: string;       // book title",
    "  brief: string;       // 1-2 sentence summary",
    "  assets: Array<{ index: number; role: string; title: string; description: string; imagePrompt: string; }>;",
    "};",
    "",
    `Write ONLY the JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildComicStripPrompt(spec: string, outputPath: string): string {
  return [
    "You are a comic editor planning a short comic strip / manga sequence.",
    "",
    "User's scene / story:",
    '"""',
    spec,
    '"""',
    "",
    "Plan 3 to 12 panels. Decide pacing: which panels are wide establishing shots, which are close-ups for emotion, which are action beats.",
    "",
    "CRITICAL CONSISTENCY RULE: name the protagonist and supporting characters once with full visual description. EVERY panel imagePrompt must restate the character description so they stay recognizable across panels.",
    "",
    "For each panel produce:",
    '- "role": "panel"',
    '- "title": short label (e.g. "Panel 4 — The reveal")',
    '- "description": dialogue/captions (in user\'s language) and what happens this panel',
    '- "imagePrompt": detailed English. State frame composition (wide / medium / close-up / over-shoulder), camera angle, lighting, mood, AND restate the consistent character description. Use a SINGLE comic art style stated in every prompt (e.g. "modern manga, screentone shading, dynamic ink linework"). Speech bubbles allowed if dialogue is short (≤10 words); for longer dialogue leave clear empty space for adding text later.',
    "",
    "Output STRICT JSON:",
    "type Plan = {",
    "  title: string;       // strip title",
    "  brief: string;       // 1-2 sentence summary of the scene",
    "  assets: Array<{ index: number; role: string; title: string; description: string; imagePrompt: string; }>;",
    "};",
    "",
    `Write ONLY the JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildBrandKitPrompt(spec: string, outputPath: string): string {
  return [
    "You are a brand designer creating a small brand identity kit.",
    "",
    "User's brand brief (name + business + values + audience):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 visual assets covering: primary logo, 1-2 logo variations (horizontal lockup, monochrome), favicon / app icon, social avatar, business card mockup, and optionally a branded pattern or merch mockup.",
    "",
    "CRITICAL: lock the visual SYSTEM first, in the brief field. State explicitly:",
    "- Palette: max 4 colors with hex codes",
    "- Typography vibe (geometric sans / friendly serif / bold display / handwritten script etc.)",
    "- Logo concept (wordmark / lettermark / pictorial / combination)",
    "Restate this system verbatim in every asset's imagePrompt so all assets read as one brand.",
    "",
    "For each asset produce:",
    '- "role": "logo-primary" | "logo-secondary" | "logo-mono" | "favicon" | "avatar" | "business-card" | "pattern" | "merch"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language) explaining the asset and how to use it',
    '- "imagePrompt": detailed English. RESTATE palette + typography vibe + logo concept. Specify aspect ratio (square / horizontal / vertical) appropriate to asset type. For logo assets, render the actual brand name as readable text in the chosen typography vibe.',
    "",
    "Output STRICT JSON:",
    "type Plan = { title: string; brief: string; assets: Array<{ index: number; role: string; title: string; description: string; imagePrompt: string; }>; };",
    "",
    `Write ONLY the JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildAlbumCoverPrompt(spec: string, outputPath: string): string {
  return [
    "You are an art director designing a small visual identity for a music release (album, EP, or single).",
    "",
    "User's brief (artist + tracks + mood / genre):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 assets: main cover (square 1:1), 1-3 single artworks (one per featured track, sharing aesthetic but differing per song mood), back cover with track-list area, streaming canvas (vertical 9:16, looping mood), and a banner for social (16:9 or 21:9).",
    "",
    "CRITICAL: define the visual concept ONCE in the brief field — palette, photo vs illustration, typography vibe, recurring motif. Restate it in every asset's imagePrompt so the release looks cohesive.",
    "",
    "For each asset produce:",
    '- "role": "main-cover" | "single" | "back-cover" | "canvas" | "banner"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language)',
    '- "imagePrompt": detailed English. Restate the visual concept (palette + style + motif). State the aspect ratio explicitly. For covers and singles, leave room for type — do NOT render the artist name unless the concept calls for it; let the user composite type later.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY the JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildColoringBookPrompt(spec: string, outputPath: string): string {
  return [
    "You are designing a printable children's coloring book.",
    "",
    "User's brief (theme + age range + page count):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 16 coloring pages. Each page should feature ONE clear, kid-friendly subject with bold black outlines on pure white, no shading, no fills, no gray — only crisp ink-line drawings ready to be colored in.",
    "",
    "CRITICAL: every imagePrompt must explicitly state: pure black-and-white line art, thick clean outlines (~3-4 pixels wide), NO interior shading, NO crosshatching, NO gray fills, large simple shapes, plenty of empty enclosed regions to color, age-appropriate complexity, white background. The age range determines line weight and detail density: younger = chunkier and simpler.",
    "",
    "For each page produce:",
    '- "role": "page-cover" (only the first one) | "page"',
    '- "title": short page label (e.g. "Page 4 — Friendly Octopus")',
    '- "description": 1-2 sentences (user\'s language) describing the subject and what makes it fun to color',
    '- "imagePrompt": detailed English. State the subject clearly + every line-art constraint above.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildSlideDeckPrompt(spec: string, outputPath: string): string {
  return [
    "You are an art director creating illustrations for a presentation slide deck.",
    "",
    "User's outline (paste of slide titles + bullets, OR a topic):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 12 slide illustrations. Each slide should have ONE custom illustration that matches its message. The DECK must read as one cohesive set — same illustration style, same palette, same line weight across every slide.",
    "",
    "CRITICAL CONSISTENCY: in the brief field, lock the visual system: palette (max 5 colors with hex codes), illustration style (e.g. \"flat geometric vector with thin accent lines, pastel palette, soft drop shadows\"), and recurring motifs. Restate this verbatim in EVERY imagePrompt so all slide illustrations look like one set.",
    "",
    "For each slide produce:",
    '- "role": "slide-cover" | "slide" | "slide-divider" | "slide-closing"',
    '- "title": short label matching the slide topic',
    '- "description": 1-2 sentences (user\'s language) — what concept is being illustrated and why this image supports it',
    '- "imagePrompt": detailed English. State the subject + restate the visual system. Aspect ratio 16:9 unless slide is a divider/icon. Leave generous negative space for headline text to be added later — do NOT render any text in the illustration.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildWeddingPrompt(spec: string, outputPath: string): string {
  return [
    "You are a wedding stationery designer creating a coordinated paper goods set.",
    "",
    "User's brief (couple names + date + venue + theme + style):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 stationery pieces: save-the-date, main invitation, RSVP card, menu card, table number, thank-you card, and optionally welcome sign or program.",
    "",
    "CRITICAL: lock the visual system in the brief field — palette (max 4 colors with hex), typography vibe (script + serif pairing / modern sans / hand-lettered etc.), motifs (florals / geometric / botanical / minimal). Restate verbatim in every imagePrompt so the suite looks like one wedding.",
    "",
    "For each piece produce:",
    '- "role": "save-the-date" | "invitation" | "rsvp" | "menu" | "table-number" | "thank-you" | "welcome-sign" | "program"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language) explaining how this piece is used',
    '- "imagePrompt": detailed English. Restate the visual system. Specify aspect ratio (typically 5:7 portrait for invites, 4:6 for save-the-dates, square for table numbers). Render the actual couple names and date as readable typography in the chosen vibe; mention them explicitly in each prompt where they belong.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildWorldAtlasPrompt(spec: string, outputPath: string): string {
  return [
    "You are a worldbuilder / cartographer planning visual assets for a fictional setting.",
    "",
    "User's lore brief (world name + factions + geography + tone):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 visual assets: world map (continent / planet level), 2-4 region maps (zoom-in of specific regions), 1-2 city or settlement layouts, optional flag / heraldry of major factions.",
    "",
    "CRITICAL: lock map style ONCE in the brief — parchment hand-drawn / inked compass-rose / modern cartography / fantasy-painted etc. Restate in every imagePrompt so all maps feel like the same world.",
    "",
    "For each asset produce:",
    '- "role": "world-map" | "region-map" | "city-map" | "flag" | "heraldry"',
    '- "title": short label (use lore-flavored names)',
    '- "description": 1-2 sentences (user\'s language) describing what is shown — geography, key landmarks, who lives there',
    '- "imagePrompt": detailed English. Restate map style. For maps: describe the spatial layout in concrete terms (coastlines, mountain ranges, rivers, settlements, labels). For flags: describe shape, palette, central symbol. The map labels (if any) must be in a fantasy-language-appropriate latinate or runic style; the user can replace them later.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildDndSessionPrompt(spec: string, outputPath: string): string {
  return [
    "You are a tabletop RPG game master assistant prepping a full visual asset package for an upcoming session.",
    "",
    "Session brief (location, expected encounters, NPCs, key items, tone):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 12 assets covering: at least one battlemap or location map, NPC portraits for every named NPC, key item / magic item illustrations, and atmospheric establishing shots for important locations.",
    "",
    "CRITICAL: lock the era/genre/tone in the brief. All assets should share palette + lighting + level of stylization so they feel like one session's reference material.",
    "",
    "For each asset produce:",
    '- "role": "battlemap" | "location-shot" | "npc-portrait" | "item" | "handout"',
    '- "title": short label (NPC name, location name, or item name)',
    '- "description": 1-2 sentences (user\'s language) — what GM uses this for and what it shows',
    '- "imagePrompt": detailed English. For battlemaps: top-down view, optional grid mention, describe room layout in spatial terms. For location-shots: three-quarter or isometric atmospheric. For NPCs: head-and-shoulders portrait, restate full visual description for consistency. For items: centered on neutral background. Restate the session\'s palette + tone in every prompt.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildAdCampaignPrompt(spec: string, outputPath: string): string {
  return [
    "You are a creative director planning a multi-format ad campaign.",
    "",
    "User's campaign brief (product, audience, key message, visual direction):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 8 creatives across DIFFERENT aspect ratios — each must use the SAME central campaign concept (key visual + tagline direction + palette) recomposed to fit the canvas:",
    "- 1:1 square (Instagram feed)",
    "- 9:16 vertical (Story / Reel / TikTok)",
    "- 16:9 horizontal (YouTube pre-roll, web banner)",
    "- 1.91:1 (Facebook link share)",
    "- 4:5 portrait feed",
    "- Optional: 3:1 super-wide leaderboard, 4:1 mobile banner",
    "",
    "CRITICAL: lock the campaign concept ONCE in the brief field — key visual subject, palette (max 4 hex codes), typography vibe, headline tagline if any. Restate verbatim in every imagePrompt; only the COMPOSITION changes per aspect ratio so the campaign reads as one consistent message everywhere.",
    "",
    "For each creative produce:",
    '- "role": "ig-square" | "story" | "youtube-horizontal" | "fb-link" | "portrait-feed" | "leaderboard" | "mobile-banner"',
    '- "title": e.g. "Story 9:16 — Hero Hook"',
    '- "description": 1-2 sentences (user\'s language) — which platform/use, why this composition works for that aspect',
    '- "imagePrompt": detailed English. Restate the campaign concept. State the EXACT aspect ratio. Describe composition. If a tagline is given, render it as readable type in the chosen typography vibe at the appropriate scale; otherwise leave clear empty space for the tagline.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildAvatarStylesPrompt(spec: string, outputPath: string): string {
  return [
    "You are a portrait artist creating multiple stylistic interpretations of the SAME person.",
    "",
    "User's subject description (the person to render):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 avatar variants — each one is the same individual rendered in a DIFFERENT art style. Pick 5-9 of these (or equivalents):",
    "- modern anime / cel-shaded",
    "- 32x32 or 64x64 pixel art",
    "- Studio Ghibli soft watercolor",
    "- Pixar-style 3D render",
    "- classical oil painting portrait",
    "- pen-and-ink line drawing",
    "- vaporwave / chromatic neon",
    "- low-poly geometric",
    "- newspaper halftone / risograph",
    "",
    "CRITICAL: lock the PERSON'S features once in the brief — hair, face shape, eye color, defining clothing, accessories, distinctive marks. Restate this verbatim in EVERY imagePrompt so each style still depicts the same individual. Vary ONLY the rendering style, not the person.",
    "",
    "For each variant produce:",
    '- "role": "avatar"',
    '- "title": "<Style Name> Avatar"',
    '- "description": 1-2 sentences (user\'s language) about the style and where this avatar fits (profile pic / banner / sticker)',
    '- "imagePrompt": detailed English. Restate the person verbatim + state the rendering style explicitly + framing (centered head-and-shoulders, square aspect, neutral confident expression unless style suggests otherwise).',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildTattooPrompt(spec: string, outputPath: string): string {
  return [
    "You are a tattoo artist designing concept variants for a client.",
    "",
    "User's tattoo concept brief (subject, mood, body part, size):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 4 to 8 design variants. SAME core concept, DIFFERENT tattoo style treatments:",
    "- fineline (thin clean lines)",
    "- traditional American / sailor jerry (bold black outlines, limited palette)",
    "- blackwork / solid black",
    "- watercolor (color washes without outlines)",
    "- Japanese irezumi (waves, peony motifs, traditional)",
    "- dotwork / pointillism",
    "- minimalist linear",
    "- neo-traditional (modern bold lines + richer palette)",
    "",
    "Optionally include 1-2 \"body mockup\" variants showing the tattoo placed on the requested body part at proportional size.",
    "",
    "CRITICAL: every imagePrompt restates the core subject clearly + states the tattoo style explicitly. Maintain a recognizable silhouette across variants so they read as the same idea.",
    "",
    "For each variant produce:",
    '- "role": "design" | "body-mockup"',
    '- "title": e.g. "Fineline design", "Mockup on forearm"',
    '- "description": 1-2 sentences (user\'s language) on the style and what kind of vibe it gives',
    '- "imagePrompt": detailed English. State subject + tattoo style. For "design": tattoo isolated on plain white background (no body), centered. For "body-mockup": tattoo rendered on the requested body part with realistic skin texture, naturalistic lighting, proportional sizing.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildVisualNovelPrompt(spec: string, outputPath: string): string {
  return [
    "You are art director for a visual novel game, planning a complete asset pack.",
    "",
    "User's brief (story setup, cast, setting, tone):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 8 to 15 assets covering: 3-6 character sprites (each in multiple expressions: neutral / smile / angry / surprised / sad / blush — pick the most useful 4 per character), 3-5 backgrounds (the recurring locations), and 1-2 UI elements (dialogue box, title screen frame).",
    "",
    "CRITICAL CONSISTENCY: in the brief field document a CHARACTER BIBLE — each named character with full visual description (hair, face, outfit, height, signature accessories). Every imagePrompt that features that character must restate the description verbatim, then state which expression. Backgrounds use the same lighting / color palette across all locations so the world feels cohesive.",
    "",
    "For each asset produce:",
    '- "role": "character-sprite" | "background" | "ui-dialogue" | "ui-title"',
    '- "title": label like "Mira — neutral" or "Schoolyard — afternoon"',
    '- "description": 1-2 sentences (user\'s language) about the asset and when it appears',
    '- "imagePrompt": detailed English. For characters: head-to-mid-thigh standing pose against transparent background, the SPECIFIC expression, restate full character description. For backgrounds: empty scene without characters (characters layer on top in-engine), wide aspect, dramatic but not distracting. State a SINGLE consistent illustration style explicitly in every prompt (e.g. "modern visual-novel anime, soft cel shading, clean ink lines").',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildBossPhasesPrompt(spec: string, outputPath: string): string {
  return [
    "You are a creature / boss designer planning visual phases of a game boss.",
    "",
    "User's boss brief (concept, pilot/owner, theme, story role):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 3 to 5 phases of THE SAME boss — each phase shows the boss transforming / awakening / breaking limits. The phases must read as the same entity evolving, not different creatures.",
    "",
    "Typical phase progression: Phase 1 (initial / wounded / hidden) → Phase 2 (revealed true form) → Phase 3 (enraged / desperate) → optional Phase 4-5 (final / transcendent / divine).",
    "",
    "CRITICAL CONTINUITY: in the brief field document the boss's CORE IDENTITY — silhouette anchor (what shape stays through every phase), signature feature (eye color, marking, pose), and design motifs. Every phase imagePrompt must restate this identity verbatim, then describe how THIS phase amplifies / breaks the form.",
    "",
    "For each phase produce:",
    '- "role": "phase-1" | "phase-2" | "phase-3" | "phase-4" | "phase-final"',
    '- "title": evocative phase name (e.g. "Phase 2 — Crown of Thorns")',
    '- "description": 1-2 sentences (user\'s language) about what triggers this phase and how it feels in-game',
    '- "imagePrompt": detailed English. Restate core identity. Describe phase-specific changes (more limbs / glowing cracks / energy aura / size shift / element). Three-quarter or hero pose, backlight, dramatic. Same art style across all phases.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildWebtoonPrompt(spec: string, outputPath: string): string {
  return [
    "You are a webtoon comic editor planning a vertical-scroll comic optimized for mobile reading.",
    "",
    "User's scene / story:",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 12 panels suited to VERTICAL SCROLLING (not Western comic grids). Each panel is its own image stacked vertically in-app. Use webtoon conventions: tall panels for emotional beats, wide-but-short panels for action snaps, occasional full-bleed close-ups for impact moments.",
    "",
    "CRITICAL CONSISTENCY: name the protagonist and supporting characters once with full visual description. EVERY panel imagePrompt must restate the description.",
    "",
    "For each panel produce:",
    '- "role": "panel-tall" | "panel-wide" | "panel-square" | "panel-impact"',
    '- "title": short label',
    '- "description": dialogue/captions (user\'s language) and what happens in this panel',
    '- "imagePrompt": detailed English. State aspect ratio EXPLICITLY (panel-tall = 3:4 or 9:16 vertical, panel-wide = 16:9 or 21:9 horizontal, panel-square = 1:1, panel-impact = full-bleed dramatic). State framing/composition. Restate character description. Use a SINGLE webtoon art style explicitly stated in every prompt (e.g. "modern Korean webtoon, color-rendered with soft shading, clean line art, Instagram-friendly palette").',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildMusicVideoPrompt(spec: string, outputPath: string): string {
  return [
    "You are a music video director planning a frame-by-frame storyboard.",
    "",
    "User's brief (song lyrics or description, mood, genre, approximate duration):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 14 storyboard frames matched to the song's structure. Identify the song sections (intro / verse / chorus / bridge / outro) and assign frames so the visual pacing matches musical pacing — chorus moments get hero shots, verses get atmospheric build-up, bridges often get introspective slower frames.",
    "",
    "For each frame produce:",
    '- "role": "intro" | "verse" | "chorus" | "bridge" | "outro" | "transition"',
    '- "title": frame label including timestamp guess (e.g. "0:42 — Chorus 1 hook")',
    '- "description": which lyric line this frame illustrates + suggested camera move (push-in, dolly-out, handheld, locked, whip-pan)',
    '- "imagePrompt": detailed English. State shot type (wide / medium / close-up / extreme close-up / OTS), camera angle, lighting setup, color grading, mood. If a recurring subject (artist, character) appears across frames, restate description. Use a SINGLE consistent visual treatment across the whole video stated explicitly in every prompt (e.g. "warm 35mm film grain, magic-hour color grade, slight halation on highlights").',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildRestaurantIdentityPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a brand designer creating a complete visual identity package for a restaurant.",
    "",
    "User's restaurant brief (concept, cuisine, location, target diner, vibe):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 10 visual assets covering: primary logo, signage / facade mockup, menu cover, table tent / specials card, uniform / apron mockup, interior mood photograph, social profile avatar, optional flyer or business card.",
    "",
    "CRITICAL: lock the identity SYSTEM in the brief field — palette (max 4 hex codes), typography vibe (handwritten / serif / sans / bold display), logo concept (wordmark / pictorial / monogram / crest), recurring motif. EVERY asset's imagePrompt restates the system verbatim so the entire restaurant reads as one cohesive brand.",
    "",
    "For each asset produce:",
    '- "role": "logo-primary" | "signage" | "menu-cover" | "specials-card" | "uniform" | "interior" | "avatar" | "flyer" | "business-card"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language) — what the asset is and how it\'s used',
    '- "imagePrompt": detailed English. Restate identity system. Specify aspect ratio appropriate to asset. For logo / signage / menu cover: render the actual restaurant name as readable typography in the chosen vibe. For uniform / interior: photographic mockup with naturalistic lighting.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildCrowdfundingPrompt(spec: string, outputPath: string): string {
  return [
    "You are a campaign designer planning visual assets for a crowdfunding campaign (Kickstarter / Indiegogo / GoFundMe).",
    "",
    "User's campaign brief (project, what's being funded, audience, tone, reward tiers):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 10 assets covering: hero campaign image (the splash), 1-2 'what is this project' explainer illustrations, 3-5 reward tier illustrations (one per pledge tier mentioned in spec), 1-2 stretch goal celebration arts, optional update banner template.",
    "",
    "CRITICAL: backers decide in seconds based on the hero image. Lock the visual concept ONCE — what the project IS visually + palette + typographic vibe + key promise. Restate in every asset's imagePrompt. Reward tier illustrations should escalate visually with tier value (more elements / richer composition / hero treatment for top tiers).",
    "",
    "For each asset produce:",
    '- "role": "hero" | "explainer" | "reward-tier" | "stretch-goal" | "update-banner"',
    '- "title": short label (for tier rewards include the tier name from spec)',
    '- "description": 1-2 sentences (user\'s language) explaining how this asset is used in the campaign page',
    '- "imagePrompt": detailed English. Restate visual concept. Specify aspect ratio (hero usually 16:9 or 1.91:1, tier rewards 1:1 or 4:3). For hero: render headline tagline as readable type if user provided one; otherwise leave clear space for it.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildMultiPlatformCoverPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a game marketing artist preparing storefront art across multiple platforms.",
    "",
    "User's brief (game title, key visual concept, genre, mood):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 8 storefront art assets for major platforms — same key visual recomposed to fit each surface's exact aspect ratio:",
    "- Steam capsule header (460×215, ~2.14:1)",
    "- Steam library hero (1920×620, ~3:1)",
    "- Steam library logo (660×220, ~3:1, transparent — logo-only)",
    "- Switch eShop banner (1280×720, 16:9)",
    "- Mobile app icon (1024×1024, 1:1, no text)",
    "- Epic Games launcher artwork (2560×1440, 16:9)",
    "- Optional: PlayStation tile (1:1) or web banner (super-wide)",
    "",
    "CRITICAL: lock the key visual in the brief — main subject, palette, mood, type treatment of the title. Restate verbatim in every asset. Only the COMPOSITION changes — recompose for each aspect ratio so the title and main subject are clearly readable on every surface (especially the small ones like mobile icon).",
    "",
    "For each asset produce:",
    '- "role": "steam-capsule" | "steam-hero" | "steam-logo" | "switch-banner" | "mobile-icon" | "epic-art" | "ps-tile" | "web-banner"',
    '- "title": label including platform + aspect',
    '- "description": 1-2 sentences (user\'s language) about how the composition was adjusted for this surface',
    '- "imagePrompt": detailed English. State EXACT aspect ratio. Restate the key visual. Render the game title as readable type — except the steam-logo asset which is logo/wordmark only on transparent.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildAudiobookPrompt(spec: string, outputPath: string): string {
  return [
    "You are a book designer creating cover art and chapter divider illustrations for an audiobook.",
    "",
    "User's brief (book title + author + genre + chapter list + tone):",
    '"""',
    spec,
    '"""',
    "",
    "Plan: 1 main cover + 1 chapter divider per chapter listed (typically 8-15 dividers) + optional back cover. Each divider is the artwork that plays in audiobook apps when a new chapter starts.",
    "",
    "CRITICAL: lock the visual concept in the brief — palette, illustration style, recurring motif drawn from the book's themes. Restate in every imagePrompt so the suite reads as one book.",
    "",
    "For each asset produce:",
    '- "role": "main-cover" | "back-cover" | "chapter-divider"',
    '- "title": for chapter dividers, include the chapter title from spec',
    '- "description": 1-2 sentences (user\'s language) — what this art evokes from the chapter',
    '- "imagePrompt": detailed English. Restate visual concept. For main-cover: render the actual book title + author as readable typography. For chapter-divider: include the chapter number/title as restrained typography (or leave clear space for it). Square aspect for streaming compatibility.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildNewsletterPackPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are an email designer creating a coordinated 12-issue newsletter header pack.",
    "",
    "User's brief (brand, content theme, audience, vibe):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 8 to 12 email header images. Each header is for one weekly/monthly issue and must visually distinguish from the others while sharing the brand's visual identity.",
    "",
    "CRITICAL: lock the visual system in the brief — palette (max 4 hex codes), illustration style, recurring motif (the brand's visual anchor that appears in every header), and aspect ratio (typically 16:5 wide for email, sometimes 3:1).",
    "",
    "For each header produce:",
    '- "role": "newsletter-header"',
    '- "title": "Issue 1 — <theme>"',
    '- "description": 1-2 sentences (user\'s language) about the issue\'s topic and how the visual signals it',
    '- "imagePrompt": detailed English. Restate the visual system. State exact aspect ratio. Theme of THIS issue\'s illustration must clearly differ from others. The brand mark / motif appears consistently in every header. Leave clear empty space (typically left or right third) for the issue title text overlay.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildSaasLandingPrompt(spec: string, outputPath: string): string {
  return [
    "You are a product designer creating illustrations and mockups for a SaaS marketing landing page.",
    "",
    "User's brief (product, features, target user, value prop):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 10 landing-page assets covering: hero illustration (main page top), 3-5 feature illustrations (one per major feature, square or 4:3), 1-2 product UI screenshot mockups (showing the actual app interface in stylized form), 1 social proof / testimonial layout, optional CTA banner.",
    "",
    "CRITICAL: lock the visual style in the brief — flat geometric / isometric / line illustration / painterly etc. Pick a palette of 4-5 colors. Restate in every imagePrompt. Modern SaaS landing-page aesthetic (think Stripe, Linear, Vercel level of polish).",
    "",
    "For each asset produce:",
    '- "role": "hero" | "feature" | "ui-mockup" | "testimonial" | "cta"',
    '- "title": short label (for features include the feature name)',
    '- "description": 1-2 sentences (user\'s language) about the page section and what the asset communicates',
    '- "imagePrompt": detailed English. Restate visual style + palette. Specify aspect ratio. For ui-mockup: stylized screenshot of an interface in the product\'s color scheme — not a real screenshot, an illustrative mockup with sample data. For hero: leave generous room for headline.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildEventKitPrompt(spec: string, outputPath: string): string {
  return [
    "You are an event designer creating a coordinated visual kit for a conference / launch / meetup.",
    "",
    "User's brief (event name, date, theme, audience, key speakers if any):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 10 visual assets: main banner / hero, booth backdrop, slide template (title slide), name tag / badge mockup, social header for Twitter/LinkedIn, schedule poster, optional flyer and sponsor wall.",
    "",
    "CRITICAL: lock the event identity in the brief — palette (max 4 colors), typography vibe, motif representing the theme. Restate in every imagePrompt. The event name + date should appear consistently across hero / banner / backdrop / poster.",
    "",
    "For each asset produce:",
    '- "role": "hero" | "backdrop" | "slide-template" | "name-tag" | "social-header" | "schedule" | "flyer" | "sponsor-wall"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language) on usage',
    '- "imagePrompt": detailed English. Restate identity system. Specify aspect ratio for the asset. Render event name + date where appropriate as readable typography in the chosen vibe.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildAnatomyPrompt(spec: string, outputPath: string): string {
  return [
    "You are a medical / scientific illustrator creating a labeled anatomy plate set for a textbook or educational materials.",
    "",
    "User's brief (body system or topic + audience level):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 9 anatomy plates covering different views / depths / details of the topic. Examples for circulatory system: full-body overview, heart cross-section, capillary close-up, blood cell diagram, etc.",
    "",
    "CRITICAL: every plate is medical-illustration quality — accurate proportions, clear labeled callouts in English using anatomical Latin terms where appropriate, simple background (off-white or pale cream paper texture), consistent line weight + palette across all plates so they belong to the same set.",
    "",
    "For each plate produce:",
    '- "role": "overview" | "cross-section" | "close-up" | "diagram" | "comparison"',
    '- "title": short label (e.g. "Heart — Anterior View")',
    '- "description": 1-2 sentences (user\'s language) explaining what this plate teaches',
    '- "imagePrompt": detailed English. State view + key structures + every label that should appear on the plate (with its leader-line position if helpful). Specify "medical illustration style, clean line work with watercolor wash, neutral palette, white background with subtle paper grain". Audience level affects detail density — lower grades = simpler, fewer labels; med school = high detail.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildPoetryPrompt(spec: string, outputPath: string): string {
  return [
    "You are an art director illustrating a small poetry collection.",
    "",
    "User's brief (poems or themes):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 10 illustrations — one per poem (or section). Each illustration must capture the MOOD of the poem, NOT illustrate it literally. Poetry illustration is interpretive — favor abstract / symbolic / atmospheric imagery over depicting the words.",
    "",
    "CRITICAL: lock the visual concept ONCE in the brief — palette (max 4 hex codes), illustration medium (watercolor wash / ink + spot color / linocut / muted oil paint etc.), and recurring symbolic vocabulary (e.g. \"birds, water, empty rooms\"). Restate verbatim in every imagePrompt.",
    "",
    "For each piece produce:",
    '- "role": "cover" | "page" | "section-divider"',
    '- "title": poem title or section name',
    '- "description": 1-2 sentences (user\'s language) — the emotional core of the poem and what the illustration evokes (NOT a literal description of the poem)',
    '- "imagePrompt": detailed English. Restate visual concept. Suggest mood, light, suggested symbolic elements — but stay deliberately abstract / interpretive. Square or 4:5 portrait aspect typical for book pages. NO text on the image.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildHistoryTimelinePrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are an educational illustrator creating a visual history timeline strip.",
    "",
    "User's brief (era / region / list of events):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 12 timeline panels — one per pivotal event. The full set should read as a CHRONOLOGICAL strip when viewed in order; the first event is leftmost / earliest, last is rightmost / latest.",
    "",
    "CRITICAL: lock the illustration style ONCE in the brief — palette tied to the era (sepia for ancient / muted earth for medieval / saturated for modern), line weight, level of stylization. Restate in every imagePrompt so the strip looks like one continuous history book.",
    "",
    "For each panel produce:",
    '- "role": "event-panel"',
    '- "title": "<year> — <event name>"',
    '- "description": 1-2 sentences (user\'s language) summarizing the event for a student-level audience',
    '- "imagePrompt": detailed English. Restate the illustration style + palette. Show the key figures and setting of the event. Aspect: 4:3 or 3:2 horizontal works well for timeline strips. Render the year prominently as a date label in the panel corner.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildLabProcedurePrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are an instructional illustrator creating step-by-step diagrams for a science / lab procedure.",
    "",
    "User's brief (the experiment or procedure):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 5 to 10 step diagrams — one per procedure step. Each diagram is a clear top-down or three-quarter view of the lab bench / apparatus at that step, with labeled callouts pointing to the specific equipment / reagent / action involved.",
    "",
    "CRITICAL: educational illustration style across all panels — clean line work, labeled diagrams (NOT photorealistic), neutral 3-color palette plus black for labels and arrows, white background. Restate in every imagePrompt.",
    "",
    "For each step produce:",
    '- "role": "step"',
    '- "title": "Step <N> — <action verb>"',
    '- "description": 1-2 sentences (user\'s language) explaining what the student does in this step and what to observe',
    '- "imagePrompt": detailed English. State the step\'s lab setup precisely (equipment, reagents, glassware, where the student\'s hand is acting). State that specific labels / arrows should be drawn pointing to each named element with English labels. Restate the educational illustration style.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildOutfitLookbookPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a stylist creating a 30-day capsule wardrobe lookbook.",
    "",
    "User's wardrobe brief (pieces in the closet + person + season + style direction):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 12 to 20 outfit combinations using ONLY the pieces listed. Mix-and-match across days. Each outfit illustration shows the full outfit on a stylized figure (or flat-lay, if user prefers).",
    "",
    "CRITICAL: lock the figure / mannequin / flat-lay convention in the brief — same person / pose / lighting across every image so the focus stays on the OUTFIT changing. Pieces in every outfit must come from the user's listed wardrobe — do NOT introduce new pieces. Restate the wardrobe inventory in every imagePrompt.",
    "",
    "For each outfit produce:",
    '- "role": "outfit"',
    '- "title": "Day <N> — <one-line vibe>"',
    '- "description": 1-2 sentences (user\'s language) listing exactly which pieces are worn and the occasion they\'d suit',
    '- "imagePrompt": detailed English. Restate the figure / pose / lighting convention. List the EXACT pieces from the wardrobe being worn this outfit. Square or 4:5 aspect.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildTravelItineraryPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a travel content designer creating a daily mood-board pack for a planned trip.",
    "",
    "User's itinerary brief (destination + days + planned activities + vibe):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 1 mood-board cluster per day of the trip — 3-5 evocative aesthetic images per day, total typically 12-25 images. Each image is a editorial-photography-style scene from that day's planned activities + locations.",
    "",
    "CRITICAL: lock the photographic treatment in the brief — film stock vibe (35mm Portra / digital sharp / hazy point-and-shoot), color grading, time-of-day bias. Same treatment across all days for visual cohesion. Restate in every imagePrompt.",
    "",
    "For each image produce:",
    '- "role": "day-<N>" (use the actual day number)',
    '- "title": "Day <N> — <moment description>"',
    '- "description": 1-2 sentences (user\'s language) — the moment captured and what time of day',
    '- "imagePrompt": detailed English. Restate photographic treatment. Specific scene from that day\'s plan. Naturalistic lighting matching time-of-day. Mostly horizontal landscape framing, occasional portrait for vertical scenes. NO text on image.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildSportsTeamPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a sports brand designer creating a complete identity package for a team.",
    "",
    "User's team brief (team name, sport, city, vibe):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 9 visual assets covering: primary logo (team crest), secondary mark (simplified for small uses), mascot illustration, home jersey mockup, away jersey mockup, helmet / hat design (sport-appropriate), banner / pennant, social header, optional sticker pack.",
    "",
    "CRITICAL: lock the team identity in the brief — palette (typically 2-3 colors), typography vibe (collegiate serif / bold modern sans / vintage script), motif / mascot animal or icon. Sports identity reads as bold, direct, and recognizable at distance — not subtle. Restate in every imagePrompt.",
    "",
    "For each asset produce:",
    '- "role": "logo-primary" | "logo-secondary" | "mascot" | "jersey-home" | "jersey-away" | "helmet" | "banner" | "social-header" | "sticker"',
    '- "title": short label',
    '- "description": 1-2 sentences (user\'s language) on usage',
    '- "imagePrompt": detailed English. Restate identity system. For logos: render the actual team name as readable typography. For jerseys / helmets: photographic mockup, isolated on neutral background.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildGreetingCardsPrompt(
  spec: string,
  outputPath: string,
): string {
  return [
    "You are a stationery designer creating a coordinated greeting-card library.",
    "",
    "User's brief (occasions to cover + brand / style direction):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 6 to 12 greeting card designs — one per occasion the user listed (birthday, anniversary, sympathy, congratulations, holiday, thank-you, etc.). Each card is the FRONT FACE only.",
    "",
    "CRITICAL: lock the visual identity in the brief — palette, illustration style, typography vibe — so the line reads as one product family even though each card has different content. Restate in every imagePrompt.",
    "",
    "For each card produce:",
    '- "role": "card-<occasion>"',
    '- "title": "<Occasion> — <one-line vibe>"',
    '- "description": 1-2 sentences (user\'s language) about who buys this card and what feeling it evokes',
    '- "imagePrompt": detailed English. Restate identity system. State the occasion-appropriate motif. Specify aspect ratio (5:7 portrait standard). Render the card\'s short greeting text (e.g. "Happy Birthday", "Thank You") as readable typography in the chosen vibe — typography should feel handmade not generic.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildGigPosterPrompt(spec: string, outputPath: string): string {
  return [
    "You are a music gig poster designer creating multiple aesthetic interpretations of the same show.",
    "",
    "User's brief (band(s) + venue + date + genre + mood):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 4 to 8 poster designs — same gig info, DIFFERENT poster aesthetics. Pick from these (or substitute equivalents): psychedelic 60s, hardcore punk DIY photocopy, heavy metal black-and-gold, minimal Swiss/Helvetica, vaporwave neon, woodblock print, riot grrrl zine collage, indie-folk botanical.",
    "",
    "CRITICAL: every poster prominently displays the EXACT band name(s), venue, and date stated by the user. Render that information as readable typography appropriate to the chosen poster aesthetic. Otherwise let the aesthetic dictate everything — palette, imagery, layout — these are alternative looks for the same show.",
    "",
    "For each poster produce:",
    '- "role": "poster"',
    '- "title": "<aesthetic name> Poster"',
    '- "description": 1-2 sentences (user\'s language) — why this aesthetic fits the band/show and how the typography reads',
    '- "imagePrompt": detailed English. State the aesthetic explicitly + restate band/venue/date so the user-visible information appears on the poster. 2:3 portrait aspect typical for gig posters.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildEvolutionPrompt(spec: string, outputPath: string): string {
  return [
    "You are a concept artist showing how a single subject changes over time.",
    "",
    "User's brief (subject + timeline checkpoints + driving forces):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 3 to 7 evolution snapshots showing the SAME subject at different points along the user's timeline. The subject must remain RECOGNIZABLY the same identity / brand / character / building / object — only its surface evolves to reflect time + circumstance.",
    "",
    "CRITICAL CONTINUITY: in the brief field document the subject's CORE IDENTITY ANCHOR — silhouette / signature feature / proportions that stay constant. Every snapshot's imagePrompt must restate the anchor + describe what changed for THIS time period (wear / patina / additions / damage / growth / cultural updates).",
    "",
    "For each snapshot produce:",
    '- "role": "checkpoint"',
    '- "title": "<time / year / era> — <one-line summary of state>"',
    '- "description": 1-2 sentences (user\'s language) — what happened between the previous checkpoint and this one to drive the change',
    '- "imagePrompt": detailed English. Restate the anchor so identity stays consistent. Describe the surface state for THIS time. Use a SINGLE consistent rendering style across all snapshots so they read as a series.',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildChangelogPrompt(spec: string, outputPath: string): string {
  return [
    "You are a product designer creating illustrated changelog cards for a software / app release.",
    "",
    "User's brief (recent updates / features / bug fixes / changes to celebrate):",
    '"""',
    spec,
    '"""',
    "",
    "Plan 4 to 10 changelog cards — one per noteworthy change. Each card has a small illustration on the left and clear typography on the right (or top/bottom — pick a layout and stick with it). The kind of card a user sees in an in-app \"What's new\" sheet.",
    "",
    "CRITICAL: lock the visual style in the brief — palette tied to the product's brand, illustration style (flat geometric / spot-color illustration / pixel-art etc.), and a CONSISTENT card layout. Restate in every imagePrompt.",
    "",
    "For each card produce:",
    '- "role": "feature" | "improvement" | "bug-fix" | "deprecation"',
    '- "title": short feature name',
    '- "description": 1-2 sentences (user\'s language) — what changed and why a user should care',
    '- "imagePrompt": detailed English. Restate visual style + card layout. Specify aspect (typically 16:9 or 4:3). Render the feature title as readable typography in the card. The illustration must communicate the feature visually (e.g. for a new "dark mode" feature show a small toggle going from sun to moon).',
    "",
    "Output STRICT JSON: { title, brief, assets[] }",
    "",
    `Write ONLY JSON to: ${outputPath}`,
    "Then print only the absolute path. No follow-up questions.",
  ].join("\n");
}

function buildPromptForMode(
  mode: GameConceptMode,
  spec: string,
  outputPath: string,
): string {
  switch (mode) {
    case "pitch-deck":
      return buildPitchDeckPrompt(spec, outputPath);
    case "dungeon-map":
      return buildDungeonMapPrompt(spec, outputPath);
    case "children-book":
      return buildChildrenBookPrompt(spec, outputPath);
    case "comic-strip":
      return buildComicStripPrompt(spec, outputPath);
    case "brand-kit":
      return buildBrandKitPrompt(spec, outputPath);
    case "album-cover":
      return buildAlbumCoverPrompt(spec, outputPath);
    case "coloring-book":
      return buildColoringBookPrompt(spec, outputPath);
    case "slide-deck":
      return buildSlideDeckPrompt(spec, outputPath);
    case "wedding":
      return buildWeddingPrompt(spec, outputPath);
    case "world-atlas":
      return buildWorldAtlasPrompt(spec, outputPath);
    case "dnd-session":
      return buildDndSessionPrompt(spec, outputPath);
    case "ad-campaign":
      return buildAdCampaignPrompt(spec, outputPath);
    case "avatar-styles":
      return buildAvatarStylesPrompt(spec, outputPath);
    case "tattoo":
      return buildTattooPrompt(spec, outputPath);
    case "visual-novel":
      return buildVisualNovelPrompt(spec, outputPath);
    case "boss-phases":
      return buildBossPhasesPrompt(spec, outputPath);
    case "webtoon":
      return buildWebtoonPrompt(spec, outputPath);
    case "music-video":
      return buildMusicVideoPrompt(spec, outputPath);
    case "restaurant-identity":
      return buildRestaurantIdentityPrompt(spec, outputPath);
    case "crowdfunding":
      return buildCrowdfundingPrompt(spec, outputPath);
    case "multi-platform-cover":
      return buildMultiPlatformCoverPrompt(spec, outputPath);
    case "audiobook":
      return buildAudiobookPrompt(spec, outputPath);
    case "newsletter-pack":
      return buildNewsletterPackPrompt(spec, outputPath);
    case "saas-landing":
      return buildSaasLandingPrompt(spec, outputPath);
    case "event-kit":
      return buildEventKitPrompt(spec, outputPath);
    case "anatomy":
      return buildAnatomyPrompt(spec, outputPath);
    case "poetry":
      return buildPoetryPrompt(spec, outputPath);
    case "history-timeline":
      return buildHistoryTimelinePrompt(spec, outputPath);
    case "lab-procedure":
      return buildLabProcedurePrompt(spec, outputPath);
    case "outfit-lookbook":
      return buildOutfitLookbookPrompt(spec, outputPath);
    case "travel-itinerary":
      return buildTravelItineraryPrompt(spec, outputPath);
    case "sports-team":
      return buildSportsTeamPrompt(spec, outputPath);
    case "greeting-cards":
      return buildGreetingCardsPrompt(spec, outputPath);
    case "gig-poster":
      return buildGigPosterPrompt(spec, outputPath);
    case "evolution":
      return buildEvolutionPrompt(spec, outputPath);
    case "changelog":
      return buildChangelogPrompt(spec, outputPath);
  }
}

export async function generateGameConceptPlanWithCodex(
  options: PlanOptions,
): Promise<PlanResult> {
  const { mode, spec, outputPath, workdir, timeoutMs = DEFAULT_TIMEOUT_MS } =
    options;

  const codexPrompt = buildPromptForMode(mode, spec, outputPath);

  const runResult = await runCodex({
    prompt: codexPrompt,
    workdir,
    timeoutMs,
  });
  if (!runResult.ok) {
    return { ok: false, error: runResult.error, log: runResult.log };
  }

  let raw: string;
  try {
    raw = await readFile(outputPath, "utf8");
  } catch (err) {
    return {
      ok: false,
      error: `codex finished but plan file was not found at ${outputPath}: ${
        err instanceof Error ? err.message : String(err)
      }`,
      log: runResult.log,
    };
  }

  const parsed = parsePlan(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      error: `Failed to parse plan JSON: ${parsed.error}`,
      log: runResult.log,
    };
  }

  return { ok: true, plan: parsed.plan, log: runResult.log };
}

type RunResult =
  | { ok: true; log: string }
  | { ok: false; error: string; log: string };

function runCodex(options: {
  prompt: string;
  workdir: string;
  timeoutMs: number;
}): Promise<RunResult> {
  const { prompt, workdir, timeoutMs } = options;

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    let killedByTimeout = false;

    const child = spawn(
      "codex",
      [
        "exec",
        "--skip-git-repo-check",
        "--dangerously-bypass-approvals-and-sandbox",
        "--cd",
        workdir,
        prompt,
      ],
      {
        cwd: workdir,
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    const settle = (result: RunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        child.kill("SIGKILL");
      } catch {
        // ignore
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      killedByTimeout = true;
      settle({
        ok: false,
        error: `codex timed out after ${timeoutMs}ms`,
        log: combineLog(stdout, stderr),
      });
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("error", (err) => {
      settle({
        ok: false,
        error: `Failed to spawn codex: ${err.message}`,
        log: combineLog(stdout, stderr),
      });
    });

    child.on("close", (code) => {
      if (settled) return;
      const log = combineLog(stdout, stderr);
      if (killedByTimeout) {
        settle({
          ok: false,
          error: `codex timed out after ${timeoutMs}ms`,
          log,
        });
        return;
      }
      if (code !== 0) {
        settle({ ok: false, error: `codex exited with code ${code}`, log });
        return;
      }
      settle({ ok: true, log });
    });
  });
}

function combineLog(stdout: string, stderr: string): string {
  return `--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}`;
}

type ParseResult =
  | { ok: true; plan: GameConceptPlan }
  | { ok: false; error: string };

function parsePlan(raw: string): ParseResult {
  const trimmed = stripCodeFences(raw.trim());
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      ok: false,
      error: `not valid JSON: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: "top-level value is not an object" };
  }
  const title = parsed["title"];
  const brief = parsed["brief"];
  const assetsRaw = parsed["assets"];
  if (typeof title !== "string" || title.trim() === "") {
    return { ok: false, error: "missing string field `title`" };
  }
  if (typeof brief !== "string" || brief.trim() === "") {
    return { ok: false, error: "missing string field `brief`" };
  }
  if (!Array.isArray(assetsRaw) || assetsRaw.length === 0) {
    return { ok: false, error: "`assets` must be a non-empty array" };
  }

  const assets: GameAsset[] = [];
  for (let i = 0; i < assetsRaw.length; i++) {
    const a = assetsRaw[i];
    if (!isObject(a)) {
      return { ok: false, error: `asset ${i} is not an object` };
    }
    const index = typeof a["index"] === "number" ? a["index"] : i + 1;
    const role = a["role"];
    const aTitle = a["title"];
    const description = a["description"];
    const imagePrompt = a["imagePrompt"];
    if (typeof role !== "string" || role.trim() === "") {
      return { ok: false, error: `asset ${i} missing string \`role\`` };
    }
    if (typeof aTitle !== "string" || aTitle.trim() === "") {
      return { ok: false, error: `asset ${i} missing string \`title\`` };
    }
    if (typeof description !== "string" || description.trim() === "") {
      return { ok: false, error: `asset ${i} missing string \`description\`` };
    }
    if (typeof imagePrompt !== "string" || imagePrompt.trim() === "") {
      return { ok: false, error: `asset ${i} missing string \`imagePrompt\`` };
    }
    assets.push({
      index,
      role: role.trim(),
      title: aTitle.trim(),
      description: description.trim(),
      imagePrompt: imagePrompt.trim(),
    });
  }

  return {
    ok: true,
    plan: {
      title: title.trim(),
      brief: brief.trim(),
      assets,
    },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function stripCodeFences(text: string): string {
  if (text.startsWith("```")) {
    const firstNewline = text.indexOf("\n");
    if (firstNewline !== -1) {
      const withoutOpen = text.slice(firstNewline + 1);
      const closingFence = withoutOpen.lastIndexOf("```");
      if (closingFence !== -1) {
        return withoutOpen.slice(0, closingFence).trim();
      }
    }
  }
  return text;
}
