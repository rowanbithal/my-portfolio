import { useRouter } from "expo-router";
import { useMemo, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  Easing,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import type { DailyDebrief as DailyDebriefType } from "../../api";

type Props = {
  debrief?: DailyDebriefType | null;
};

export default function DailyDebrief({ debrief }: Props) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();

  const OFFSET = 7;
  const BASE_HEIGHT = 200;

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
    outputRange: [0, OFFSET / 1.3],
  });

  const topics = useMemo(() => {
    if (!debrief?.topics || debrief.topics.length === 0) return "Topics loading...";
    return debrief.topics.join(" • ");
  }, [debrief?.topics]);

  const summary =
    debrief?.shortSummary ??
    debrief?.summary ??
    "Debrief summary loading...";

  const title = debrief?.title ?? "Your Daily Debrief";
  const dateLabel = debrief?.date ?? Date.now();
  const formatBriefDate = (value?: string | number) => {
    if (value === undefined || value === null || value === "") return "";
    const d = new Date(value);
    return d.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  // Web: adjustsFontSizeToFit is unsupported and browser serif fonts are wider
  // than iOS's, so scale the headings to the card width (83vw) instead.
  const cardWidth = windowWidth * 0.83;
  const webTitleStyle =
    Platform.OS === "web" ? { fontSize: Math.min(36, cardWidth * 0.085) } : undefined;
  const webTopicsStyle =
    Platform.OS === "web" ? { fontSize: Math.min(24, cardWidth * 0.055) } : undefined;

  return (
    <View className="daily-defief items-center justify-center my-8">
      <View className="w-[83vw] ml-6" style={{ height: BASE_HEIGHT + 15 }}>
        <View
          className="absolute w-full"
          style={{ transform: [{ translateY: OFFSET }] }}
        >
          {/* The offset slab under the card. Dark mode: near-black with a hairline
              edge, so the card still reads as a raised "newspaper" sheet. */}
          <View
            className="rounded-2xl bg-[#222222] dark:bg-black dark:border dark:border-border-dark"
            style={{ height: BASE_HEIGHT }}
          />
        </View>

        <Pressable
          onPressIn={animateIn}
          onPressOut={() => animateOut()}
          onPress={() => router.push("/dailyDebrief")}
        >
          <Animated.View
            className="rounded-2xl py-4 px-3 border-b border-black/80 bg-primary dark:bg-surface-strong-dark dark:border dark:border-border-dark"
            style={{ height: animatedHeight }}
          >
            <Animated.View
              style={{
                height: BASE_HEIGHT - 30,
                transform: [{ translateY: contentTranslateY }],
              }}
            >
              <Text
                numberOfLines={1}
                style={webTitleStyle}
                className="text-text-secondary dark:text-text-dark text-4xl font-serif font-semibold px-4 pb-1"
              >
                Your Daily Debrief
              </Text>
              <Text   numberOfLines={1}
  adjustsFontSizeToFit
  minimumFontScale={0.7}
  style={webTopicsStyle}
  className="text-text-secondary dark:text-text-dark text-2xl font-serif font-semibold px-4 pb-2">
                {topics}
              </Text>
              <Text className="text-text-secondary dark:text-muted-dark text-sm font-serif font-semibold px-4">
                {summary}
              </Text>

              <View className="w-full flex-1 justify-end">
                <Text className="text-text-secondary dark:text-muted-dark text-sm font-serif font-semibold px-4">
                  {formatBriefDate(dateLabel)}
                </Text>
              </View>
            </Animated.View>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}
