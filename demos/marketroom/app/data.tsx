import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useColorScheme } from "nativewind";

export default function DataPrivacyStatementPage() {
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
          Privacy Policy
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
          We take your privacy seriously and are committed to keeping your data
          safe.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          We only collect the information needed to provide the app’s core features,
          such as personalising your news feed, managing your portfolio, and
          enabling discussions. Your data is never sold or shared with third
          parties for marketing purposes.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          Your account is protected using secure authentication. Passwords are
          never stored in plain text - they are encrypted before being stored.
          We use secure login tokens (JWT) so you can stay signed in without
          exposing sensitive information.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          All data sent between your device and our servers is encrypted using
          HTTPS, helping protect it from unauthorised access. Your information is
          stored securely and can only be accessed through authorised parts of
          the system.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          When we use external services (such as financial data or AI features),
          we only send the minimum information required, and we do not share
          personal details.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          You are always in control of your data. The system is designed so that
          you can only access and manage your own information.
        </Text>

        <View className="h-4" />

        <Text className="text-text dark:text-text-dark text-base leading-6">
          We continuously work to improve security and protect your privacy as the
          platform evolves.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

