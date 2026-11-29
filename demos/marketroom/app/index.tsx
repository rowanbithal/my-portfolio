import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";
import LoginSheet from "./login/loginSheet";
import { fetchMe, fetchUserNews, login, MOCK_MODE } from "../api";
import { useThemeColors } from "../theme/colors";

import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

const { width, height } = Dimensions.get("window");

function GridBackground({
  touch,
  touchOpacity,
}: {
  touch: Animated.ValueXY;
  touchOpacity: Animated.Value;
}) {
  const H_STEP = 44;
  const V_STEP = 44;
  const { isDark } = useThemeColors();
  // The vignettes fade the grid into the page background.
  const bg = isDark ? "20,20,20" : "255,255,255";
  const solid = `rgba(${bg},1)`;
  const clear = `rgba(${bg},0)`;
  const spot = isDark ? "#141414" : "#ffffff";

  const hLines = useMemo(() => {
    const n = Math.ceil(height / H_STEP);
    return Array.from({ length: n }, (_, i) => i);
  }, []);

  const vLines = useMemo(() => {
    const n = Math.ceil(width / V_STEP);
    return Array.from({ length: n }, (_, i) => i);
  }, []);

  const R = 80; // spotlight radius

  // spotlight position (top left of the circle)
  const spotX = Animated.subtract(touch.x, R);
  const spotY = Animated.subtract(touch.y, R);

  // translate thick grid back so it aligns with the base grid
  const innerGridX = Animated.add(Animated.multiply(touch.x, -1), R);
  const innerGridY = Animated.add(Animated.multiply(touch.y, -1), R);

  return (
    <View pointerEvents="none" className="absolute inset-0">
      {/* base */}
      <View className="absolute inset-0 bg-background dark:bg-background-dark" />

      {/* base thin grid */}
      <View className="absolute inset-0 opacity-[0.14]">
        {hLines.map((i) => (
          <View
            key={`h-${i}`}
            style={{ top: i * H_STEP }}
            className="absolute left-0 right-0 h-[1.4px] bg-black/70 dark:bg-white/60"
          />
        ))}
        {vLines.map((i) => (
          <View
            key={`v-${i}`}
            style={{ left: i * V_STEP }}
            className="absolute top-0 bottom-0 w-[1.4px] bg-black/70 dark:bg-white/60"
          />
        ))}
      </View>

      {/* thick grid spotlight */}
      <Animated.View
        style={{
          position: "absolute",
          width: R * 2,
          height: R * 2,
          borderRadius: R,
          overflow: "hidden",
          opacity: touchOpacity,
          transform: [{ translateX: spotX }, { translateY: spotY }],
        }}
      >
        {/* Radial gradient around user's touch on grid */}
        <Svg width={R * 2} height={R * 2} style={{ zIndex: 1 }}>
          <Defs>
            <RadialGradient id="spot" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={spot} stopOpacity={0} />
              <Stop offset="30%" stopColor={spot} stopOpacity={0.05} />
              <Stop offset="70%" stopColor={spot} stopOpacity={0.1} />
              <Stop offset="88%" stopColor={spot} stopOpacity={0.6} />
              <Stop offset="100%" stopColor={spot} stopOpacity={0.85} />
            </RadialGradient>
          </Defs>

          <Rect x="0" y="0" width={R * 2} height={R * 2} fill="url(#spot)" />
        </Svg>
        {/* thick grid aligned to screen */}
        <Animated.View
          style={{
            position: "absolute",
            width,
            height,
            transform: [{ translateX: innerGridX }, { translateY: innerGridY }],
          }}
        >
          {/* thicker/darker lines */}
          <View className="absolute inset-0 opacity-[0.3]">
            {hLines.map((i) => (
              <View
                key={`th-h-${i}`}
                style={{ top: i * H_STEP, height: 2 }}
                className="absolute left-0 right-0 bg-[#001926] dark:bg-[#cfe6f5]"
              />
            ))}
            {vLines.map((i) => (
              <View
                key={`th-v-${i}`}
                style={{ left: i * V_STEP, width: 2 }}
                className="absolute top-0 bottom-0 bg-[#001926] dark:bg-[#cfe6f5]"
              />
            ))}
          </View>
        </Animated.View>
      </Animated.View>

      {/* your existing vignette gradients (keep as-is) */}
      {/* Top */}
      <LinearGradient
        colors={[solid, clear]}
        start={{ x: 0, y: 0.45 }}
        end={{ x: 0, y: 1 }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 320 }}
      />
      {/* Bottom */}
      <LinearGradient
        colors={[clear, solid]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 360,
        }}
      />
      {/* Left */}
      <LinearGradient
        colors={[solid, clear]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 0 }}
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 80 }}
      />
      {/* Right */}
      <LinearGradient
        colors={[clear, solid]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.5, y: 0 }}
        style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 80 }}
      />
    </View>
  );
}

function OffsetButton({
  label,
  onPress,
  variant = "blue",
}: {
  label: string;
  onPress: () => void;
  variant?: "blue" | "dark";
}) {
  const OFFSET = 6;
  const BASE_HEIGHT = 50;

  const anim = useRef(new Animated.Value(0)).current;

  const animateIn = () => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // height
    }).start();
  };

  const animateOut = (cb?: () => void) => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => cb?.());
  };

  const animatedHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [BASE_HEIGHT, BASE_HEIGHT + OFFSET],
  });

  const contentTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, OFFSET / 20],
  });

  const isBlue = variant === "blue";
  const { isDark } = useThemeColors();

  return (
    <View style={{ height: BASE_HEIGHT + OFFSET }} className="flex-1">
      {/* offset plate */}
      <View
        className="absolute w-full"
        style={{ transform: [{ translateY: OFFSET }] }}
      >
        <View
          className="rounded-2xl"
          style={{
            height: BASE_HEIGHT,
            backgroundColor: isBlue ? "#2A2A2A" : isDark ? "#000000" : "#111111",
          }}
        />
      </View>

      <Pressable
        onPressIn={animateIn}
        onPressOut={() => animateOut()}
        onPress={() => animateOut(onPress)}
      >
        <Animated.View
          className="rounded-2xl border border-black/70 dark:border-white/25"
          style={{
            height: animatedHeight,
            backgroundColor: isBlue ? "#3B66D9" : isDark ? "#3a3a3a" : "#2A2A2A",
          }}
        >
          <Animated.View
            className="flex-1 items-center justify-center"
            style={{ transform: [{ translateY: contentTranslateY }] }}
          >
            <Text className="text-white text-xl font-semibold">{label}</Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default function Header() {
  const [user, setUser] = useState<any>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [ready, setReady] = useState(false);

  const router = useRouter();
  const touch = useRef(new Animated.ValueXY({ x: -200, y: -200 })).current;
  const touchOpacity = useRef(new Animated.Value(0)).current;

  const onTouchStart = (e: any) => {
    const { locationX, locationY } = e.nativeEvent;
    touch.setValue({ x: locationX, y: locationY });

    Animated.timing(touchOpacity, {
      toValue: 1,
      duration: 120,
      useNativeDriver: true,
    }).start();
  };

  const onTouchMove = (e: any) => {
    const { locationX, locationY } = e.nativeEvent;
    touch.setValue({ x: locationX, y: locationY });
  };

  const onTouchEnd = () => {
    Animated.timing(touchOpacity, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  // Restore session
  useEffect(() => {
    (async () => {
      try {
        const me = await fetchMe();
        if (me) {
          setUser(me);
          fetchUserNews(me.id, 30, true);
        }
      } catch {
        setUser(null);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Redirect when logged in
  useEffect(() => {
    if (ready && user) router.replace("./home/home");
  }, [ready, user, router]);

  const handleSubmitLogin = async (email: string, password: string) => {
    const me = await login(email, password);
    fetchUserNews(me.id, 30, true);
    setUser(me);
  };

  if (!ready) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <Text className="text-text dark:text-text-dark">Loading…</Text>
      </SafeAreaView>
    );
  }

  if (user) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <Text className="text-text dark:text-text-dark">Loading your feed…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <GridBackground touch={touch} touchOpacity={touchOpacity} />

      {/* Center content */}
      <View
        className="flex-1 items-center justify-center px-8 pb-10"
        style={{ ...StyleSheet.absoluteFillObject }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <Text className="text-5xl font-extrabold text-[#353535] dark:text-text-dark mb-5 text-center tracking-widest">
          MarketRoom
        </Text>

        <Text className="text-lg text-[#606060] dark:text-[#c8c8c8] font-semibold text-center leading-6 mb-10 tracking-wide">
          Find live and personalised insights into{"\n"}
          financial markets while sparking{"\n"}
          discussion.
        </Text>

        {MOCK_MODE && (
          <Text className="text-sm text-[#6b6b6b] dark:text-muted-dark text-center leading-5 mb-8 -mt-4">
            Demo mode: sample data, no real accounts.{"\n"}
            Log in with any email and password.
          </Text>
        )}

        <View className="w-full flex-row gap-8 px-3">
          <OffsetButton
            label="Login"
            variant="blue"
            onPress={() => setShowLogin(true)}
          />
          <OffsetButton
            label="Sign up"
            variant="dark"
            onPress={() => router.push("/signup/signup")}
          />
        </View>
      </View>

      {/* Bottom About */}
      <View className="absolute bottom-10 left-1/2 -translate-x-1/2 items-center">
        <Pressable onPress={() => router.push("/about")}>
          <Text className="text-lg font-semibold text-[#6b6b6b] dark:text-muted-dark">About</Text>
        </Pressable>
      </View>

      <LoginSheet
        visible={showLogin}
        onClose={() => setShowLogin(false)}
        onSubmit={handleSubmitLogin}
      />
    </SafeAreaView>
  );
}
