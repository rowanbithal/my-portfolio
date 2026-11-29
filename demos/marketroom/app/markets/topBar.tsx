import { useColorScheme } from "nativewind";
import { View, TextInput } from "react-native";
import { Settings, Search } from "lucide-react-native";
import { Link } from "expo-router";
import Notifications from "../notifications";
import { useEffect, useState } from "react";
import { fetchMe, fetchProfileImageUrl } from "../../api";
import ProfileAvatar from "../components/ProfileAvatar";

type Props = {
  query?: string;
  onQueryChange?: (q: string) => void;
};

export default function TopBar({ query = "", onQueryChange }: Props) {
  const [me, setMe] = useState<any>(null);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const { colorScheme } = useColorScheme();
  const iconColour =
    colorScheme === "dark" ? "#ffffff" : "#353535";

  useEffect(() => {
    (async () => {
      try {
        const localUser = await fetchMe();
        if (!localUser) {
          setMe(null);
          setProfileImage(null);
          return;
        }
        setMe(localUser);
        const profileImageUrl = await fetchProfileImageUrl(localUser.id);
        setProfileImage(profileImageUrl);
      } catch (e) {
        console.warn("Failed to load profile in topBar:", e);
      }
    })();
  }, []);

  const showSearch = onQueryChange != null;

  return (
    <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 p-4 pt-0">
      <View className="flex-row items-center justify-between h-min pb-2 gap-3">
        {/* Avatar + Search */}
        <View className="flex-row items-center flex-1 min-w-0">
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
          {showSearch && (
            <View className="flex-1 flex-row items-center rounded-2xl border border-border dark:border-border-dark bg-[#F5F5F5] dark:bg-[#1a1a1a] px-3 py-2.5 min-h-[44px]">
              <Search size={18} color="#888" />
              <TextInput
                className="flex-1 ml-2 text-base text-text dark:text-text-secondary font-trispace"
                placeholder="Search stocks, ETFs, indices…"
                placeholderTextColor="#888"
                value={query}
                onChangeText={onQueryChange}
                returnKeyType="search"
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>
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