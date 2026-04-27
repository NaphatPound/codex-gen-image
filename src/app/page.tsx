"use client";

import { useState } from "react";
import ImageGenerator from "./_components/image-generator";
import StoryboardGenerator from "./_components/storyboard-generator";
import SpriteSheetGenerator from "./_components/spritesheet-generator";
import AssetPackGenerator from "./_components/asset-pack-generator";
import GameConceptGenerator from "./_components/game-concept-generator";
import RefinerGenerator from "./_components/refiner-generator";
import AuditorGenerator from "./_components/auditor-generator";
import SettingsModal from "./_components/settings-modal";

type Tab =
  | "image"
  | "storyboard"
  | "spritesheet"
  | "asset-pack"
  | "game-concept"
  | "refiner"
  | "auditor";

const TABS: { id: Tab; label: string }[] = [
  { id: "image", label: "รูปภาพเดี่ยว" },
  { id: "storyboard", label: "Storyboard" },
  { id: "spritesheet", label: "Sprite Sheet" },
  { id: "asset-pack", label: "Asset Pack" },
  { id: "game-concept", label: "Game Concept" },
  { id: "refiner", label: "Refiner" },
  { id: "auditor", label: "Auditor" },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>("image");
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-12">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Codex Image Studio
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            เครื่องมือสร้างภาพและ storyboard ผ่าน Codex CLI
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Open settings"
          className="flex-shrink-0 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          ⚙ Settings
        </button>
      </header>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <nav
        role="tablist"
        aria-label="โหมดการสร้าง"
        className="flex gap-1 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-100 p-1 text-sm dark:border-zinc-800 dark:bg-zinc-900/60"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`flex-shrink-0 whitespace-nowrap rounded-md px-4 py-2 font-medium transition-colors ${
                active
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      <section role="tabpanel">
        {tab === "image" && <ImageGenerator />}
        {tab === "storyboard" && <StoryboardGenerator />}
        {tab === "spritesheet" && <SpriteSheetGenerator />}
        {tab === "asset-pack" && <AssetPackGenerator />}
        {tab === "game-concept" && <GameConceptGenerator />}
        {tab === "refiner" && <RefinerGenerator />}
        {tab === "auditor" && <AuditorGenerator />}
      </section>
    </main>
  );
}
