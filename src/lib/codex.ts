import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

export type GenerateResult =
  | { ok: true; imagePath: string; log: string }
  | { ok: false; error: string; log: string };

type GenerateOptions = {
  prompt: string;
  outputPath: string;
  workdir: string;
  referenceImagePath?: string;
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 5 * 60_000;

function buildCodexPrompt(
  userPrompt: string,
  outputPath: string,
  referenceImagePath?: string,
): string {
  const lines = [
    "Use your built-in image generation tool to create one image from the prompt below.",
    "Do NOT write Python, shell, or any other code to render pixels — call the image generation tool directly.",
  ];
  if (referenceImagePath) {
    lines.push(
      "",
      "The user uploaded a REFERENCE IMAGE that should guide the visual style and subject of the output:",
      referenceImagePath,
      "Read that image (you may use the file directly as input to the image tool if it supports image inputs) and treat it as the primary visual reference. The text prompt below clarifies what to draw; the reference shows how it should look.",
    );
  }
  lines.push(
    "",
    "User prompt:",
    '"""',
    userPrompt,
    '"""',
    "",
    "After the tool returns, copy the produced PNG to exactly this absolute path:",
    outputPath,
    "",
    "Then print only that absolute path as the final line of output.",
    "Do not ask any follow-up questions.",
  );
  return lines.join("\n");
}

export async function generateImageWithCodex(
  options: GenerateOptions,
): Promise<GenerateResult> {
  const {
    prompt,
    outputPath,
    workdir,
    referenceImagePath,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const codexPrompt = buildCodexPrompt(prompt, outputPath, referenceImagePath);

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
        codexPrompt,
      ],
      {
        cwd: workdir,
        env: process.env,
        // Detach stdin so codex doesn't wait for additional input on the pipe.
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    const settle = (result: GenerateResult) => {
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

    const checkOutputFile = () => {
      // codex sometimes lingers after writing the file; once the target
      // exists and the printed path appears in stdout, consider the
      // generation successful and stop waiting for a clean exit.
      if (existsSync(outputPath) && stdout.includes(outputPath)) {
        settle({ ok: true, imagePath: outputPath, log: combineLog(stdout, stderr) });
      }
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
      checkOutputFile();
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
      if (!existsSync(outputPath)) {
        settle({
          ok: false,
          error: `codex finished but no image was found at ${outputPath}`,
          log,
        });
        return;
      }
      settle({ ok: true, imagePath: outputPath, log });
    });
  });
}

function combineLog(stdout: string, stderr: string): string {
  return `--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}`;
}
