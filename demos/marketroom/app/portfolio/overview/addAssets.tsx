import { useColorScheme } from "nativewind";
import React, { useRef } from "react";
import { Text, Pressable, View, Animated, Easing } from "react-native";
import { Plus } from "lucide-react-native";
import { useRouter } from "expo-router";

type PortfolioEntryMode = "percentage" | "actual";

type Props = { entryMode?: PortfolioEntryMode };

export default function Button({ entryMode = "actual" }: Props) {
  const router = useRouter();

  const { colorScheme } = useColorScheme();
  const iconColour = colorScheme === "dark" ? "#242424" : "#ffffff";

  const OFFSET = 5;
  const BASE_HEIGHT = 50;

  const pressAnim = useRef(new Animated.Value(0)).current;

  const animateIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.cubic), // ease-in feel for press
      useNativeDriver: false, // needed because we animate height
    }).start();
  };

  const animateOut = (cb?: () => void) => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 85,
      easing: Easing.out(Easing.cubic), // ease-out release
      useNativeDriver: false,
    }).start(() => cb?.());
  };

  const animatedHeight = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [BASE_HEIGHT, BASE_HEIGHT + OFFSET],
  });

  const contentTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, OFFSET / 1.3 ],
  });

  return (
    <View className="w-52">
      {/* offset copy */}
      <View
        className="absolute w-full"
        style={{ transform: [{ translateY: OFFSET }] }}
      >
        <View
          className="rounded-2xl bg-[#101010] dark:bg-[#cfcfcf]"
          style={{ height: BASE_HEIGHT }}
        />
      </View>
      <View style={{ position: "absolute", width: "100%" }}>
        <Pressable
          onPressIn={animateIn}
          onPressOut={() => animateOut()}
          onPress={() =>
            animateOut(() =>
              router.push(
                entryMode === "percentage"
                  ? "/addAssets/allocation"
                  : "/addAssets/addAssets",
              ),
            )
          }
        >
          <Animated.View
            className="rounded-2xl dark:border-black/15 bg-primary dark:bg-primary-dark"
            style={{ height: animatedHeight }}
          >
            <Animated.View
              className="flex-row items-center justify-center px-6 gap-2 pr-8"
              style={{
                height: BASE_HEIGHT,
                transform: [{ translateY: contentTranslateY }],
              }}
            >
              <Plus size={22} color={iconColour} />
              <Text className="text-text-dark dark:text-text text-xl font-semibold">
                Add Assets
              </Text>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}