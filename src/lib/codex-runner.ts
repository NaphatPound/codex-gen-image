import { spawn } from "node:child_process";

export type RunCodexResult =
  | { ok: true; log: string }
  | { ok: false; error: string; log: string };

type RunCodexOptions = {
  prompt: string;
  workdir: string;
  timeoutMs: number;
};

export function runCodex(options: RunCodexOptions): Promise<RunCodexResult> {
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

    const settle = (result: RunCodexResult) => {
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

export function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const firstNewline = trimmed.indexOf("\n");
    if (firstNewline !== -1) {
      const withoutOpen = trimmed.slice(firstNewline + 1);
      const closingFence = withoutOpen.lastIndexOf("```");
      if (closingFence !== -1) {
        return withoutOpen.slice(0, closingFence).trim();
      }
    }
  }
  return trimmed;
}
