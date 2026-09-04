"use client";

import { useState } from "react";

interface StorageRecoveryProps { kind: "invalid" | "unsupported-version"; onReset: () => void }

export default function StorageRecovery({ kind, onReset }: StorageRecoveryProps) {
  const [confirming, setConfirming] = useState(false);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">Cards unavailable</h1>
      <p className="max-w-sm text-white/60">{kind === "unsupported-version" ? "This saved collection was created by an unsupported version." : "Your previous cards and history could not be restored."}</p>
      {!confirming ? (
        <button type="button" onClick={() => setConfirming(true)} className="rounded-lg border border-amber/40 px-4 py-2 text-amber">Start fresh</button>
      ) : (
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/60">This replaces unreadable local data.</span>
          <button type="button" onClick={onReset} className="rounded-lg bg-amber/15 px-4 py-2 text-amber">Confirm fresh start</button>
        </div>
      )}
    </main>
  );
}