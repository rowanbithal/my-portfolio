import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";

export default function AboutPage() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";

  return (
    <SafeAreaView className="bg-background dark:bg-background-dark flex-1">
      <View className="relative px-6 border-b-[0.7px] border-border dark:border-border-dark pb-3">
        <Pressable
          className="absolute left-6 top-3 z-10"
          onPress={() => router.back()}
          hitSlop={12}
        >
          <ArrowLeft size={24} color={iconColour} strokeWidth={2.5} />
        </Pressable>
        <Text className="text-text dark:text-text-dark text-center text-2xl font-medium mt-2">
          About
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingVertical: 18,
          paddingBottom: 60,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-text dark:text-text-dark text-base leading-6">
          MarketRoom is a social-first financial intelligence platform designed
          to bring together everything you need to understand the markets all in
          one place.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          Today, financial information is often scattered across multiple apps.
          You might track your portfolio in one platform, read news in another,
          and discuss ideas elsewhere. MarketRoom removes this fragmentation by
          integrating personalised news, portfolio tracking, and community
          discussion into a single, connected experience.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          The platform is built to help you move beyond simply consuming
          information. News is tailored to the assets you care about,
          discussions are linked directly to specific stocks, and your
          portfolio provides context for the insights you see. This creates a
          more meaningful and efficient way to interpret market activity and
          make informed decisions.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          MarketRoom also introduces AI-powered daily debriefs, summarising key
          developments in a clear and concise way. Instead of sifting through
          multiple articles, you can quickly understand what matters and why.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          Whether you are exploring new opportunities, tracking your
          investments, or engaging with others, MarketRoom is designed to make
          financial insight more accessible, connected, and actionable.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

