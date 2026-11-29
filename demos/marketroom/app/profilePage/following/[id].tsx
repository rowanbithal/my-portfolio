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
import { fetchFollowing, fetchMe, unfollowUser } from "../../../api";
import type { UserSummary } from "../../../api";
import ProfileAvatar from "../../components/ProfileAvatar";

export default function FollowingScreen() {
  const { id: paramId } = useLocalSearchParams<{ id: string }>();
  const profileUserId = paramId ? Number(paramId) : undefined;
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";

  const [list, setList] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [unfollowLoadingId, setUnfollowLoadingId] = useState<number | null>(null);

  const isOwnList = currentUserId != null && profileUserId === currentUserId;

  useEffect(() => {
    if (profileUserId == null || Number.isNaN(profileUserId)) return;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [users, me] = await Promise.all([
          fetchFollowing(profileUserId),
          fetchMe(),
        ]);
        setList(users);
        setCurrentUserId(me?.id ?? null);
      } catch (e: any) {
        setList([]);
        setError(e?.message ?? "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [profileUserId]);

  const handleUnfollow = async (userId: number) => {
    if (!isOwnList) return;
    setUnfollowLoadingId(userId);
    try {
      await unfollowUser(userId);
      setList((prev) => prev.filter((u) => u.id !== userId));
    } catch {
      // keep list on error
    } finally {
      setUnfollowLoadingId(null);
    }
  };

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
      {isOwnList && (
        <TouchableOpacity
          onPress={() => handleUnfollow(item.id)}
          disabled={unfollowLoadingId === item.id}
          className="px-4 py-2 rounded-lg bg-primary-dark dark:bg-primary border border-border dark:border-border-dark"
        >
          <Text className="text-sm font-semibold text-text dark:text-text-dark">
            {unfollowLoadingId === item.id ? "..." : "Unfollow"}
          </Text>
        </TouchableOpacity>
      )}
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
          Following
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
                Not following anyone yet.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
