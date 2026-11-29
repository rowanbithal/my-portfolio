import { ScrollView, FlatList, View, Text } from "react-native";
import React, { useRef, useState } from "react";
import Post from "./post";
import { Check, ChevronDown, Search } from "lucide-react-native";
import TopBar from "../topBar";
import NavBar from "../navBar";
import { SafeAreaView } from "react-native-safe-area-context";
import CreateButton from "./createButton";
import { useColorScheme } from "nativewind";
import { BlurView } from "expo-blur";
import PostContainer from "./postContainer";

export default function Home() {
  const [showSortMenu, setShowSortMenu] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <SafeAreaView className="w-screen h-screen bg-background dark:bg-background-dark">
      <TopBar />
      <View className="flex-1 bg-background dark:bg-background-dark">
        <PostContainer />
      </View>
      <CreateButton />
      <NavBar />
    </SafeAreaView>
  );
}
