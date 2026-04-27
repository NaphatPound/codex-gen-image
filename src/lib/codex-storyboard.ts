import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

export type StoryboardScene = {
  index: number;
  title: string;
  description: string;
  imagePrompt: string;
};

export type StoryboardPlan = {
  title: string;
  enhancedPrompt: string;
  scenes: StoryboardScene[];
};

export type PlanResult =
  | { ok: true; plan: StoryboardPlan; log: string }
  | { ok: false; error: string; log: string };

type PlanOptions = {
  prompt: string;
  suggestedSceneCount: number;
  minScenes: number;
  maxScenes: number;
  outputPath: string;
  workdir: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 5 * 60_000;

function buildPlanPrompt(options: PlanOptions): string {
  const { prompt, suggestedSceneCount, minScenes, maxScenes, outputPath } =
    options;
  return [
    "You are helping plan a storyboard for a short video, movie, or cartoon.",
    "",
    "User prompt:",
    '"""',
    prompt,
    '"""',
    "",
    `The user suggested ${suggestedSceneCount} scenes. You may keep this number or adjust it between ${minScenes} and ${maxScenes} if a different count would tell the story better. Pick whatever count best serves the story.`,
    "",
    "For each scene produce:",
    '- "title": a short 2-6 word label',
    '- "description": 1-2 sentences explaining what happens in the scene. Use the same language as the user prompt (Thai if the user wrote in Thai).',
    '- "imagePrompt": a detailed English prompt suitable for an image generation model — describe subject, setting, framing, lighting, mood, and art style. Keep characters, setting, and art style visually consistent across all scenes so they read as one storyboard.',
    "",
    "Output a strict JSON document conforming to this TypeScript type:",
    "",
    "type Plan = {",
    "  title: string;            // overall storyboard title",
    "  enhancedPrompt: string;   // refined, expanded restatement of the user's idea",
    "  scenes: Array<{",
    "    index: number;          // 1-based, contiguous starting at 1",
    "    title: string;",
    "    description: string;",
    "    imagePrompt: string;",
    "  }>;",
    "};",
    "",
    "Write ONLY the JSON document — no markdown fences, no commentary — to exactly this absolute path:",
    outputPath,
    "",
    "Then print only that absolute path as the final line of output. Do not ask any follow-up questions.",
  ].join("\n");
}

export async function generateStoryboardPlanWithCodex(
  options: PlanOptions,
): Promise<PlanResult> {
  const { workdir, outputPath, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const codexPrompt = buildPlanPrompt(options);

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
  | { ok: true; plan: StoryboardPlan }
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
  const enhancedPrompt = parsed["enhancedPrompt"];
  const scenesRaw = parsed["scenes"];
  if (typeof title !== "string" || title.trim() === "") {
    return { ok: false, error: "missing string field `title`" };
  }
  if (typeof enhancedPrompt !== "string" || enhancedPrompt.trim() === "") {
    return { ok: false, error: "missing string field `enhancedPrompt`" };
  }
  if (!Array.isArray(scenesRaw) || scenesRaw.length === 0) {
    return { ok: false, error: "`scenes` must be a non-empty array" };
  }

  const scenes: StoryboardScene[] = [];
  for (let i = 0; i < scenesRaw.length; i++) {
    const s = scenesRaw[i];
    if (!isObject(s)) {
      return { ok: false, error: `scene ${i} is not an object` };
    }
    const index = typeof s["index"] === "number" ? s["index"] : i + 1;
    const sceneTitle = s["title"];
    const description = s["description"];
    const imagePrompt = s["imagePrompt"];
    if (typeof sceneTitle !== "string" || sceneTitle.trim() === "") {
      return { ok: false, error: `scene ${i} missing string \`title\`` };
    }
    if (typeof description !== "string" || description.trim() === "") {
      return { ok: false, error: `scene ${i} missing string \`description\`` };
    }
    if (typeof imagePrompt !== "string" || imagePrompt.trim() === "") {
      return { ok: false, error: `scene ${i} missing string \`imagePrompt\`` };
    }
    scenes.push({
      index,
      title: sceneTitle.trim(),
      description: description.trim(),
      imagePrompt: imagePrompt.trim(),
    });
  }

  return {
    ok: true,
    plan: {
      title: title.trim(),
      enhancedPrompt: enhancedPrompt.trim(),
      scenes,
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
