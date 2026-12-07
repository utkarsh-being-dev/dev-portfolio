"use client";

import { useEffect, useRef, useState } from "react";
import { certificates, type Certificate } from "@/lib/data";
import CoverflowCarousel from "./originkit/ui/coverflow-carousel";

const RATIO = 1210 / 935; // matches the exported certificate images, so the front card is never cropped

const programs: { group: Certificate["group"]; label: string }[] = [
  { group: "ml", label: "IBM Machine Learning" },
  { group: "ai", label: "IBM AI Enterprise Workflow" },
  { group: "azure", label: "Azure AI Fundamentals" },
];

const images = certificates.map((c) => ({ srcUrl: c.image, alt: `${c.name} certificate` }));

export default function Certificates() {
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [jump, setJump] = useState<{ index: number }>();

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cert = certificates[index];
  const small = width < 640;
  const activeWidth = Math.round(Math.min(540, width * (small ? 0.84 : 0.58)));
  const activeHeight = Math.round(activeWidth / RATIO);
  const open = () => dialog.current?.showModal();

  return (
    <section id="certificates" className="border-b border-rule">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="font-display text-3xl font-semibold text-ink">Certificates</h2>
        <p className="mt-2 text-ink-dim">
          {certificates.length} certificates from IBM and Microsoft. Swipe or use the arrows, and select the front one to
          enlarge it.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {programs.map((p) => (
            <button
              key={p.group}
              type="button"
              aria-pressed={cert.group === p.group}
              onClick={() => setJump({ index: certificates.findIndex((c) => c.group === p.group) })}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                cert.group === p.group ? "border-pine bg-pine/20 text-ink" : "border-rule bg-panel text-ink-dim hover:text-ink"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div ref={stage} className="mt-6" style={{ height: activeHeight ? activeHeight + 40 : 320 }}>
          {width > 0 && (
            <CoverflowCarousel
              images={images}
              activeWidth={activeWidth}
              activeHeight={activeHeight}
              restWidth={small ? 18 : 56}
              restHeight={Math.round(activeHeight * 0.78)}
              gap={small ? 6 : 12}
              radius={1}
              arrowSize={40}
              arrowPosition={100}
              arrowColor="#F3F5F1"
              arrowBackground="#131813"
              onIndexChange={setIndex}
              onActivate={open}
              jumpTo={jump}
            />
          )}
        </div>

        <div className="mt-4 text-center" aria-live="polite">
          <p className="font-display text-lg font-medium text-ink">{cert.name}</p>
          <p className="mt-1 text-sm text-ink-dim">
            {cert.kind}, {cert.issuer}, {cert.date}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-5 text-sm">
            <button type="button" onClick={open} className="text-pine underline underline-offset-4 hover:text-pine-bright">
              View full size
            </button>
            {cert.verify ? (
              <a href={cert.verify} target="_blank" rel="noopener noreferrer" className="text-pine underline underline-offset-4 hover:text-pine-bright">
                Verify on Coursera
              </a>
            ) : (
              <span className="text-ink-dim">Certiport verification code: {cert.code}</span>
            )}
          </div>
        </div>

        {/* native dialog: sits above the 3D section transforms, and Esc closes it */}
        <dialog
          ref={dialog}
          onClick={() => dialog.current?.close()}
          aria-label={`${cert.name} certificate`}
          className="w-[min(94vw,1100px)] cursor-auto rounded-lg border border-rule bg-panel p-2 backdrop:bg-black/85"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cert.image} alt={`${cert.name} certificate`} className="mx-auto max-h-[80vh] w-auto max-w-full" />
          <button type="button" className="mt-2 w-full py-2 text-sm text-ink">
            Close
          </button>
        </dialog>
      </div>
    </section>
  );
}
