import { useColorScheme } from "nativewind";
import "../global.css";
import { View, Text } from "react-native";
import { Settings } from "lucide-react-native";
import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { fetchMe } from "../api";
import ProfileAvatar from "./components/ProfileAvatar";

export default function TopBar() {
  const [me, setMe] = useState<any>(null);
  const { colorScheme } = useColorScheme();
  const iconColour =
    colorScheme === "dark" ? "#ffffff" : "#353535";

  useEffect(() => {
    (async () => {
      try {
        const localUser = await fetchMe();
        setMe(localUser ?? null);
      } catch (e) {
        console.warn("Failed to load profile in topBar:", e);
        setMe(null);
      }
    })();
  }, []);

  return (
    <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 p-4 pt-0">
      {/* Top Row */}
      <View className="flex-row items-center justify-between h-min pb-2">
        {/* Avatar + Portfolio */}
        <View className="flex-row items-center space-x-2">
          {me ? (
            <ProfileAvatar
              userId={me.id}
              size={50}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          ) : (
            <View
              style={{ width: 50, height: 50, borderRadius: 50 / 2 }}
              className="bg-primary dark:bg-primary-dark mr-3"
            />
          )}


        </View>

        {/* Icons */}
        <View className="flex-row gap-3">
          <Link href="/settings/settings">
            <Settings size={26} color={iconColour} strokeWidth={2.5} />
          </Link>
        </View>
      </View>
    </View>
  );
}