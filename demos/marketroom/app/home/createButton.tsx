import FloatingSlot from "../../components/FloatingSlot";
import { useColorScheme } from "nativewind";
import React, { useRef } from "react";
import { Text, Pressable, View, Animated, Easing } from "react-native";
import { Plus } from "lucide-react-native";
import { useRouter } from "expo-router";

// 64px pill + 5px pressed offset.
export const CREATE_BUTTON_HEIGHT = 69;

export default function Button() {
  const router = useRouter();

  const { colorScheme } = useColorScheme();
  const iconColour = colorScheme === "dark" ? "#242424" : "#ffffff";

  const OFFSET = 5;
  const BASE_HEIGHT = 55;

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
    <FloatingSlot
      height={CREATE_BUTTON_HEIGHT}
      nativeClassName="absolute w-24 z-50 bottom-48 left-3/4"
    >
    <View className="w-24" style={{ height: CREATE_BUTTON_HEIGHT }}>
      {/* offset copy */}
      <View
        className="absolute h-16 w-full bg-[#222222] dark:bg-[#cfcfcf] rounded-full"
        style={{ transform: [{ translateY: OFFSET }] }}
      >
      </View>
      <View style={{ position: "absolute", width: "100%" }}>
      <Pressable
        onPressIn={animateIn}
        onPressOut={() => animateOut()}
        onPress={() => animateOut(() => router.push("/create/create"))}
      >
        <Animated.View
          className="rounded-full bg-primary dark:bg-primary-dark h-16"
          style={{ height: animatedHeight }}
        >
          <Animated.View
            className="flex-row items-center justify-center h-16"
            style={{
              transform: [{ translateY: contentTranslateY }],
            }}
          >
            <Plus size={36} color={iconColour} strokeWidth={2.5} />
          </Animated.View>
        </Animated.View>
      </Pressable>
      </View>
    </View>
    </FloatingSlot>
  );
}