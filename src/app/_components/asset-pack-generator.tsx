"use client";

import { useId, useState } from "react";
import type {
  AssetPackMode,
  AssetPackStyle,
} from "@/lib/asset-pack-prompt";

type Background = "transparent" | "solid";

type EntryStatus = "pending" | "loading" | "done" | "error";

type Entry = {
  id: string;
  name: string;
  description: string;
  role: string;
  personality: string;
  cardType: string;
  cost: string;
  flavor: string;
  meaning: string;
  suit: string;
  concept: string;
  mood: string;
  translation: string;
  example: string;
  partOfSpeech: string;
  pilot: string;
  combatRole: string;
  signature: string;
  cuisine: string;
  ingredients: string;
  presentation: string;
  rarity: string;
  itemType: string;
  kind: string;
  motif: string;
  faceDetail: string;
  muscleGroup: string;
  keyForm: string;
  equipment: string;
  scientificName: string;
  habitat: string;
  features: string;
  status: EntryStatus;
  imageUrl?: string;
  errorMessage?: string;
  errorLog?: string;
};

const RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
] as const;

const DICE_KINDS = [
  "d4",
  "d6",
  "d8",
  "d10",
  "d12",
  "d20",
  "token-round",
  "counter-square",
] as const;

const FIELD_GUIDE_KINDS = ["plant", "animal", "insect", "creature"] as const;

const MODES: { value: AssetPackMode; label: string; hint: string }[] = [
  { value: "items", label: "Items / Icons", hint: "ของ, ไอเทม, อาวุธ" },
  { value: "characters", label: "Characters", hint: "portrait ตัวละคร" },
  { value: "cards", label: "Cards", hint: "การ์ด TCG เต็มใบ" },
  { value: "tarot", label: "Tarot", hint: "การ์ดทาโรต์ + frame" },
  { value: "stickers", label: "Stickers", hint: "die-cut sticker pack" },
  { value: "flashcards", label: "Flashcards", hint: "คำศัพท์ + ภาพ context" },
  { value: "mood-board", label: "Mood Board", hint: "เซ็ตภาพ Pinterest aesthetic" },
  { value: "mecha", label: "Mecha", hint: "หุ่นยนต์รบ + นักบิน" },
  { value: "menu", label: "Menu Dishes", hint: "อาหารร้าน food photography" },
  { value: "loot", label: "Loot Drops", hint: "RPG item ตาม rarity tier" },
  { value: "dice", label: "Dice / Tokens", hint: "ลูกเต๋า + เหรียญ tabletop" },
  { value: "workout", label: "Workout Forms", hint: "ท่าออกกำลัง 2 มุม + cues" },
  { value: "field-guide", label: "Field Guide", hint: "plate วิทยาศาสตร์ พืช/สัตว์/แมลง/สัตว์ในจินตนาการ" },
];

const STYLES: { value: AssetPackStyle; label: string; hint: string }[] = [
  { value: "pixel-art", label: "Pixel Art", hint: "8/16-bit retro" },
  { value: "anime", label: "Anime", hint: "เซลล์ชาดิง" },
  { value: "painterly", label: "Painterly", hint: "ดิจิทัลเพ้นท์" },
  { value: "flat-vector", label: "Flat Vector", hint: "geometric, สีแบน" },
  { value: "realistic-3d", label: "3D Render", hint: "stylized 3D" },
  { value: "ink-bw", label: "Ink B&W", hint: "หมึกขาว-ดำ" },
];

const FRAME_SIZES = [256, 512, 1024];

const MIN_ENTRIES = 1;
const MAX_ENTRIES = 12;

function makeEmptyEntry(): Entry {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    role: "",
    personality: "",
    cardType: "",
    cost: "",
    flavor: "",
    meaning: "",
    suit: "",
    concept: "",
    mood: "",
    translation: "",
    example: "",
    partOfSpeech: "",
    pilot: "",
    combatRole: "",
    signature: "",
    cuisine: "",
    ingredients: "",
    presentation: "",
    rarity: "rare",
    itemType: "",
    kind: "d6",
    motif: "",
    faceDetail: "",
    muscleGroup: "",
    keyForm: "",
    equipment: "",
    scientificName: "",
    habitat: "",
    features: "",
    status: "pending",
  };
}

function defaultEntries(mode: AssetPackMode): Entry[] {
  const samples: Record<AssetPackMode, Partial<Entry>[]> = {
    items: [
      { name: "Healing Potion", description: "small red flask, glowing soft pink" },
      { name: "Mythril Sword", description: "long blade, silver-blue, runic engraving" },
      { name: "Treasure Chest", description: "wooden chest with iron bands, locked" },
    ],
    characters: [
      {
        name: "Lyra",
        role: "Forest Ranger",
        personality: "calm, observant, green hood, longbow over shoulder",
      },
      {
        name: "Borin",
        role: "Dwarf Smith",
        personality: "stocky, braided red beard, leather apron, hammer in hand",
      },
      {
        name: "Mira",
        role: "Court Mage",
        personality: "young, silver hair, navy robes with star embroidery, smug",
      },
    ],
    cards: [
      {
        name: "Ember Drake",
        cardType: "Creature — Dragon",
        cost: "4 mana · 5/4",
        flavor: "Hatched in volcanic vents, hungry for the sky.",
      },
      {
        name: "Healing Aura",
        cardType: "Spell — Holy",
        cost: "2 mana",
        flavor: "Light pours into wounds and they remember being whole.",
      },
      {
        name: "Iron Sentinel",
        cardType: "Creature — Construct",
        cost: "3 mana · 2/6",
        flavor: "Standing duty, eternal as the keep itself.",
      },
    ],
    tarot: [
      {
        name: "The Fool",
        meaning: "new beginnings, leap of faith, innocence; a young figure stepping off a cliff with a small dog and a white rose",
        suit: "Major Arcana",
      },
      {
        name: "The Magician",
        meaning: "manifestation, willpower, mastery of elements; a figure at a table with cup, sword, coin, and wand",
        suit: "Major Arcana",
      },
      {
        name: "The High Priestess",
        meaning: "intuition, mystery, hidden knowledge; a veiled figure between two pillars with a crescent moon",
        suit: "Major Arcana",
      },
    ],
    stickers: [
      {
        name: "Coffee Cat",
        concept: "round chubby orange cat hugging a steaming coffee cup, eyes closed in bliss",
        mood: "cozy, sleepy",
      },
      {
        name: "Rainy Frog",
        concept: "small green frog under a tiny mushroom umbrella in light rain",
        mood: "calm, melancholic",
      },
      {
        name: "Excited Bunny",
        concept: "white bunny jumping with both arms up, sparkles around",
        mood: "joyful, energetic",
      },
    ],
    flashcards: [
      {
        name: "ephemeral",
        translation: "ชั่วครู่ ไม่จีรัง — ภาพ: ดอกซากุระร่วงปลิวในสายลม",
        partOfSpeech: "adjective",
        example: "Cherry blossoms are ephemeral, lasting only a week.",
      },
      {
        name: "serendipity",
        translation: "การค้นพบโดยบังเอิญที่ดี — ภาพ: คนเดินเก็บกุญแจเก่าใต้ม้านั่ง",
        partOfSpeech: "noun",
        example: "Finding this café was pure serendipity.",
      },
      {
        name: "petrichor",
        translation: "กลิ่นดินหลังฝนตก — ภาพ: ทางเดินอิฐเปียก หยดน้ำกระเด็น",
        partOfSpeech: "noun",
        example: "I love the petrichor after a summer storm.",
      },
    ],
    "mood-board": [
      {
        name: "Morning Light",
        concept: "linen curtains glowing in soft golden hour, dust particles in beam, half-open journal on bedside",
        mood: "slow, intimate, hopeful",
      },
      {
        name: "Reading Nook",
        concept: "worn leather chair, stacked books, single warm reading lamp, rain on window outside",
        mood: "cozy, scholarly",
      },
      {
        name: "Rooftop Coffee",
        concept: "small ceramic mug on a chipped tile rooftop, distant city skyline at dusk",
        mood: "contemplative, urban",
      },
    ],
    mecha: [
      {
        name: "GR-01 Vanguard",
        pilot: "Captain Hana Reyes",
        combatRole: "Frontline assault",
        signature: "twin shoulder-mounted railguns, kite shield",
      },
      {
        name: "GR-04 Wasp",
        pilot: "Lieutenant Kestrel",
        combatRole: "High-mobility scout",
        signature: "wing-thrusters, monomolecular blade",
      },
      {
        name: "GR-09 Aegis",
        pilot: "Sergeant Tomas Vey",
        combatRole: "Heavy support / siege",
        signature: "back-mounted artillery cannon, reactive armor plating",
      },
    ],
    menu: [
      {
        name: "Tom Yum Goong",
        cuisine: "Thai",
        ingredients: "river prawns, lemongrass, galangal, kaffir lime leaves, bird's eye chili, mushrooms",
        presentation: "served in a black ceramic bowl, prawn heads visible, garnish of cilantro and lime",
      },
      {
        name: "Carbonara",
        cuisine: "Italian",
        ingredients: "spaghetti, guanciale, pecorino, egg yolk, black pepper",
        presentation: "twirled into a nest on a wide white plate, generous black pepper",
      },
      {
        name: "Unagi Don",
        cuisine: "Japanese",
        ingredients: "grilled freshwater eel, sweet soy glaze, rice, sansho pepper",
        presentation: "in a lacquered black bowl, eel arranged in three diagonal pieces, a small pickle dish on the side",
      },
    ],
    loot: [
      {
        name: "Rusted Shortsword",
        rarity: "common",
        itemType: "one-handed sword",
        description: "a chipped iron blade, leather wrap fraying at the grip, no enchantment",
      },
      {
        name: "Whisperwind Bow",
        rarity: "rare",
        itemType: "longbow",
        description: "polished yew with silver inlay along the limbs, carved leaf motif at grip",
      },
      {
        name: "Dawnbreaker",
        rarity: "legendary",
        itemType: "two-handed greatsword",
        description: "blade of rippling celestial steel, golden cross-guard shaped like sunrays, faint runes glowing along the fuller",
      },
    ],
    dice: [
      {
        name: "Druid d20",
        kind: "d20",
        motif: "oak leaves, acorns, woodland creatures (deer, owl, fox)",
        faceDetail: "the 20-face shows a crowned stag silhouette in gold leaf",
      },
      {
        name: "Necromancer d6",
        kind: "d6",
        motif: "skulls of varying sizes for each face count instead of pips",
        faceDetail: "rendered in black obsidian with faint purple glow in the eye sockets",
      },
      {
        name: "Hero Token",
        kind: "token-round",
        motif: "a stylized sword crossing a shield with a single star above",
        faceDetail: "embossed in bronze with a beveled rim",
      },
    ],
    workout: [
      {
        name: "Goblet Squat",
        muscleGroup: "quads, glutes, core",
        keyForm: "knees track over toes, chest up, dumbbell held vertically against chest, descend until thighs parallel",
        equipment: "single dumbbell or kettlebell",
      },
      {
        name: "Romanian Deadlift",
        muscleGroup: "hamstrings, glutes, lower back",
        keyForm: "hinge at hips with neutral spine, soft knee bend, bar slides close to thighs, no rounding lumbar",
        equipment: "barbell or pair of dumbbells",
      },
      {
        name: "Pull-up",
        muscleGroup: "lats, biceps, mid-back",
        keyForm: "full hang, drive elbows down and back, chest toward bar, no kipping",
        equipment: "pull-up bar",
      },
    ],
    "field-guide": [
      {
        name: "Eastern Skipper Butterfly",
        kind: "insect",
        scientificName: "Hesperia comma",
        habitat: "open grasslands, sunny meadow edges, summer to early autumn",
        features: "rust-orange wings with golden spots, stout body, hooked antennae, short fast flight",
      },
      {
        name: "Mountain Sage",
        kind: "plant",
        scientificName: "Salvia pachyphylla",
        habitat: "rocky high-elevation slopes, well-drained alkaline soil, full sun",
        features: "silvery-gray oval leaves, purple-blue flower spikes in summer, woody stems with rough bark",
      },
      {
        name: "Hollowfox",
        kind: "creature",
        habitat: "abandoned shrines and temple ruins overrun by night-fog forests",
        features: "fox-shaped silhouette but body partially translucent, six tails of mist, small lantern hanging from a vine in mouth",
      },
    ],
  };
  return samples[mode].map((seed) => ({
    ...makeEmptyEntry(),
    ...seed,
  }));
}

export default function AssetPackGenerator() {
  const sessionPrefix = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [mode, setMode] = useState<AssetPackMode>("items");
  const [theme, setTheme] = useState(
    "high fantasy adventure setting, warm noon lighting",
  );
  const [style, setStyle] = useState<AssetPackStyle>("painterly");
  const [frameSize, setFrameSize] = useState<number>(512);
  const [background, setBackground] = useState<Background>("transparent");
  const [bgColor, setBgColor] = useState("#1a1a1a");
  const [entries, setEntries] = useState<Entry[]>(() => defaultEntries("items"));
  const [isGenerating, setIsGenerating] = useState(false);

  function changeMode(next: AssetPackMode) {
    setMode(next);
    setEntries(defaultEntries(next));
  }

  function updateEntry(id: string, patch: Partial<Entry>) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  function addEntry() {
    if (entries.length >= MAX_ENTRIES) return;
    const fresh = makeEmptyEntry();
    if (mode === "field-guide") fresh.kind = "plant";
    setEntries((prev) => [...prev, fresh]);
  }

  function removeEntry(id: string) {
    if (entries.length <= MIN_ENTRIES) return;
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  function entryIsValid(entry: Entry): boolean {
    if (!entry.name.trim()) return false;
    if (mode === "characters") {
      return entry.role.trim().length > 0 && entry.personality.trim().length > 0;
    }
    if (mode === "cards") {
      return entry.cardType.trim().length > 0;
    }
    if (mode === "tarot") {
      return entry.meaning.trim().length > 0;
    }
    if (mode === "stickers") {
      return entry.concept.trim().length > 0;
    }
    if (mode === "flashcards") {
      return entry.translation.trim().length > 0;
    }
    if (mode === "mood-board") {
      return entry.concept.trim().length > 0;
    }
    if (mode === "mecha") {
      return (
        entry.pilot.trim().length > 0 &&
        entry.combatRole.trim().length > 0 &&
        entry.signature.trim().length > 0
      );
    }
    if (mode === "menu") {
      return (
        entry.cuisine.trim().length > 0 && entry.ingredients.trim().length > 0
      );
    }
    if (mode === "loot") {
      return (
        entry.itemType.trim().length > 0 &&
        entry.description.trim().length > 0 &&
        (RARITIES as readonly string[]).includes(entry.rarity)
      );
    }
    if (mode === "dice") {
      return (
        entry.motif.trim().length > 0 &&
        (DICE_KINDS as readonly string[]).includes(entry.kind)
      );
    }
    if (mode === "workout") {
      return (
        entry.muscleGroup.trim().length > 0 &&
        entry.keyForm.trim().length > 0
      );
    }
    if (mode === "field-guide") {
      return (
        (FIELD_GUIDE_KINDS as readonly string[]).includes(entry.kind) &&
        entry.habitat.trim().length > 0 &&
        entry.features.trim().length > 0
      );
    }
    return true;
  }

  const allValid = entries.every(entryIsValid) && theme.trim().length > 0;

  async function handleGenerate() {
    if (!allValid || isGenerating) return;
    setIsGenerating(true);

    const packId = `${sessionPrefix}_${Date.now()}`;
    const context = {
      mode,
      theme,
      style,
      frameSize,
      background:
        background === "transparent"
          ? { kind: "transparent" as const }
          : { kind: "solid" as const, color: bgColor },
    };

    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        status: "loading" as EntryStatus,
        imageUrl: undefined,
        errorMessage: undefined,
        errorLog: undefined,
      })),
    );

    const snapshots = entries.map((e, i) => ({
      id: e.id,
      itemIndex: String(i + 1).padStart(2, "0"),
      entry: buildEntryPayload(mode, e),
    }));

    await Promise.allSettled(
      snapshots.map(async ({ id, itemIndex, entry }) => {
        try {
          const res = await fetch("/api/asset-pack/item", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ packId, itemIndex, context, entry }),
          });
          const data = await res.json();
          if (!res.ok) {
            updateEntry(id, {
              status: "error",
              errorMessage: data?.error ?? "Generation failed",
              errorLog: data?.log,
            });
            return;
          }
          updateEntry(id, { status: "done", imageUrl: data.imageUrl });
        } catch (err) {
          updateEntry(id, {
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Unknown error",
          });
        }
      }),
    );

    setIsGenerating(false);
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          สร้าง Asset Pack
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          ใส่รายการของที่ต้องการ → Codex สร้างภาพแต่ละชิ้นแบบขนาน
          โดยใช้ theme + style เดียวกันให้ดูเป็นเซ็ตเดียวกัน
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <Field label="โหมด">
          <SegmentedGroup
            value={mode}
            options={MODES}
            disabled={isGenerating}
            onChange={(v) => changeMode(v as AssetPackMode)}
          />
        </Field>

        <Field label="ธีม / โลกของแพ็ค">
          <textarea
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            rows={2}
            maxLength={500}
            disabled={isGenerating}
            placeholder="เช่น: dark gothic horror, candlelight, victorian era"
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Visual style">
            <SegmentedGroup
              value={style}
              options={STYLES}
              disabled={isGenerating}
              onChange={(v) => setStyle(v as AssetPackStyle)}
            />
          </Field>

          <Field label="ขนาดต่อชิ้น">
            <SegmentedGroup
              value={frameSize}
              options={FRAME_SIZES.map((s) => ({
                value: s,
                label: `${s}×${s}`,
              }))}
              disabled={isGenerating}
              onChange={(v) => setFrameSize(v as number)}
            />
          </Field>

          <Field label="พื้นหลัง">
            <div className="flex items-center gap-3">
              <SegmentedGroup
                value={background}
                options={[
                  { value: "transparent", label: "โปร่งใส" },
                  { value: "solid", label: "สีพื้น" },
                ]}
                disabled={isGenerating}
                onChange={(v) => setBackground(v as Background)}
              />
              {background === "solid" && (
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  disabled={isGenerating}
                  className="h-8 w-12 cursor-pointer rounded border border-zinc-300 dark:border-zinc-700"
                />
              )}
            </div>
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            รายการในแพ็ค ({entries.length} / {MAX_ENTRIES})
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={addEntry}
              disabled={isGenerating || entries.length >= MAX_ENTRIES}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium hover:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
            >
              + เพิ่ม
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !allValid}
              className="rounded-lg bg-zinc-900 px-5 py-1.5 text-xs font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {isGenerating
                ? "กำลังสร้าง..."
                : entries.some((e) => e.status === "done")
                  ? "สร้างใหม่ทั้งหมด"
                  : "สร้างทั้งแพ็ค"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry, i) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              index={i}
              mode={mode}
              disabled={isGenerating}
              canRemove={entries.length > MIN_ENTRIES}
              onChange={(patch) => updateEntry(entry.id, patch)}
              onRemove={() => removeEntry(entry.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function EntryCard({
  entry,
  index,
  mode,
  disabled,
  canRemove,
  onChange,
  onRemove,
}: {
  entry: Entry;
  index: number;
  mode: AssetPackMode;
  disabled: boolean;
  canRemove: boolean;
  onChange: (patch: Partial<Entry>) => void;
  onRemove: () => void;
}) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
      <header className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-500">
          #{index + 1}
        </span>
        <div className="flex items-center gap-2">
          <StatusBadge status={entry.status} />
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled || !canRemove}
            className="text-xs text-red-600 hover:text-red-700 disabled:opacity-30 dark:text-red-400"
          >
            ลบ
          </button>
        </div>
      </header>

      <input
        type="text"
        value={entry.name}
        onChange={(e) => onChange({ name: e.target.value })}
        disabled={disabled}
        placeholder="ชื่อ"
        className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm font-medium outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
      />

      {mode === "items" && (
        <textarea
          value={entry.description}
          onChange={(e) => onChange({ description: e.target.value })}
          disabled={disabled}
          rows={2}
          placeholder="รายละเอียด (optional)"
          className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
        />
      )}

      {mode === "characters" && (
        <>
          <input
            type="text"
            value={entry.role}
            onChange={(e) => onChange({ role: e.target.value })}
            disabled={disabled}
            placeholder="บทบาท / role"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.personality}
            onChange={(e) => onChange({ personality: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="บุคลิก / รูปร่างหน้าตา"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "cards" && (
        <>
          <input
            type="text"
            value={entry.cardType}
            onChange={(e) => onChange({ cardType: e.target.value })}
            disabled={disabled}
            placeholder="ประเภทการ์ด เช่น Creature — Dragon"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.cost}
            onChange={(e) => onChange({ cost: e.target.value })}
            disabled={disabled}
            placeholder="cost / power เช่น 4 mana · 5/4"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.flavor}
            onChange={(e) => onChange({ flavor: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="flavor text (optional)"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs italic outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "tarot" && (
        <>
          <textarea
            value={entry.meaning}
            onChange={(e) => onChange({ meaning: e.target.value })}
            disabled={disabled}
            rows={3}
            placeholder="ความหมายของการ์ด + ภาพสัญลักษณ์ที่ต้องสื่อ"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.suit}
            onChange={(e) => onChange({ suit: e.target.value })}
            disabled={disabled}
            placeholder="suit / arcana (optional) เช่น Major Arcana, Cups"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "stickers" && (
        <>
          <textarea
            value={entry.concept}
            onChange={(e) => onChange({ concept: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="คอนเซ็ปต์ของ sticker (subject + pose + รายละเอียด)"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.mood}
            onChange={(e) => onChange({ mood: e.target.value })}
            disabled={disabled}
            placeholder="อารมณ์ (optional) เช่น cozy, energetic"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "flashcards" && (
        <>
          <textarea
            value={entry.translation}
            onChange={(e) => onChange({ translation: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="ความหมาย / คำแปล + คำใบ้ภาพ"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.partOfSpeech}
            onChange={(e) => onChange({ partOfSpeech: e.target.value })}
            disabled={disabled}
            placeholder="part of speech (optional) เช่น noun, verb"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.example}
            onChange={(e) => onChange({ example: e.target.value })}
            disabled={disabled}
            placeholder="ประโยคตัวอย่าง (optional)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs italic outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "mood-board" && (
        <>
          <textarea
            value={entry.concept}
            onChange={(e) => onChange({ concept: e.target.value })}
            disabled={disabled}
            rows={3}
            placeholder="ภาพในใจ — subject + lighting + composition"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.mood}
            onChange={(e) => onChange({ mood: e.target.value })}
            disabled={disabled}
            placeholder="emotional tone (optional)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "mecha" && (
        <>
          <input
            type="text"
            value={entry.pilot}
            onChange={(e) => onChange({ pilot: e.target.value })}
            disabled={disabled}
            placeholder="นักบิน (ชื่อ + ยศ)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.combatRole}
            onChange={(e) => onChange({ combatRole: e.target.value })}
            disabled={disabled}
            placeholder="combat role เช่น assault, scout, artillery"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.signature}
            onChange={(e) => onChange({ signature: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="signature equipment / visual hook"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "menu" && (
        <>
          <input
            type="text"
            value={entry.cuisine}
            onChange={(e) => onChange({ cuisine: e.target.value })}
            disabled={disabled}
            placeholder="cuisine เช่น Thai, Japanese, Italian"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.ingredients}
            onChange={(e) => onChange({ ingredients: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="วัตถุดิบที่ต้องเห็นในจาน (สั้น ๆ)"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.presentation}
            onChange={(e) => onChange({ presentation: e.target.value })}
            disabled={disabled}
            placeholder="plating notes (optional)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "loot" && (
        <>
          <select
            value={entry.rarity}
            onChange={(e) => onChange({ rarity: e.target.value })}
            disabled={disabled}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          >
            {RARITIES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={entry.itemType}
            onChange={(e) => onChange({ itemType: e.target.value })}
            disabled={disabled}
            placeholder="ประเภท เช่น longsword, healing potion, ring"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.description}
            onChange={(e) => onChange({ description: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="คำอธิบายรูปร่างและรายละเอียดที่ควรเห็น"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "dice" && (
        <>
          <select
            value={entry.kind}
            onChange={(e) => onChange({ kind: e.target.value })}
            disabled={disabled}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          >
            {DICE_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <textarea
            value={entry.motif}
            onChange={(e) => onChange({ motif: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="motif / ธีมที่จะแกะลงทุกหน้า"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.faceDetail}
            onChange={(e) => onChange({ faceDetail: e.target.value })}
            disabled={disabled}
            placeholder="signature face detail (optional)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "workout" && (
        <>
          <input
            type="text"
            value={entry.muscleGroup}
            onChange={(e) => onChange({ muscleGroup: e.target.value })}
            disabled={disabled}
            placeholder="กล้ามเนื้อหลัก เช่น quads, glutes, core"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.keyForm}
            onChange={(e) => onChange({ keyForm: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="form cues สำคัญ ที่ลูกศรจะชี้"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.equipment}
            onChange={(e) => onChange({ equipment: e.target.value })}
            disabled={disabled}
            placeholder="equipment (optional)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      {mode === "field-guide" && (
        <>
          <select
            value={entry.kind}
            onChange={(e) => onChange({ kind: e.target.value })}
            disabled={disabled}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          >
            {FIELD_GUIDE_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={entry.scientificName}
            onChange={(e) => onChange({ scientificName: e.target.value })}
            disabled={disabled}
            placeholder="scientific name (optional, italic on plate)"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs italic outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            value={entry.habitat}
            onChange={(e) => onChange({ habitat: e.target.value })}
            disabled={disabled}
            placeholder="habitat / สิ่งแวดล้อม"
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <textarea
            value={entry.features}
            onChange={(e) => onChange({ features: e.target.value })}
            disabled={disabled}
            rows={2}
            placeholder="ลักษณะเด่นที่ต้องเห็นบน plate"
            className="rounded-md border border-zinc-300 bg-white p-2 text-xs outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </>
      )}

      <div className="mt-1 flex min-h-[140px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/40">
        {entry.status === "pending" && (
          <p className="px-2 text-center text-[11px] text-zinc-500">
            ยังไม่ได้สร้าง
          </p>
        )}
        {entry.status === "loading" && (
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
        )}
        {entry.status === "done" && entry.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={entry.imageUrl}
            alt={entry.name}
            className="h-full w-full object-cover"
          />
        )}
        {entry.status === "error" && (
          <div className="w-full space-y-1 p-2">
            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
              {entry.errorMessage}
            </p>
            {entry.errorLog && (
              <details className="text-[10px]">
                <summary className="cursor-pointer text-zinc-500">log</summary>
                <pre className="mt-1 max-h-32 overflow-auto rounded bg-zinc-100 p-1 dark:bg-zinc-900">
                  {entry.errorLog}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
      </label>
      {children}
    </div>
  );
}

function SegmentedGroup<T extends string | number>({
  value,
  options,
  disabled,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  disabled?: boolean;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`flex flex-col items-start rounded-lg border px-3 py-1.5 text-left text-sm transition-colors ${
              active
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span>{o.label}</span>
            {o.hint && (
              <span
                className={`text-[11px] ${
                  active ? "opacity-80" : "text-zinc-500"
                }`}
              >
                {o.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: EntryStatus }) {
  const map: Record<EntryStatus, { label: string; className: string }> = {
    pending: {
      label: "รอ",
      className:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
    },
    loading: {
      label: "สร้าง",
      className:
        "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    },
    done: {
      label: "เสร็จ",
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    },
    error: {
      label: "ผิด",
      className: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    },
  };
  const { label, className } = map[status];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}

function buildEntryPayload(mode: AssetPackMode, entry: Entry) {
  switch (mode) {
    case "items":
      return {
        name: entry.name,
        description: entry.description || undefined,
      };
    case "characters":
      return {
        name: entry.name,
        role: entry.role,
        personality: entry.personality,
      };
    case "cards":
      return {
        name: entry.name,
        cardType: entry.cardType,
        cost: entry.cost || undefined,
        flavor: entry.flavor || undefined,
      };
    case "tarot":
      return {
        name: entry.name,
        meaning: entry.meaning,
        suit: entry.suit || undefined,
      };
    case "stickers":
      return {
        name: entry.name,
        concept: entry.concept,
        mood: entry.mood || undefined,
      };
    case "flashcards":
      return {
        name: entry.name,
        translation: entry.translation,
        example: entry.example || undefined,
        partOfSpeech: entry.partOfSpeech || undefined,
      };
    case "mood-board":
      return {
        name: entry.name,
        concept: entry.concept,
        mood: entry.mood || undefined,
      };
    case "mecha":
      return {
        name: entry.name,
        pilot: entry.pilot,
        combatRole: entry.combatRole,
        signature: entry.signature,
      };
    case "menu":
      return {
        name: entry.name,
        cuisine: entry.cuisine,
        ingredients: entry.ingredients,
        presentation: entry.presentation || undefined,
      };
    case "loot":
      return {
        name: entry.name,
        rarity: entry.rarity,
        itemType: entry.itemType,
        description: entry.description,
      };
    case "dice":
      return {
        name: entry.name,
        kind: entry.kind,
        motif: entry.motif,
        faceDetail: entry.faceDetail || undefined,
      };
    case "workout":
      return {
        name: entry.name,
        muscleGroup: entry.muscleGroup,
        keyForm: entry.keyForm,
        equipment: entry.equipment || undefined,
      };
    case "field-guide":
      return {
        name: entry.name,
        kind: entry.kind,
        scientificName: entry.scientificName || undefined,
        habitat: entry.habitat,
        features: entry.features,
      };
  }
}
