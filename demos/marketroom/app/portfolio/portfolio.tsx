import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import TopBar from "../topBar";
import NavBar from "../navBar";
import Overview from "./overview/overview";
import Assets from "./assets/assets";
import Saved from "./saved/saved";
import { Pressable, View, Text } from "react-native";
import React from "react";
import Tabs from "../3tabs";

const POST_TABS = ["Assets", "Overview", "Saved"] as const;
type PostTab = (typeof POST_TABS)[number];

export default function Portfolio() {
  const [selected, setSelected] = useState<PostTab>(POST_TABS[1]);

  return (
    <SafeAreaView className="w-screen h-screen bg-background dark:bg-background-dark">
      <TopBar />
      <View className="posts-type px-2 h-16 w-full flex-row items-center justify-around border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark">
        <Tabs<PostTab>
          tabs={POST_TABS}
          selected={selected}
          onChange={setSelected}
        />
      </View>

      {selected === "Overview" && <Overview />}
      {selected === "Assets" && <Assets />}
      {selected === "Saved" && <Saved />}
      <NavBar />
    </SafeAreaView>
  );
}
