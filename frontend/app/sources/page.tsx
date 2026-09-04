import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { FRENCH_DATASET } from "../lib/dataset";

export default function SourcesPage() {
  return (
    <main className="min-h-dvh bg-charcoal-900 px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" aria-label="Retour à la collection" className="mb-8 inline-flex rounded-lg p-2 text-white/60 focus-visible:outline-2 focus-visible:outline-emerald">
          <ArrowLeft size={20} />
        </Link>
        <header className="mb-10 border-b border-charcoal-600/50 pb-8">
          <p className="text-xs font-medium uppercase text-emerald">Collection {FRENCH_DATASET.datasetVersion}</p>
          <h1 className="mt-2 text-3xl font-bold">Sources et licences</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/60">{FRENCH_DATASET.licenseNotice} {FRENCH_DATASET.modificationNotice}</p>
        </header>
        <div className="space-y-6">
          {FRENCH_DATASET.sources.map((source) => (
            <article key={source.id} className="border-b border-charcoal-600/40 pb-6">
              <h2 className="text-lg font-semibold">{source.title}</h2>
              <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-white/40">Créateur</dt><dd>{source.creator}</dd>
                <dt className="text-white/40">Instantané</dt><dd>{source.snapshotDate}</dd>
                <dt className="text-white/40">Adaptation</dt><dd>{source.modified ? "Contenu modifié" : "Contenu non modifié"}</dd>
              </dl>
              <p className="mt-4 text-sm leading-6 text-white/60">{source.attributionText}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                <a href={source.sourceUrl} rel="noreferrer" className="inline-flex items-center gap-1 text-emerald">Source originale <ExternalLink size={13} /></a>
                <a href={source.licenseUrl} rel="noreferrer" className="inline-flex items-center gap-1 text-sky">Licence CC BY-SA <ExternalLink size={13} /></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}