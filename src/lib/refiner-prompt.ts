import { readFile } from "node:fs/promises";
import { runCodex, stripCodeFences } from "@/lib/codex-runner";

export type RefinerRound = {
  round: number;
  promptUsed: string;
  imageRelativePath: string;
  critique: string;
  decision: "ACCEPT" | "REFINE";
};

export type RefinerSummary = {
  totalRounds: number;
  finalDecision: "accepted" | "max-rounds-reached";
  finalRound: number;
  rounds: RefinerRound[];
};

export type RefinerResult =
  | { ok: true; summary: RefinerSummary; log: string }
  | { ok: false; error: string; log: string };

type RefinerOptions = {
  prompt: string;
  criteria: string;
  maxRounds: number;
  sessionDir: string;
  summaryPath: string;
  workdir: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 15 * 60_000;

export function buildRefinerPrompt(options: RefinerOptions): string {
  const { prompt, criteria, maxRounds, sessionDir, summaryPath } = options;
  return [
    "You are an iterative image refinement agent. Run up to N rounds of generate → critique → refine until the image meets the user's acceptance criteria.",
    "",
    "User's image prompt:",
    '"""',
    prompt,
    '"""',
    "",
    "Acceptance criteria (the final image must satisfy ALL):",
    '"""',
    criteria,
    '"""',
    "",
    `Maximum rounds: ${maxRounds}`,
    `Session directory (use these absolute paths): ${sessionDir}`,
    "",
    `For each round R from 1 to ${maxRounds}:`,
    "  1. Use your built-in image-generation tool to produce ONE image from the current working prompt. (Round 1 uses the user's original prompt; later rounds use your refined prompt from the previous round's critique.)",
    `  2. Save / copy the produced PNG to exactly: ${sessionDir}/round-{R}.png`,
    "  3. Examine the image you just produced. Compare against EACH point in the acceptance criteria. Write a 2-4 sentence critique stating which criteria are met and which are not.",
    "  4. Decide:",
    "     - If the image satisfies ALL criteria → record decision \"ACCEPT\" for this round and STOP looping.",
    "     - Else → write a refined image-generation prompt that specifically targets the unmet criteria, record decision \"REFINE\", and continue to the next round with that refined prompt as the new working prompt.",
    "",
    `After the loop ends (whether by ACCEPT, by reaching round ${maxRounds}, or otherwise), write a STRICT JSON summary document to exactly:`,
    summaryPath,
    "",
    "The JSON must conform to this TypeScript type:",
    "",
    "type Summary = {",
    `  totalRounds: number;          // 1..${maxRounds}`,
    "  finalDecision: \"accepted\" | \"max-rounds-reached\";",
    "  finalRound: number;",
    "  rounds: Array<{",
    "    round: number;              // 1-based contiguous",
    "    promptUsed: string;         // the prompt fed to the image tool this round",
    "    imageRelativePath: string;  // \"round-1.png\", \"round-2.png\", ...",
    "    critique: string;",
    "    decision: \"ACCEPT\" | \"REFINE\";",
    "  }>;",
    "};",
    "",
    "Write ONLY the JSON document — no markdown fences, no commentary — to the path above.",
    "Then print only the absolute path of the JSON on its own final line of output.",
    "Do not ask any follow-up questions.",
  ].join("\n");
}

export async function runRefinerWithCodex(
  options: RefinerOptions,
): Promise<RefinerResult> {
  const { workdir, summaryPath, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  const codexPrompt = buildRefinerPrompt(options);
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
    raw = await readFile(summaryPath, "utf8");
  } catch (err) {
    return {
      ok: false,
      error: `codex finished but summary was not written at ${summaryPath}: ${
        err instanceof Error ? err.message : String(err)
      }`,
      log: runResult.log,
    };
  }

  const parsed = parseSummary(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      error: `Failed to parse summary JSON: ${parsed.error}`,
      log: runResult.log,
    };
  }

  return { ok: true, summary: parsed.summary, log: runResult.log };
}

type ParseResult =
  | { ok: true; summary: RefinerSummary }
  | { ok: false; error: string };

function parseSummary(raw: string): ParseResult {
  const trimmed = stripCodeFences(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      ok: false,
      error: `not valid JSON: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: "top-level is not an object" };
  }

  const totalRounds = parsed["totalRounds"];
  const finalDecision = parsed["finalDecision"];
  const finalRound = parsed["finalRound"];
  const roundsRaw = parsed["rounds"];

  if (typeof totalRounds !== "number" || !Number.isInteger(totalRounds)) {
    return { ok: false, error: "missing integer `totalRounds`" };
  }
  if (
    finalDecision !== "accepted" &&
    finalDecision !== "max-rounds-reached"
  ) {
    return {
      ok: false,
      error: "`finalDecision` must be \"accepted\" or \"max-rounds-reached\"",
    };
  }
  if (typeof finalRound !== "number" || !Number.isInteger(finalRound)) {
    return { ok: false, error: "missing integer `finalRound`" };
  }
  if (!Array.isArray(roundsRaw) || roundsRaw.length === 0) {
    return { ok: false, error: "`rounds` must be a non-empty array" };
  }

  const rounds: RefinerRound[] = [];
  for (let i = 0; i < roundsRaw.length; i++) {
    const r = roundsRaw[i];
    if (!isObject(r)) {
      return { ok: false, error: `rounds[${i}] is not an object` };
    }
    const round = r["round"];
    const promptUsed = r["promptUsed"];
    const imageRelativePath = r["imageRelativePath"];
    const critique = r["critique"];
    const decision = r["decision"];
    if (typeof round !== "number" || !Number.isInteger(round)) {
      return { ok: false, error: `rounds[${i}] missing integer \`round\`` };
    }
    if (typeof promptUsed !== "string" || promptUsed.length === 0) {
      return { ok: false, error: `rounds[${i}] missing \`promptUsed\`` };
    }
    if (
      typeof imageRelativePath !== "string" ||
      imageRelativePath.length === 0
    ) {
      return {
        ok: false,
        error: `rounds[${i}] missing \`imageRelativePath\``,
      };
    }
    if (typeof critique !== "string" || critique.length === 0) {
      return { ok: false, error: `rounds[${i}] missing \`critique\`` };
    }
    if (decision !== "ACCEPT" && decision !== "REFINE") {
      return {
        ok: false,
        error: `rounds[${i}].decision must be ACCEPT or REFINE`,
      };
    }
    rounds.push({
      round,
      promptUsed: promptUsed.trim(),
      imageRelativePath: imageRelativePath.trim(),
      critique: critique.trim(),
      decision,
    });
  }

  return {
    ok: true,
    summary: { totalRounds, finalDecision, finalRound, rounds },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
