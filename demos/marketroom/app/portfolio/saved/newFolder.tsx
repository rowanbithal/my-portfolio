import { useColorScheme } from "nativewind";
import React, { useRef } from "react";
import { Text, Pressable, View, Animated, Easing } from "react-native";
import { FolderPlus } from "lucide-react-native";
import { useRouter } from "expo-router";

type Props = {
  onPress?: () => void;
  /** When true, button shows active state (e.g. modal is open) */
  active?: boolean;
};

export default function NewFolderButton({ onPress, active = false }: Props) {
  const router = useRouter();
  const { colorScheme } = useColorScheme();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push("/portfolio/saved/newFolder");
    }
  };

  // Icon colour: visible on primary (active) or primary-dark (inactive)
  const isDark = colorScheme === "dark";
  const iconColour = active
    ? (isDark ? "#242424" : "#ffffff")
    : (isDark ? "#e5e5e5" : "#353535");

  const OFFSET = 5;
  const BASE_HEIGHT = 34;

  const pressAnim = useRef(new Animated.Value(0)).current;

  const animateIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const animateOut = (cb?: () => void) => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 85,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => cb?.());
  };

  const animatedHeight = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [BASE_HEIGHT, BASE_HEIGHT + OFFSET],
  });

  const contentTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, OFFSET / 1.65],
  });

  const isActive = active;
  const bgClass = isActive
    ? "bg-primary dark:bg-primary-dark"
    : "bg-primary-dark dark:bg-primary";
  const shadowClass = isActive
    ? "bg-[#222222] dark:bg-[#cfcfcf]"
    : "bg-[#dcdcdc] dark:bg-[#1d1d1d]";

  return (
    <View style={{ height: BASE_HEIGHT + OFFSET }}>
      {/* offset copy (shadow) */}
      <View
        className={`absolute w-full rounded-xl ${shadowClass}`}
        style={{ transform: [{ translateY: OFFSET }], height: BASE_HEIGHT }}
      />
      <Pressable
        onPressIn={animateIn}
        onPressOut={() => animateOut()}
        onPress={() => animateOut(() => handlePress())}
      >
        <Animated.View
          className={`rounded-xl ${bgClass}`}
          style={{ height: animatedHeight }}
        >
          <Animated.View
            className="flex-row items-center justify-center px-4 gap-2"
            style={{
              height: BASE_HEIGHT,
              transform: [{ translateY: contentTranslateY }],
            }}
          >
            <FolderPlus size={18} color={iconColour} strokeWidth={2} />
            <Text
              className={
                isActive
                  ? "text-text-secondary dark:text-text-secondary-dark text-base font-semibold"
                  : "text-text dark:text-text-dark text-base font-semibold"
              }
            >
              New Folder
            </Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}