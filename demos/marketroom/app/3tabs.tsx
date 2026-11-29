import React, { useEffect, useMemo, useRef } from "react";
import { View, Text, Pressable, Animated, Easing } from "react-native";

type TabsProps<T extends string> = {
  tabs: readonly T[]; // must be length 3
  selected: T;
  onChange: (tab: T, index: number) => void;

  containerClassName?: string;
  tabBaseHeight?: number; // default 34
  offset?: number; // default 5
};

export default function Tabs<T extends string>({
  tabs,
  selected,
  onChange,
  containerClassName = "",
  tabBaseHeight = 34,
  offset = 5,
}: TabsProps<T>) {
  // Expect exactly 3 tabs
  const [t0, t1, t2] = useMemo(() => {
    const a = tabs.slice(0, 3) as T[];
    return [a[0], a[1], a[2]];
  }, [tabs]);

  // One Animated.Value per tab (0 up, 1 down)
  const selectAnims = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(
      tabs.map((t) => [t, new Animated.Value(t === selected ? 1 : 0)])
    )
  ).current;

  useEffect(() => {
    tabs.forEach((t) => {
      const toValue = t === selected ? 1 : 0;

      Animated.timing(selectAnims[t], {
        toValue,
        duration: toValue === 1 ? 120 : 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }, [selected, tabs, selectAnims]);
  

  const TabButton = ({ tab, index }: { tab: T; index: number }) => {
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
      <View style={{ height: tabBaseHeight + offset }}>
        {/* offset copy */}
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
                : "bg-primary-dark dark:bg-primary"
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

  const [leftTab, centerTab, rightTab] = tabs;

  return (
    <View
      className={
        "h-16 w-full border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark"
      }
    >
      {/* Left + Right row */}
      <View className="flex-row items-center h-full px-8">
        {/* Left tab */}
        <View>
          <TabButton tab={leftTab} index={0} />
        </View>

        {/* Spacer */}
        <View className="flex-1" />

        {/* Right tab */}
        <View>
          <TabButton tab={rightTab} index={2} />
        </View>
      </View>

      {/* Absolutely centered tab. box-none so this full-width overlay doesn't
          swallow presses meant for the left and right tabs underneath. */}
      <View
        className="absolute inset-0 items-center justify-center"
        pointerEvents="box-none"
      >
        <View>
          <TabButton tab={centerTab} index={1} />
        </View>
      </View>
    </View>
  );
}
