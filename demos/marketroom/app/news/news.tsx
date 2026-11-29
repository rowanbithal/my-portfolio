import TopBar from "../topBar";
import Articles from "./articles";
import NavBar from "../navBar";
import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import Tabs from "../tabsEvenlySpread";

export default function Header() {
  const POST_TABS = [
    "Personalised",
    "Markets",
    "AI",
    "Economy",
    "Technology",
  ] as const;

  type PostTab = (typeof POST_TABS)[number];
  const [selected, setSelected] = React.useState<PostTab>("Personalised");

  // Map your UI tabs to backend tab values
  const tabToBackend = (tab: PostTab) => {
    switch (tab) {
      case "Personalised":
        return { kind: "personalised" as const };

      case "Markets":
        return { kind: "tab" as const, tab: "markets" };

      case "Economy":
        return { kind: "tab" as const, tab: "economy" };

      case "Politics":
        return { kind: "tab" as const, tab: "politics" };

      case "AI":
        return { kind: "tab" as const, tab: "ai" };

      // If your backend requires an industry for industries tab:
      case "Technology":
        return { kind: "tab" as const, tab: "industries", industry: "Technology" };

      // "Sectors" is ambiguous unless you implement a sector picker.
      // For now: treat it as industries with a default, or change it to open a sector picker UI.
      case "Sectors":
        return { kind: "tab" as const, tab: "industries", industry: "Finance" };
    }
  };

  const feed = tabToBackend(selected);

  return (
    <SafeAreaView className="w-screen h-screen bg-background dark:bg-background-dark">
      <TopBar />
      <Tabs<PostTab> tabs={POST_TABS} selected={selected} onChange={setSelected} minGap={14} />

      {/* pass tab selection down */}
      <Articles
        mode={feed.kind}
        tab={feed.kind === "tab" ? feed.tab : undefined}
        industry={feed.kind === "tab" ? (feed as any).industry : undefined}
      />

      <NavBar />
    </SafeAreaView>
  );
}