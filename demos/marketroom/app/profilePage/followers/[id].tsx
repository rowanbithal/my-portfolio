import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { useColorScheme } from "nativewind";
import { fetchFollowers } from "../../../api";
import type { UserSummary } from "../../../api";
import ProfileAvatar from "../../components/ProfileAvatar";

export default function FollowersScreen() {
  const { id: paramId } = useLocalSearchParams<{ id: string }>();
  const profileUserId = paramId ? Number(paramId) : undefined;
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";

  const [list, setList] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profileUserId == null || Number.isNaN(profileUserId)) return;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const users = await fetchFollowers(profileUserId);
        setList(users);
      } catch (e: any) {
        setList([]);
        setError(e?.message ?? "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [profileUserId]);

  const renderItem = ({ item }: { item: UserSummary }) => (
    <View className="flex-row items-center px-4 py-3 border-b border-border dark:border-border-dark">
      <ProfileAvatar userId={item.id} size={48} />
      <View className="flex-1 ml-4 flex-col justify-center">
        <Text className="text-base font-semibold text-text dark:text-text-dark">
          {item.name ?? "Unknown"}
        </Text>
        <Text className="text-sm text-text dark:text-text-dark mt-0.5">
          @{item.username}
        </Text>
      </View>
    </View>
  );

  if (loading && list.length === 0) {
    return (
      <SafeAreaView
        edges={["top"]}
        className="flex-1 bg-background dark:bg-background-dark items-center justify-center"
      >
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-dark">Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <View className="flex-row items-center h-14 px-4 border-b border-border dark:border-border-dark">
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={26} color={iconColour} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-lg font-semibold text-text dark:text-text-dark">
          Followers
        </Text>
        <View className="w-8" />
      </View>
      {error ? (
        <View className="flex-1 justify-center px-6">
          <Text className="text-center text-red-500 dark:text-red-400">{error}</Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          ListEmptyComponent={
            <View className="py-12 px-6">
              <Text className="text-center text-text-secondary dark:text-text-secondary-dark">
                No followers yet.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
