import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Easing,
  FlatList,
} from "react-native";
import { useColorScheme } from "nativewind";

type TabsProps<T extends string> = {
  tabs: readonly T[];
  selected: T;
  onChange: (tab: T, index: number) => void;

  containerClassName?: string;
  tabBaseHeight?: number; // default 34
  offset?: number; // default 5
  minGap?: number; // minimum px between tab buttons (default 8)
};

export default function Tabs<T extends string>({
  tabs,
  selected,
  onChange,
  containerClassName = "",
  tabBaseHeight = 34,
  offset = 5,
  minGap = 8,
}: TabsProps<T>) {
  // one Animated.Value per tab: 0 (up) and 1 (down)
  const selectAnims = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(
      tabs.map((t) => [t, new Animated.Value(t === selected ? 1 : 0)])
    )
  ).current;

  const tabListRef = useRef<FlatList<T> | null>(null);

  // When selected changes, animate all tabs to their new state
  useEffect(() => {
    tabs.forEach((t) => {
      const toValue = t === selected ? 1 : 0;

      Animated.timing(selectAnims[t], {
        toValue,
        duration: toValue === 1 ? 120 : 140, // down feels a touch snappier
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // animating height/translate
      }).start();
    });
  }, [selected, tabs, selectAnims]);

  useEffect(() => {
    const index = tabs.indexOf(selected);
    if (index < 0) return;

    tabListRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.5, // centers it in view
    });
  }, [selected, tabs]);

  const renderTab = ({ item: tab, index }: { item: T; index: number }) => {
    const isSelected = selected === tab;
    const anim = selectAnims[tab];

    const animatedHeight = anim.interpolate({
      inputRange: [0, 1],
      outputRange: [tabBaseHeight, tabBaseHeight + offset],
    });

    const contentTranslateY = anim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, offset / 1.65],
    });

    return (
      <View
        style={{
          height: tabBaseHeight + offset,
          marginHorizontal: minGap / 2,
        }}
      >
        {/* offset copy (shadow/back plate) */}
        <View
          className="absolute w-full"
          style={{ transform: [{ translateY: offset }] }}
        >
          <View
            className={
              "rounded-xl " +
              (isSelected
                ? "bg-[#222222] dark:bg-[#cfcfcf]"
                : "bg-[#dcdcdc] dark:bg-black")
            }
            style={{ height: tabBaseHeight }}
          />
        </View>

        <Pressable
          // onPress, not onPressIn: on web a quick tap (or click) can end before
          // react-native-web reports press-in, so the tab never changed.
          onPress={() => onChange(tab, index)}
          role="tab"
          aria-selected={isSelected}
        >
          <Animated.View
            className={`px-4 py-1 rounded-xl ${
              isSelected
                ? "bg-primary dark:bg-primary-dark"
                : "bg-primary-dark dark:bg-primary "
            }`}
            style={{ height: animatedHeight }}
          >
            <Animated.View
              style={{
                height: tabBaseHeight - offset * 1.5,
                transform: [{ translateY: contentTranslateY }],
                justifyContent: "center",
              }}
            >
              <Text
                className={`font-serif text-lg font-semibold ${
                  isSelected
                    ? "text-text-secondary dark:text-text-secondary-dark"
                    : "text-text dark:text-text-dark"
                }`}
              >
                {tab}
              </Text>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </View>
    );
  };

  return (
    <View
      className={
        "h-16 w-full flex-row items-center border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark " +
        containerClassName
      }
    >
      <FlatList
        data={tabs as T[]}
        keyExtractor={(t) => t}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-around",
          alignItems: "center",
          paddingHorizontal: 3,
        }}
        renderItem={renderTab}
        ref={tabListRef}
      />
    </View>
  );
}
