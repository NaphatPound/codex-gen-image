"use client";

import { useEffect, useState } from "react";
import { loadSettings, saveSettings } from "@/lib/settings";

export default function SettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [folder, setFolder] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setFolder(loadSettings().storyboardSaveFolder);
      setTouched(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const trimmed = folder.trim();
  const looksAbsolute = trimmed.length === 0 || trimmed.startsWith("/");

  function handleSave() {
    saveSettings({ storyboardSaveFolder: trimmed });
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-md px-2 py-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            ✕
          </button>
        </header>

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">โฟลเดอร์เซฟ Storyboard</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              ใส่ absolute path บนเครื่องนี้ เช่น{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] dark:bg-zinc-800">
                /Users/me/Pictures/Storyboards
              </code>
              . แต่ละ storyboard จะถูกเซฟลงโฟลเดอร์ย่อยใหม่ในชื่อ{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px] dark:bg-zinc-800">
                {"<id>_<วันที่-เวลา>"}
              </code>
            </span>
            <input
              type="text"
              value={folder}
              onChange={(e) => {
                setFolder(e.target.value);
                setTouched(true);
              }}
              placeholder="/Users/you/Pictures/Storyboards"
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            {touched && trimmed.length > 0 && !looksAbsolute && (
              <span className="text-xs text-amber-600 dark:text-amber-400">
                ควรเป็น absolute path (ขึ้นต้นด้วย /)
              </span>
            )}
            {trimmed.length === 0 && (
              <span className="text-xs text-zinc-500">
                เว้นว่างเพื่อปิดการเซฟอัตโนมัติ
              </span>
            )}
          </label>
        </div>

        <footer className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            บันทึก
          </button>
        </footer>
      </div>
    </div>
  );
}
