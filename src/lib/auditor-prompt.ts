import { readFile } from "node:fs/promises";
import { runCodex, stripCodeFences } from "@/lib/codex-runner";

export type AuditVerdict = "on-brand" | "off-brand" | "borderline";

export type AuditItem = {
  filename: string;
  imageRelativePath: string;
  verdict: AuditVerdict;
  score: number;
  strengths: string[];
  issues: string[];
  suggestions: string[];
};

export type AuditReport = {
  imagesReviewed: number;
  items: AuditItem[];
};

export type AuditResult =
  | { ok: true; report: AuditReport; log: string }
  | { ok: false; error: string; log: string };

type AuditorOptions = {
  styleGuide: string;
  imagePaths: { absolutePath: string; basename: string }[];
  reportPath: string;
  workdir: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 5 * 60_000;

export function buildAuditorPrompt(options: AuditorOptions): string {
  const { styleGuide, imagePaths, reportPath } = options;
  return [
    "You are a brand style auditor. Review each provided image against the user's style guide and produce a structured JSON report.",
    "",
    "User's style guide (the rules these images should follow):",
    '"""',
    styleGuide,
    '"""',
    "",
    `You have been given ${imagePaths.length} image${imagePaths.length === 1 ? "" : "s"} at these absolute paths. Read each one with your vision capability:`,
    ...imagePaths.map((p, i) => `  ${i + 1}. ${p.absolutePath}`),
    "",
    "For EACH image, judge against the style guide. Be specific — quote palette / typography / composition / mood criteria from the guide where they apply or fail.",
    "",
    "Write a STRICT JSON report to exactly this absolute path:",
    reportPath,
    "",
    "The JSON must conform to this TypeScript type:",
    "",
    "type Report = {",
    "  imagesReviewed: number;",
    "  items: Array<{",
    "    filename: string;            // basename of the image (e.g. \"01-hero.png\")",
    "    imageRelativePath: string;   // same as filename",
    "    verdict: \"on-brand\" | \"off-brand\" | \"borderline\";",
    "    score: number;               // 0-100 overall fit",
    "    strengths: string[];         // 1-3 bullets — what this image does WELL",
    "    issues: string[];            // 1-4 bullets — concrete deviations from the guide",
    "    suggestions: string[];       // 1-3 bullets — concrete fixes",
    "  }>;",
    "};",
    "",
    "Each item.filename / imageRelativePath MUST exactly match the basename of one of the provided images. Cover ALL provided images — items.length must equal imagesReviewed.",
    "",
    "Write ONLY the JSON document — no markdown fences, no commentary — to the path above.",
    "Then print only the absolute path of the JSON on its own final line of output.",
    "Do not ask any follow-up questions.",
  ].join("\n");
}

export async function runAuditorWithCodex(
  options: AuditorOptions,
): Promise<AuditResult> {
  const { workdir, reportPath, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  const codexPrompt = buildAuditorPrompt(options);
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
    raw = await readFile(reportPath, "utf8");
  } catch (err) {
    return {
      ok: false,
      error: `codex finished but report was not written at ${reportPath}: ${
        err instanceof Error ? err.message : String(err)
      }`,
      log: runResult.log,
    };
  }

  const parsed = parseReport(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      error: `Failed to parse report JSON: ${parsed.error}`,
      log: runResult.log,
    };
  }

  return { ok: true, report: parsed.report, log: runResult.log };
}

type ParseResult =
  | { ok: true; report: AuditReport }
  | { ok: false; error: string };

function parseReport(raw: string): ParseResult {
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
  const imagesReviewed = parsed["imagesReviewed"];
  const itemsRaw = parsed["items"];
  if (
    typeof imagesReviewed !== "number" ||
    !Number.isInteger(imagesReviewed)
  ) {
    return { ok: false, error: "missing integer `imagesReviewed`" };
  }
  if (!Array.isArray(itemsRaw)) {
    return { ok: false, error: "`items` must be an array" };
  }

  const items: AuditItem[] = [];
  for (let i = 0; i < itemsRaw.length; i++) {
    const it = itemsRaw[i];
    if (!isObject(it)) {
      return { ok: false, error: `items[${i}] is not an object` };
    }
    const filename = it["filename"];
    const imageRelativePath = it["imageRelativePath"];
    const verdict = it["verdict"];
    const score = it["score"];
    const strengths = it["strengths"];
    const issues = it["issues"];
    const suggestions = it["suggestions"];

    if (typeof filename !== "string" || filename.trim() === "") {
      return { ok: false, error: `items[${i}] missing string \`filename\`` };
    }
    if (
      typeof imageRelativePath !== "string" ||
      imageRelativePath.trim() === ""
    ) {
      return {
        ok: false,
        error: `items[${i}] missing string \`imageRelativePath\``,
      };
    }
    if (
      verdict !== "on-brand" &&
      verdict !== "off-brand" &&
      verdict !== "borderline"
    ) {
      return {
        ok: false,
        error: `items[${i}].verdict must be on-brand | off-brand | borderline`,
      };
    }
    if (typeof score !== "number" || !Number.isFinite(score)) {
      return { ok: false, error: `items[${i}] missing numeric \`score\`` };
    }
    if (!Array.isArray(strengths) || !strengths.every((s) => typeof s === "string")) {
      return { ok: false, error: `items[${i}].strengths must be string[]` };
    }
    if (!Array.isArray(issues) || !issues.every((s) => typeof s === "string")) {
      return { ok: false, error: `items[${i}].issues must be string[]` };
    }
    if (
      !Array.isArray(suggestions) ||
      !suggestions.every((s) => typeof s === "string")
    ) {
      return { ok: false, error: `items[${i}].suggestions must be string[]` };
    }

    items.push({
      filename: filename.trim(),
      imageRelativePath: imageRelativePath.trim(),
      verdict,
      score: Math.max(0, Math.min(100, Math.round(score))),
      strengths: strengths.map((s) => (s as string).trim()).filter(Boolean),
      issues: issues.map((s) => (s as string).trim()).filter(Boolean),
      suggestions: suggestions.map((s) => (s as string).trim()).filter(Boolean),
    });
  }

  return { ok: true, report: { imagesReviewed, items } };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
