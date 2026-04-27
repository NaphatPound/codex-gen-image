"use client";

import { useState } from "react";

type RoundResult = {
  round: number;
  promptUsed: string;
  imageRelativePath: string;
  imageUrl: string;
  critique: string;
  decision: "ACCEPT" | "REFINE";
};

type Summary = {
  totalRounds: number;
  finalDecision: "accepted" | "max-rounds-reached";
  finalRound: number;
  rounds: RoundResult[];
};

type GenState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; summary: Summary }
  | { status: "error"; message: string; log?: string };

const MIN_ROUNDS = 2;
const MAX_ROUNDS = 6;

export default function RefinerGenerator() {
  const [prompt, setPrompt] = useState("");
  const [criteria, setCriteria] = useState(
    "1. Subject is centered\n2. Mood matches the prompt\n3. No text or watermark\n4. Composition has clear focal point",
  );
  const [maxRounds, setMaxRounds] = useState(3);
  const [state, setState] = useState<GenState>({ status: "idle" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || !criteria.trim() || state.status === "loading") return;

    setState({ status: "loading" });
    try {
      const res = await fetch("/api/refiner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, criteria, maxRounds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({
          status: "error",
          message: data?.error ?? "Refiner failed",
          log: data?.log,
        });
        return;
      }
      setState({ status: "success", summary: data.summary });
    } catch (err) {
      setState({
        status: "error",
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Iterative Refiner
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Codex จะวน loop: สร้างรูป → วิจารณ์ตัวเอง → ปรับ prompt → สร้างใหม่
          จนกว่าจะผ่านเกณฑ์หรือครบจำนวนรอบที่กำหนด — เห็น history ของทุกรอบ
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Prompt เริ่มต้น
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            maxLength={2000}
            disabled={state.status === "loading"}
            placeholder="เช่น: a serene Japanese garden in autumn, soft morning fog, single red maple tree centered, koi pond reflecting the maple"
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="mt-1 block text-right text-xs text-zinc-500">
            {prompt.length} / 2000
          </span>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Acceptance criteria (ทุกข้อต้องผ่าน)
          </label>
          <textarea
            value={criteria}
            onChange={(e) => setCriteria(e.target.value)}
            rows={5}
            maxLength={2000}
            disabled={state.status === "loading"}
            placeholder="เกณฑ์การยอมรับ — Codex จะตัดสินใจตามเกณฑ์เหล่านี้"
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 font-mono text-xs shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="mt-1 block text-right text-xs text-zinc-500">
            {criteria.length} / 2000
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label
              htmlFor="maxRounds"
              className="text-sm text-zinc-700 dark:text-zinc-300"
            >
              จำนวนรอบสูงสุด
            </label>
            <input
              id="maxRounds"
              type="number"
              min={MIN_ROUNDS}
              max={MAX_ROUNDS}
              value={maxRounds}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) {
                  setMaxRounds(
                    Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, Math.round(n))),
                  );
                }
              }}
              disabled={state.status === "loading"}
              className="w-20 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span className="text-xs text-zinc-500">
              ({MIN_ROUNDS}-{MAX_ROUNDS})
            </span>
          </div>

          <button
            type="submit"
            disabled={
              state.status === "loading" || !prompt.trim() || !criteria.trim()
            }
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {state.status === "loading" ? "กำลังวน loop..." : "Refine"}
          </button>
        </div>
      </form>

      {state.status === "loading" && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
          <p>Codex กำลังวน loop หลายรอบ อาจใช้เวลานานหลายนาที...</p>
        </div>
      )}

      {state.status === "error" && (
        <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            Refiner ล้มเหลว: {state.message}
          </p>
          {state.log && (
            <details className="text-xs">
              <summary className="cursor-pointer text-zinc-500">
                ดู log จาก codex
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
                {state.log}
              </pre>
            </details>
          )}
        </div>
      )}

      {state.status === "success" && (
        <section className="flex flex-col gap-5">
          <div
            className={`rounded-xl border p-4 ${
              state.summary.finalDecision === "accepted"
                ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40"
                : "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40"
            }`}
          >
            <p className="text-sm font-medium">
              {state.summary.finalDecision === "accepted" ? (
                <span className="text-emerald-700 dark:text-emerald-300">
                  ✓ ยอมรับที่รอบ {state.summary.finalRound} (จากทั้งหมด{" "}
                  {state.summary.totalRounds} รอบ)
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-300">
                  ⚠ ครบจำนวนรอบสูงสุด ({state.summary.totalRounds}){" "}
                  ก่อนผ่านเกณฑ์ทั้งหมด — รอบสุดท้ายคือ #
                  {state.summary.finalRound}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {state.summary.rounds.map((r) => (
              <RoundCard key={r.round} round={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function RoundCard({ round }: { round: RoundResult }) {
  return (
    <article className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_2fr] dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={round.imageUrl}
          alt={`Round ${round.round}`}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col gap-2">
        <header className="flex items-center justify-between">
          <span className="text-sm font-semibold">Round {round.round}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              round.decision === "ACCEPT"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
            }`}
          >
            {round.decision === "ACCEPT" ? "ACCEPT" : "REFINE"}
          </span>
        </header>

        <div>
          <p className="text-[11px] uppercase tracking-wide text-zinc-500">
            Prompt used
          </p>
          <p className="text-xs text-zinc-700 dark:text-zinc-300">
            {round.promptUsed}
          </p>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wide text-zinc-500">
            Codex&apos;s critique
          </p>
          <p className="text-xs text-zinc-700 dark:text-zinc-300">
            {round.critique}
          </p>
        </div>
      </div>
    </article>
  );
}
