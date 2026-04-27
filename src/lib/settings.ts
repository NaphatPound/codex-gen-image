"use client";

const KEY = "cgi.settings.v1";

export type Settings = {
  storyboardSaveFolder: string;
};

const DEFAULT: Settings = { storyboardSaveFolder: "" };

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      storyboardSaveFolder:
        typeof parsed.storyboardSaveFolder === "string"
          ? parsed.storyboardSaveFolder
          : "",
    };
  } catch {
    return DEFAULT;
  }
}

export function saveSettings(next: Settings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("cgi:settings-changed"));
}

export function subscribeSettings(cb: (s: Settings) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb(loadSettings());
  window.addEventListener("cgi:settings-changed", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("cgi:settings-changed", handler);
    window.removeEventListener("storage", handler);
  };
}
