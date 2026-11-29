import React, { useEffect, useState } from "react";
import { View, Text, Pressable, Switch, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, Link } from "expo-router";
import { ArrowLeft, ChevronRight } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import {
  fetchMe,
  fetchProfileImageUrl,
  fetchPrivacySettings,
  updatePrivacySettings,
  type PrivacySettings,
  fetchPortfolioEntryMode,
  setPortfolioEntryMode,
  invalidatePortfolioCache,
  type PortfolioEntryMode,
  logout,
} from "../../api";
import ProfileAvatar from "../components/ProfileAvatar";
import {
  setThemePreference,
  useThemePreference,
  type ThemePreference,
} from "../../theme/colorScheme";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const themePreference = useThemePreference();

  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";
  const [me, setMe] = useState<any>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [portfolioEntryMode, setPortfolioEntryModeState] =
    useState<PortfolioEntryMode>("percentage");
  const [modeSwitchLoading, setModeSwitchLoading] = useState(false);
  const [portfolioModeError, setPortfolioModeError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [localUser, privacySettings] = await Promise.all([
          fetchMe(),
          fetchPrivacySettings().catch(() => null),
        ]);
        if (!localUser) {
          setMe(null);
          setProfileImage(null);
          setPrivacy(null);
          return;
        }
        setMe(localUser);
        const [profileImageUrl, modeRes] = await Promise.all([
          fetchProfileImageUrl(localUser.id),
          fetchPortfolioEntryMode(localUser.id).catch(() => ({
            portfolioEntryMode: "percentage" as const,
          })),
        ]);
        setProfileImage(profileImageUrl);
        setPortfolioEntryModeState(
          (modeRes?.portfolioEntryMode as PortfolioEntryMode) || "percentage",
        );
        if (privacySettings) {
          setPrivacy(privacySettings);
        } else {
          setPrivacy({ holdingsPublic: false, tradesPublic: false });
        }
      } catch (e) {
        console.warn("Failed to load profile in settings:", e);
      }
    })();
  }, []);

  const isPercentageMode = portfolioEntryMode === "percentage";

  const handlePortfolioModeSwitch = async (newMode: PortfolioEntryMode) => {
    if (!me?.id || newMode === portfolioEntryMode || modeSwitchLoading) return;
    try {
      setModeSwitchLoading(true);
      setPortfolioModeError(null);
      await setPortfolioEntryMode(newMode);
      setPortfolioEntryModeState(newMode);
      await invalidatePortfolioCache(me.id);
      const modeRes = await fetchPortfolioEntryMode(me.id);
      setPortfolioEntryModeState(
        (modeRes?.portfolioEntryMode as PortfolioEntryMode) || "percentage",
      );
    } catch (e: any) {
      setPortfolioModeError(e?.message ?? "Failed to update portfolio mode.");
    } finally {
      setModeSwitchLoading(false);
    }
  };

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
          Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1 pt-3"
        contentContainerStyle={{ alignItems: "center", paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center mt-2">
          {me ? (
            <ProfileAvatar
              userId={me.id}
              size={160}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          ) : (
            <View
              style={{ width: 50, height: 50, borderRadius: 50 / 2 }}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          )}

          <Text className="mt-3 text-2xl underline font-medium text-text dark:text-text-dark">
            @{me?.username ?? "anonymous"}
          </Text>
        </View>

        <View className="mt-6">
          <Divider />

          <RowLink iconColour={iconColour} label="Privacy Policy" href="/data">
            <ChevronRight size={18} color={iconColour} />
          </RowLink>
          <Divider />
        </View>

        {/* Portfolio: percentage vs actual (same as former overview toggle) */}
        {me?.id ? (
          <View className="w-full px-6 mt-8 self-stretch">
            <View className="flex-row rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark overflow-hidden">
              <Pressable
                onPress={() => handlePortfolioModeSwitch("percentage")}
                disabled={modeSwitchLoading}
                className={`flex-1 py-2.5 items-center ${isPercentageMode ? "bg-primary dark:bg-primary-dark" : ""}`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    isPercentageMode
                      ? "text-text-secondary dark:text-text-secondary-dark"
                      : "text-text dark:text-text-dark"
                  }`}
                >
                  Percentage
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handlePortfolioModeSwitch("actual")}
                disabled={modeSwitchLoading}
                className={`flex-1 py-2.5 items-center ${!isPercentageMode ? "bg-primary dark:bg-primary-dark" : ""}`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    !isPercentageMode
                      ? "text-text-secondary dark:text-text-secondary-dark"
                      : "text-text dark:text-text-dark"
                  }`}
                >
                  Actual values
                </Text>
              </Pressable>
            </View>
            <Text className="text-xs text-text dark:text-text-secondary mt-2 text-center">
              Choose whether you enter portfolio as allocation % or shares and prices.
            </Text>
            {portfolioModeError ? (
              <Text className="text-red-500 dark:text-red-400 text-sm mt-2">{portfolioModeError}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Appearance: follow the system, or force light / dark */}
        <View className="w-full px-6 mt-8 self-stretch">
          <Text className="mb-2 text-sm font-semibold text-text dark:text-text-dark text-center">
            Appearance
          </Text>
          <View
            role="radiogroup"
            className="flex-row rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark overflow-hidden"
          >
            {THEME_OPTIONS.map(({ value, label }) => {
              const active = themePreference === value;
              return (
                <Pressable
                  key={value}
                  role="radio"
                  aria-checked={active}
                  onPress={() => setThemePreference(value)}
                  className={`flex-1 py-2.5 items-center ${active ? "bg-primary dark:bg-primary-dark" : ""}`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      active
                        ? "text-text-secondary dark:text-text-secondary-dark"
                        : "text-text dark:text-text-dark"
                    }`}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Privacy settings */}
        <View className="items-center mt-6">
          <View className="flex-row items-center justify-between w-full">
          <Switch
            value={!!privacy?.holdingsPublic}
            onValueChange={async (value) => {
              if (!privacy || privacySaving) return;
              const next = { ...privacy, holdingsPublic: value };
              setPrivacy(next);
              setPrivacySaving(true);
              setPrivacyError(null);
              try {
                const updated = await updatePrivacySettings(next);
                setPrivacy(updated);
              } catch (e: any) {
                setPrivacy(privacy);
                setPrivacyError(
                  e?.message ?? "Failed to update holdings privacy. Please try again.",
                );
              } finally {
                setPrivacySaving(false);
              }
            }}
            trackColor={{ false: isDark ? "#4a4a4a" : "#E5E5E5", true: "#4F9C68" }}
            thumbColor={isDark ? "#e5e5e5" : "#FFFFFF"}
            ios_backgroundColor={isDark ? "#4a4a4a" : "#E5E5E5"}
          />
          </View>
          <Text className="mt-2 text-sm font-semibold text-text dark:text-text-dark">
            Make holdings public
          </Text>
        </View>

        <View className="items-center mt-6">
        <View className="flex-row items-center justify-between w-full">
          <Switch
            value={!!privacy?.tradesPublic}
            onValueChange={async (value) => {
              if (!privacy || privacySaving) return;
              const next = { ...privacy, tradesPublic: value };
              setPrivacy(next);
              setPrivacySaving(true);
              setPrivacyError(null);
              try {
                const updated = await updatePrivacySettings(next);
                setPrivacy(updated);
              } catch (e: any) {
                setPrivacy(privacy);
                setPrivacyError(
                  e?.message ?? "Failed to update trades privacy. Please try again.",
                );
              } finally {
                setPrivacySaving(false);
              }
            }}
            trackColor={{ false: isDark ? "#4a4a4a" : "#E5E5E5", true: "#4F9C68" }}
            thumbColor={isDark ? "#e5e5e5" : "#FFFFFF"}
            ios_backgroundColor={isDark ? "#4a4a4a" : "#E5E5E5"}
          />
          </View>
          <Text className="mt-2 text-sm font-semibold text-text dark:text-text-dark">
            Make trades public
          </Text>
        </View>

        {privacyError ? (
          <View className="mt-3 px-6">
            <Text className="text-sm text-red-500 dark:text-red-400 text-center">{privacyError}</Text>
          </View>
        ) : null}

        <Pressable
          className="mt-10 border-y-[0.7px] border-border dark:border-border-dark items-center w-full py-4"
          onPress={async () => {
            await logout(); router.replace("/");
          }}
        >
          <Text className="text-red-600 dark:text-red-400 text-lg font-bold">Logout</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Divider() {
  return <View className="h-[0.7px] bg-border dark:bg-border-dark ml-4" />;
}

function RowLink({
  label,
  href,
  iconColour,
  children,
}: {
  label: string;
  href: string;
  iconColour: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} asChild>
      <Pressable className="mx-4 flex-row items-center justify-between py-4 px-1">
        <Text className="text-[17px] font-semibold text-text dark:text-text-secondary">
          {label}
        </Text>
        <View className="pl-3">
          {children}
        </View>
      </Pressable>
    </Link>
  );
}
