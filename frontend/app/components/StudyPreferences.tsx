"use client";

import { useState } from "react";
import { Save } from "lucide-react";

interface StudyPreferencesProps {
  dailyNewCardLimit: number;
  onSave: (dailyNewCardLimit: number) => Promise<void>;
}

export default function StudyPreferences({ dailyNewCardLimit, onSave }: StudyPreferencesProps) {
  const [value, setValue] = useState(String(dailyNewCardLimit));
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const parsed = Number(value);
  const valid = Number.isInteger(parsed) && parsed >= 0 && parsed <= 100;

  const save = async () => {
    if (!valid || status === "saving") return;
    setStatus("saving");
    try {
      await onSave(parsed);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section aria-labelledby="daily-new-heading" className="border-y border-charcoal-600/40 px-6 py-4">
      <h2 id="daily-new-heading" className="text-sm font-medium">Daily New cards</h2>
      <div className="mt-3 flex items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-white/60">
          Daily New cards
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            value={value}
            onChange={(event) => { setValue(event.target.value); setStatus("idle"); }}
            aria-invalid={!valid}
            className="h-10 rounded-md border border-charcoal-600 bg-charcoal-800 px-3 text-base text-white"
          />
        </label>
        <button type="button" onClick={save} disabled={!valid || status === "saving"} className="flex h-10 items-center gap-2 rounded-md border border-emerald/40 px-3 text-sm text-emerald disabled:opacity-50">
          <Save size={16} />{status === "saving" ? "Saving..." : "Save daily limit"}
        </button>
      </div>
      {!valid && <p role="alert" className="mt-2 text-xs text-amber">Choose a whole number between 0 and 100.</p>}
      {status === "saved" && <p role="status" className="mt-2 text-xs text-emerald">Daily limit saved.</p>}
      {status === "error" && <p role="alert" className="mt-2 text-xs text-amber">The daily limit could not be saved.</p>}
    </section>
  );
}