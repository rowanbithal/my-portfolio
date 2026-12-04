"use client";

import type { JSX } from "react";
import type { Project } from "@/data/projects";
import { previewKind, type PreviewKind } from "@/lib/project-meta";
import { FirewallPreview } from "./firewall-preview";
import { HousePricesPreview } from "./house-prices-preview";
import { MarketRoomPreview } from "./marketroom-preview";
import { NoteSpacePreview } from "./notespace-preview";
import { SurvivePreview } from "./survive-preview";

/*
  Live, code-drawn previews of each project, in the pixel / mono style.
  Used by the home page's "Selected work" panel and by /projects.
  See ./playback.tsx for when they animate.
*/

type PreviewProps = { active?: boolean; className?: string };

const PREVIEWS: Record<PreviewKind, (p: PreviewProps) => JSX.Element> = {
  survive: SurvivePreview,
  marketroom: MarketRoomPreview,
  notespace: NoteSpacePreview,
  firewall: FirewallPreview,
  "house-prices": HousePricesPreview,
};

export function ProjectPreview({ project, ...props }: PreviewProps & { project: Project }) {
  const kind = previewKind(project);
  if (!kind) return null;
  const Preview = PREVIEWS[kind];
  return <Preview {...props} />;
}

export { FirewallPreview, HousePricesPreview, MarketRoomPreview, NoteSpacePreview, SurvivePreview };
