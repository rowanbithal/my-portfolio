"use client";

import { useRef, useState } from "react";
import { mulberry32, PreviewFrame, usePlayback, useTicker } from "./playback";

/*
  MarketRoom: a ticker with a live price, a pixel-column sparkline that
  scrolls as new prices arrive, and discussion posts popping up beside it.
*/

const POINTS = 36;
const LEVELS = 8;

const POSTS = [
  { user: "@maya", text: "bought the dip on $NVDA" },
  { user: "AI summary", text: "chips rally after earnings beat" },
  { user: "@dev", text: "holding long term, not selling" },
  { user: "@sam", text: "anyone watching the 9pm call?" },
];

type Market = { rand: () => number; prices: number[]; open: number; ticks: number };

function createMarket(): Market {
  const rand = mulberry32(42);
  const prices: number[] = [];
  let p = 128;
  for (let i = 0; i < POINTS; i++) {
    p += (rand() - 0.42) * 1.6;
    prices.push(p);
  }
  return { rand, prices, open: 128, ticks: 0 };
}

function stepMarket(m: Market) {
  const last = m.prices[m.prices.length - 1];
  // Drift gently back towards the open so it never runs away.
  const pull = (m.open + 4 - last) * 0.05;
  m.prices = [...m.prices.slice(1), last + (m.rand() - 0.5) * 2 + pull];
  m.ticks++;
}

export function MarketRoomPreview({ active = true, className }: { active?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ref, active);
  const market = useRef<Market | null>(null);
  if (!market.current) market.current = createMarket();
  const [, setFrame] = useState(0);
  useTicker(playback.playing, 650, () => {
    stepMarket(market.current!);
    setFrame((f) => f + 1);
  });

  const m = market.current;
  const min = Math.min(...m.prices);
  const max = Math.max(...m.prices);
  const level = (p: number) => 1 + Math.round(((p - min) / (max - min || 1)) * (LEVELS - 1));
  const last = m.prices[m.prices.length - 1];
  const change = ((last - m.open) / m.open) * 100;
  const up = change >= 0;
  const post = POSTS[Math.floor(m.ticks / 5) % POSTS.length];
  const postKey = Math.floor(m.ticks / 5);

  return (
    <PreviewFrame
      frameRef={ref}
      name="marketroom · watchlist"
      label="Animated preview: a live stock price sparkline with a ticker and discussion posts appearing."
      playback={playback}
      frame={m.ticks}
      className={className}
    >
      <div className="absolute inset-0 flex flex-col gap-2 p-3">
        <div className="flex items-baseline gap-2 font-mono text-[11px] tabular-nums">
          <span className="font-semibold text-(--color-ink)">$NVDA</span>
          <span className="text-(--color-ink)">{last.toFixed(2)}</span>
          <span className={up ? "text-(--color-accent)" : "text-(--color-muted)"}>
            {up ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
          </span>
        </div>
        <div className="flex min-h-0 flex-1 items-end gap-[2px]">
          {m.prices.map((p, i) => {
            const h = level(p);
            const isLast = i === m.prices.length - 1;
            return (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col-reverse gap-[2px]">
                {Array.from({ length: LEVELS }, (_, k) => (
                  <span
                    key={k}
                    className={`min-h-0 flex-1 rounded-[1px] ${
                      k === h - 1
                        ? isLast
                          ? "bg-(--color-accent) motion-safe:animate-pulse"
                          : "bg-(--color-accent)"
                        : k < h - 1
                          ? "bg-(--color-accent)/20"
                          : "bg-(--color-faint)"
                    }`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div
        key={postKey}
        className="absolute top-2.5 right-3 max-w-[60%] rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-[10px] leading-snug shadow-[0_6px_16px_-10px_rgba(0,0,0,0.4)] motion-safe:animate-[preview-pop_320ms_ease-out]"
      >
        <span className="text-(--color-accent)">{post.user}</span>{" "}
        <span className="text-(--color-muted)">{post.text}</span>
      </div>
    </PreviewFrame>
  );
}
