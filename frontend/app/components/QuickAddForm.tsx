"use client";

import { useRef, useState } from "react";

interface QuickAddFormProps { onSave: (front: string, back: string) => boolean | void | Promise<boolean | void>; onCancel: () => void }

export default function QuickAddForm({ onSave, onCancel }: QuickAddFormProps) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [invalid, setInvalid] = useState<Array<"front" | "back">>([]);
  const [saving, setSaving] = useState(false);
  const frontRef = useRef<HTMLTextAreaElement>(null);

  const submit = async () => {
    const fields: Array<"front" | "back"> = [];
    if (!front.trim()) fields.push("front");
    if (!back.trim()) fields.push("back");
    setInvalid(fields);
    if (fields.length > 0) {
      (fields[0] === "front" ? frontRef.current : document.getElementById("card-back"))?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSave(front, back);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="quick-add-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-xl border border-charcoal-600 bg-charcoal-800 p-5">
        <h2 id="quick-add-title" className="text-lg font-semibold">New French card</h2>
        <label htmlFor="card-front" className="mt-4 block text-sm text-white/70">Mot français</label>
        <textarea ref={frontRef} autoFocus id="card-front" lang="fr" value={front} onChange={(event) => setFront(event.target.value)} className="mt-1 w-full rounded-lg bg-charcoal-900 p-3" />
        {invalid.includes("front") && <p className="mt-1 text-xs text-amber">French word is required.</p>}
        <label htmlFor="card-back" className="mt-4 block text-sm text-white/70">Explication en français</label>
        <textarea id="card-back" lang="fr" value={back} onChange={(event) => setBack(event.target.value)} className="mt-1 w-full rounded-lg bg-charcoal-900 p-3" />
        {invalid.includes("back") && <p className="mt-1 text-xs text-amber">French explanation is required.</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-white/60">Cancel</button>
          <button type="button" onClick={submit} disabled={saving} className="rounded-lg bg-emerald/15 px-4 py-2 text-emerald disabled:opacity-50">{saving ? "Saving..." : "Save card"}</button>
        </div>
      </div>
    </div>
  );
}