import { Stack } from "expo-router";
import {
  useFonts,
  Trispace_400Regular,
  Trispace_600SemiBold,
  Trispace_700Bold,
} from "@expo-google-fonts/trispace";
import { useEffect, useState } from "react";
import { initAuth } from "../api";
import { ActivityIndicator, View, Text } from "react-native";
import { StatusBar } from "expo-status-bar";
import "../theme/interop";
import { initColorScheme } from "../theme/colorScheme";
import { useThemeColors } from "../theme/colors";

// Resolve light / dark before the first render.
initColorScheme();

export default function Layout() {
  const [ready, setReady] = useState(false);
  const colors = useThemeColors();
  let [fontsLoaded] = useFonts({
    Trispace_400Regular,
    Trispace_600SemiBold,
    Trispace_700Bold,
  });
  
  useEffect(() => {
    (async () => {
      try {
        await initAuth(); // Restore token into mem + axios
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready || !fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator size="large" color={colors.icon} />
        <Text className="mt-2 text-text dark:text-text-dark">Loading…</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={colors.isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="home/home"
          options={{
            title: "Home",
          }}
        />
        <Stack.Screen
          name="profilePage/[id]"
          options={{
            title: "Profile",
            animation: "slide_from_right", // enter from right
            gestureEnabled: true, // allow swipe-to-go-back
          }}
        />
        <Stack.Screen
          name="post/[id]"
          options={{
            title: "Post",
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="asset/[ticker]"
          options={{
            title: "Asset",
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="settings/settings"
          options={{
            title: "Settings",
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="portfolio/saved/[folderId]"
          options={{
            title: "Folder",
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="about"
          options={{
            title: "About",
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
      </Stack>
    </>
  );
}
