"use client";

/*
  The /fde hero's right-hand visual: the essay's argument in one card. The
  pixel grid cycles consultant → product engineer → forward-deployed (the
  first three chapters' scenes), and a small spectrum under it marks where
  each one sits. Decorative (the essay says it all in words), so the card
  is aria-hidden. Reduced motion: it holds on the forward-deployed scene.
*/
import { useEffect, useState } from "react";
import { CHAPTERS, type Scene } from "./copy";
import { SCENE_LABEL, SceneGrid } from "./scene-grid";

const CYCLE: { scene: Scene; at: number }[] = [
  { scene: "consultant", at: 6 },
  { scene: "product", at: 94 },
  { scene: "fde", at: 50 },
];

const caption = (scene: Scene) => CHAPTERS.find((c) => c.scene === scene)?.caption ?? "";

export function HeroDiagram() {
  const [i, setI] = useState(2);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setI(0);
    const t = setInterval(() => setI((n) => (n + 1) % CYCLE.length), 2800);
    return () => clearInterval(t);
  }, []);

  const { scene, at } = CYCLE[i];

  return (
    <div aria-hidden className="rounded-lg border border-line bg-(--color-surface) p-5">
      <p className="font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">{SCENE_LABEL[scene]}</p>
      <SceneGrid scene={scene} className="mt-4 gap-1" />
      <p className="mt-4 min-h-[2.5em] text-sm leading-relaxed text-(--color-muted)">{caption(scene)}</p>
      {/* Mini spectrum: consulting at one end, product at the other, the
          forward-deployed zone in the middle; the marker shows the scene. */}
      <div className="mt-4">
        <div className="relative h-1.5 rounded-sm bg-(--color-line)">
          <span className="absolute inset-y-0 left-[38%] w-[24%] rounded-sm bg-(--color-accent)/35" />
          <span
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border-2 border-(--color-accent) bg-(--color-surface) transition-[left] duration-700 ease-out motion-reduce:transition-none"
            style={{ left: `${at}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between font-mono text-[11px] text-(--color-muted)">
          <span>Consulting</span>
          <span className="text-(--color-accent)">FDE</span>
          <span>Product</span>
        </div>
      </div>
    </div>
  );
}
