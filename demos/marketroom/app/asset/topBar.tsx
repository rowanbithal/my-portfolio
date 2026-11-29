import { useColorScheme } from "nativewind";
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
} from "react-native";
import {
  ArrowLeft,
  Bookmark,
} from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  saveAsset,
  unsaveAsset,
  fetchSavedAssets,
} from "../../api";

export default function topBar() {
    const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const { colorScheme } = useColorScheme();
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const iconColour =
    colorScheme === "dark"
      ? "#ffffff" // text-secondary-dark
      : "#353535"; // text-secondary
    
  
      useEffect(() => {
        if (!ticker) return;
    
        let alive = true;
    
        (async () => {
          try {
            const savedAssets = await fetchSavedAssets();
            if (!alive) return;
            setSaved(savedAssets.some((a) => a.ticker === ticker));
          } catch {
            // fail silently (don’t block UI)
          }
        })();
    
        return () => {
          alive = false;
        };
      }, [ticker]);
    
      // 🔹 Toggle bookmark
      const toggleSave = async () => {
        if (!ticker || loading) return;
    
        setLoading(true);
        try {
          if (saved) {
            await unsaveAsset(ticker);
            setSaved(false);
          } else {
            await saveAsset({
              ticker,
            });
            setSaved(true);
          }
        } catch (e) {
          console.error("Failed to toggle bookmark", e);
        } finally {
          setLoading(false);
        }
      };

  return (
    <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 p-4 pb-6">
      <View className="profile-top-bar h-15 relative flex-row items-center px-4">
        <View className="flex-1 items-start">
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={28} color={iconColour} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <Text className="text-2xl font-medium items-center text-text dark:text-text-dark">
          {ticker}
        </Text>
        <View className="flex-1 flex-row justify-end">
        <Pressable onPress={toggleSave} hitSlop={12}>
          {loading ? (
            <ActivityIndicator size="small" />
          ) : (
            <Bookmark
              size={26}
              strokeWidth={2.5}
              color={iconColour}
              fill={saved ? iconColour : "none"}
            />
          )}
        </Pressable>
        </View>
      </View>
    </View>
  );
}
