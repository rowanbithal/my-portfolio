import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { fetchMe, fetchUserNews } from "../../api";
import type { DailyDebrief as DailyDebriefType } from "../../api";

export default function DailyDebriefPage() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColour = colorScheme === "dark" ? "#ffffff" : "#353535";

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<DailyDebriefType | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setErr(null);
        setLoading(true);
        const me = await fetchMe();
        if (!me?.id) {
          setErr("Please log in to view your daily brief.");
          return;
        }
        const data = await fetchUserNews(me.id, 30, true);
        if (!alive) return;
        setDebrief(data?.dailyDebrief ?? null);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to load daily brief");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const topics = useMemo(() => {
    if (!debrief?.topics || debrief.topics.length === 0) return null;
    return debrief.topics.join(" • ");
  }, [debrief?.topics]);

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <View className="relative px-6 border-b-[0.7px] border-border dark:border-border-dark pb-3">
        <Pressable
          className="absolute left-6 top-3 z-10"
          onPress={() => router.back()}
          hitSlop={12}
        >
          <ArrowLeft size={24} color={iconColour} strokeWidth={2.5} />
        </Pressable>

        <Text className="text-text dark:text-text-dark text-center text-2xl font-medium mt-2">
          Daily Debrief
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
          <Text className="mt-2 text-text dark:text-text-secondary">
            Loading…
          </Text>
        </View>
      ) : err ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-red-500 dark:text-red-400 text-center">{err}</Text>
        </View>
      ) : (
        <ScrollView className="flex-1 px-6 pt-4">
          {topics ? (
            <Text className="mt-2 text-3xl font-serif font-semibold text-text-secondary-dark dark:text-text-secondary">
              {topics}
            </Text>
          ) : null}
          {debrief?.date ? (
            <Text className="mt-1 text-lg font-semibold text-text-secondary-dark dark:text-text-secondary">
              {debrief.date}
            </Text>
          ) : null}

          <Text className="mt-4 text-base text-text dark:text-text-secondary">
            {debrief?.summary ??
              "Here is a quick summary of today's news."}
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
