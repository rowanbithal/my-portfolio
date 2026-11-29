import React, { useEffect, useRef } from "react";
import { View, Pressable, Animated, Easing } from "react-native";
import { Check, Plus } from "lucide-react-native";

type PlusSelectButtonProps = {
  isSelected: boolean;
  onPress: () => void;
  size?: number; // default 48 (w-12 h-12)
  offset?: number; // default 5
  className?: string;
};

export default function PlusSelectButton({
  isSelected,
  onPress,
  size = 40,
  offset = 4,
  className = "",
}: PlusSelectButtonProps) {
  // stays down when selected
  const selectAnim = useRef(new Animated.Value(isSelected ? 1 : 0)).current;
  // moves down while finger is pressing
  const pressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(selectAnim, {
      toValue: isSelected ? 1 : 0,
      duration: isSelected ? 160 : 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isSelected, selectAnim]);

  const pressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 80,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const pressOut = () => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  // combine: 0..2 (0=up, 1=selected-down OR press-down, 2=selected+press)
  const combined = Animated.add(selectAnim, pressAnim);

  const animatedHeight = combined.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [size - offset / 2, size + offset, size + offset],
  });

  const contentTranslateY = combined.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, offset / 10, offset / 1.1],
  });

  return (
    <View style={{ height: size + offset}} className={className}>
      {/* offset copy (back plate) */}
      <View
        className="absolute"
        style={{
          transform: [{ translateY: offset }],
        }}
      >
        <View
          className={
            "rounded-3xl " +
            (isSelected
              ? "bg-[#222222] dark:bg-[#cfcfcf]"
              : "bg-[#2a2a2a] dark:bg-[#1d1d1d]")
          }
          style={{ width: 15 + size + offset / 2, height: size }}
        />
      </View>

      <Pressable onPress={onPress} onPressIn={pressIn} onPressOut={pressOut}>
        <Animated.View
          className={
            "rounded-3xl items-center justify-center " +
            (isSelected ? "bg-green-600" : "bg-[#353535]")
          }
          style={{ width: 15 + size + offset / 2, height: animatedHeight }}
        >
          <Animated.View
            style={{
              width: size + offset / 2,
              height: size,
              alignItems: "center",
              justifyContent: "center",
              transform: [{ translateY: contentTranslateY }],
            }}
          >
            {isSelected ? (
              <Check size={28} color="#fff" strokeWidth={3} />
            ) : (
              <Plus size={28} color="#fff" />
            )}
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}
