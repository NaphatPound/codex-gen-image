import { EventEmitter } from "node:events";

type Globals = {
  __cgiBus?: EventEmitter;
};

const g = globalThis as unknown as Globals;

export function getBus(): EventEmitter {
  if (g.__cgiBus) return g.__cgiBus;
  const bus = new EventEmitter();
  bus.setMaxListeners(0);
  g.__cgiBus = bus;
  return bus;
}

export type StoryboardEvent =
  | { type: "storyboard.creating"; storyboardId: string }
  | {
      type: "storyboard.ready";
      storyboardId: string;
      savedFolder: string | null;
      scenes: { sceneIndex: number; imagePath: string | null; imageUrl: string | null }[];
    }
  | { type: "video.creating"; storyboardId: string }
  | { type: "video.ready"; storyboardId: string; videoPath: string }
  | { type: "edit.creating"; storyboardId: string }
  | { type: "edit.complete"; storyboardId: string; finalVideoPath: string }
  | { type: "storyboard.error"; storyboardId: string; errorMessage: string };

export function publish(evt: StoryboardEvent): void {
  getBus().emit("event", evt);
}
