import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { BlurView } from "expo-blur";
import { ChevronDown } from "lucide-react-native";
import { useColorScheme } from "nativewind";

type SortOption = "All Posts" | "Trending" | "Recent" | "Most Popular";

type Props = {
  selected: SortOption;
  onChange: (value: SortOption) => void;
};

const OPTIONS: SortOption[] = ["All Posts", "Trending", "Recent", "Most Popular"];

export default function Dropdown({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    // parent is relative so the dropdown can be positioned just under the button
    <View className="relative left-10">
      {/* Button */}
      <Pressable
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center"
      >
        <Text className="font-serif text-xl font-semibold text-text dark:text-text-secondary">
          {selected}
        </Text>
        <ChevronDown size={16} color={isDark ? "#e5e5e5" : "gray"} />
      </Pressable>

      {/* Dropdown menu */}
      {open && (
        <View className="absolute right-0 mt-2">
          <BlurView
            intensity={40}
            tint={isDark ? "dark" : "light"}
            className="rounded-2xl overflow-hidden border border-border/60 dark:border-border-dark/60"
          >
            {OPTIONS.map((opt, idx) => {
              const isSelected = opt === selected;
              return (
                <Pressable
                  key={opt}
                  onPress={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`px-4 py-2 min-w-[140px] flex-row items-center justify-between ${
                    isSelected
                      ? "bg-black/10 dark:bg-white/10"
                      : "bg-transparent"
                  }`}
                >
                  <Text
                    className={`text-base font-medium ${
                      isDark
                        ? "text-text-secondary"
                        : "text-text"
                    }`}
                  >
                    {opt}
                  </Text>
                  {isSelected && (
                    <View className="w-2 h-2 rounded-full bg-primary dark:bg-primary-dark" />
                  )}
                </Pressable>
              );
            })}
          </BlurView>
        </View>
      )}
    </View>
  );
}