import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ArrowLeft, Settings } from "lucide-react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import PieChart from "../pieChart";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import {
  fetchUserProfile,
  fetchTransactions,
  fetchAllocationHistory,
  fetchMe,
  followUser,
  unfollowUser,
} from "../../api";
import type { AllocationSnapshotDto } from "../../api";
import { useColorScheme } from "nativewind";
import PostContainer from "./postContainer";
import ProfileAvatar from "../components/ProfileAvatar";
import Tabs from "../3tabs";
import type { PostType } from "../home/post";
import type { HoldingSliceInput } from "../pieChart";

type TransactionSide = "BUY" | "SELL";

type UserTransaction = {
  id: number;
  symbol: string;
  side: TransactionSide;
  quantity: number;
  pricePerUnit: number;
  executedAt: string;
};

type TabKey = "Holdings" | "Posts" | "Trades" | "Allocation history";

export default function Profile() {
  const { id: userIdParam } = useLocalSearchParams<{ id: string }>();
  const userId = userIdParam ? Number(userIdParam) : undefined;

  const [profile, setProfile] = useState<{
    id?: number;
    username?: string;
    name?: string;
    followerCount?: number;
    followingCount?: number;
    followedByCurrentUser?: boolean;
    holdings?: unknown[];
    posts?: unknown[];
    portfolioEntryMode?: string;
    holdingsPublic?: boolean;
    tradesPublic?: boolean;
  } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id?: number } | null>(null);
  const [followLoading, setFollowLoading] = useState(false);

  const [selectedTab, setSelectedTab] = useState<TabKey>("Holdings");

  const [transactions, setTransactions] = useState<UserTransaction[]>([]);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [tradesError, setTradesError] = useState<string | null>(null);
  const [allocationHistory, setAllocationHistory] = useState<AllocationSnapshotDto[]>([]);
  const [allocationHistoryLoading, setAllocationHistoryLoading] = useState(false);
  const [allocationHistoryError, setAllocationHistoryError] = useState<string | null>(null);

  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";

  const router = useRouter();

  const isOwnProfile =
    currentUser?.id != null && userId != null && currentUser.id === userId;

  // Load profile + trades + current user on mount
  useEffect(() => {
    if (!userId) return;

    (async () => {
      try {
        setProfileLoading(true);
        setProfileError(null);

        const [p, txs, me] = await Promise.all([
          fetchUserProfile(userId),
          fetchTransactions(userId),
          fetchMe(),
        ]);

        setProfile(p);
        setTransactions(txs || []);
        setCurrentUser(me ?? null);
      } catch (e: any) {
        setProfile(null);
        setTransactions([]);
        setProfileError(e?.message ?? "Failed to load profile");
      } finally {
        setProfileLoading(false);
      }
    })();
  }, [userId]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatPrice = (value: number) => {
    if (value == null) return "-";
    return `£${value.toFixed(2)}`;
  };

  const isPercentageMode = (profile?.portfolioEntryMode ?? "percentage") === "percentage";

  // Load allocation history when in percentage mode and Trades tab is selected
  useEffect(() => {
    if (!userId || !isPercentageMode) return;
    (async () => {
      try {
        setAllocationHistoryLoading(true);
        setAllocationHistoryError(null);
        const list = await fetchAllocationHistory(userId, 0, 30);
        setAllocationHistory(list);
      } catch (e: any) {
        setAllocationHistoryError(e?.message ?? "Failed to load allocation history.");
      } finally {
        setAllocationHistoryLoading(false);
      }
    })();
  }, [userId, isPercentageMode]);

  const renderAllocationHistorySection = () => {
    if (allocationHistoryLoading) {
      return (
        <View className="items-center justify-center py-6">
          <ActivityIndicator size="small" />
          <Text className="mt-2 text-text dark:text-text-dark text-sm">
            Loading allocation history…
          </Text>
        </View>
      );
    }
    if (allocationHistoryError) {
      return (
        <View className="px-6 py-4">
          <Text className="text-red-500 dark:text-red-400 text-sm">{allocationHistoryError}</Text>
        </View>
      );
    }
    if (!allocationHistory.length) {
      return (
        <View className="px-6 py-6">
          <Text className="text-text dark:text-text-dark text-base">
            No allocation updates yet. Your allocation history will appear here when you save.
          </Text>
        </View>
      );
    }
    return (
      <View className="px-6 pt-4 pb-8">
        {allocationHistory.map((snap) => {
          const dateStr = formatDate(snap.createdAt);
          const summary = snap.items
            .map((i) => `${i.symbol} ${i.allocationPercent}%`)
            .join(", ");
          return (
            <View
              key={snap.id}
              className="border-b border-border dark:border-border-dark pb-4 mb-4"
            >
              <Text className="text-xs text-gray-500 dark:text-muted-dark">{dateStr}</Text>
              <Text className="text-base text-text dark:text-text-dark mt-1">
                {summary}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderTradesSection = () => {
    const isOwnProfile =
      currentUser?.id != null && profile?.id != null && currentUser.id === profile.id;

    if (!isOwnProfile && profile && profile.tradesPublic === false) {
      return (
        <View className="px-6 py-6">
          <Text className="text-text dark:text-text-dark text-base">
            This user's trades are private.
          </Text>
        </View>
      );
    }

    if (tradesLoading) {
      return (
        <View className="items-center justify-center py-6">
          <ActivityIndicator size="small" />
          <Text className="mt-2 text-text dark:text-text-dark text-sm">
            Loading trades…
          </Text>
        </View>
      );
    }

    if (tradesError) {
      return (
        <View className="px-6 py-4">
          <Text className="text-red-500 dark:text-red-400 text-sm">{tradesError}</Text>
        </View>
      );
    }

    if (!transactions.length) {
      return (
        <View className="px-6 py-6">
          <Text className="text-text dark:text-text-dark text-base">
            You don’t have any recorded trades yet.
          </Text>
        </View>
      );
    }

    return (
      <View className="px-6 pt-4 pb-8">
        {transactions.map((tx, idx) => {
          const isBuy = tx.side === "BUY";
          const sideColor = isBuy ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400";
          const borderBottom =
            idx !== transactions.length - 1
              ? "border-b border-border dark:border-border-dark pb-4 mb-4"
              : "";

          return (
            <View
              key={tx.id ?? `${tx.symbol}-${idx}`}
              className={`flex-row justify-between items-center ${borderBottom}`}
            >
              {/* Left side: symbol + side + date */}
              <View className="flex-1">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">
                  {tx.symbol}
                </Text>
                <Text className={`${sideColor} text-sm font-semibold`}>
                  {isBuy ? "Buy" : "Sell"}
                </Text>
                <Text className="text-xs text-gray-500 dark:text-muted-dark mt-1">
                  {formatDate(tx.executedAt)}
                </Text>
              </View>

              {/* Right side: qty + price */}
              <View className="items-end">
                <Text className="text-sm text-text dark:text-text-dark">
                  {tx.quantity} shares
                </Text>
                <Text className="text-base font-semibold text-text dark:text-text-dark mt-1">
                  {formatPrice(tx.pricePerUnit)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderPostsSection = () => {
    return (
      <View className="">
        <PostContainer posts={(profile?.posts ?? []) as PostType[]} useVirtualizedList={false} />
      </View>
    );
  };

  const renderHoldingsSection = () => {
    const isOwnProfile =
      currentUser?.id != null && profile?.id != null && currentUser.id === profile.id;

    if (!isOwnProfile && profile && profile.holdingsPublic === false) {
      return (
        <View className="px-6 py-6">
          <Text className="text-text dark:text-text-dark text-base">
            This user's holdings are private.
          </Text>
        </View>
      );
    }

    return <PieChart holdings={(profile?.holdings ?? []) as HoldingSliceInput[]} />;
  };

  if (profileLoading && !profile) {
    return (
      <SafeAreaView
        edges={["top"]}
        className="bg-background dark:bg-background-dark flex-1 items-center justify-center"
      >
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-dark">
          Loading profile…
        </Text>
      </SafeAreaView>
    );
  }

  if (profileError && !profile) {
    return (
      <SafeAreaView
        edges={["top"]}
        className="bg-background dark:bg-background-dark flex-1 items-center justify-center px-6"
      >
        <Text className="text-red-500 dark:text-red-400 text-center">{profileError}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      className="bg-background dark:bg-background-dark flex-1"
    >
      <ScrollView>
        {/* Top section */}
        <View className="w-full shadow-bottom z-20">
          <View className="profile-top-bar h-15 relative flex-row items-center px-4 pb-6">
            <View className="flex-1 items-start">
              <TouchableOpacity onPress={() => router.back()}>
                <ArrowLeft size={28} color={iconColour} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <Text className="text-2xl font-medium items-center text-text dark:text-text-dark">
              {profile?.name || "Profile"}
            </Text>
            <View className="flex-1 flex-row gap-4 justify-end">
              <Link href="/settings/settings">
                <Settings size={26} color={iconColour} strokeWidth={2.5} />
              </Link>
            </View>
          </View>

          <View className="profile-hero flex-col items-center justify-center mb-6 gap-4">
            <ProfileAvatar
              userId={userId}
              size={160}
              linkHref={
                isOwnProfile ? { pathname: "/profilePage/uploadPFP" } : undefined
              }
            />

            <Text className="text-xl font-semibold text-text dark:text-text-dark ">
              @{profile?.username ?? "username"}
            </Text>

            {/* Follower / following counts - tap to open list */}
            <View className="flex-row gap-12">
              {userId != null ? (
                <Link
                  href={{ pathname: "/profilePage/followers/[id]", params: { id: String(userId) } }}
                  asChild
                >
                  <TouchableOpacity className="flex-col justify-center items-center">
                    <Text className="text-xl font-bold text-text dark:text-text-dark">
                      {profile?.followerCount ?? 0}
                    </Text>
                    <Text className="text-lg text-text dark:text-text-dark">
                      Followers
                    </Text>
                  </TouchableOpacity>
                </Link>
              ) : (
                <View className="flex-col justify-center items-center">
                  <Text className="text-xl font-bold text-text dark:text-text-dark">
                    {profile?.followerCount ?? 0}
                  </Text>
                  <Text className="text-lg text-text dark:text-text-dark">
                    Followers
                  </Text>
                </View>
              )}
              {userId != null ? (
                <Link
                  href={{ pathname: "/profilePage/following/[id]", params: { id: String(userId) } }}
                  asChild
                >
                  <TouchableOpacity className="flex-col justify-center items-center">
                    <Text className="text-xl font-bold text-text dark:text-text-dark">
                      {profile?.followingCount ?? 0}
                    </Text>
                    <Text className="text-lg text-text dark:text-text-dark">
                      Following
                    </Text>
                  </TouchableOpacity>
                </Link>
              ) : (
                <View className="flex-col justify-center items-center">
                  <Text className="text-xl font-bold text-text dark:text-text-dark">
                    {profile?.followingCount ?? 0}
                  </Text>
                  <Text className="text-lg text-text dark:text-text-dark">
                    Following
                  </Text>
                </View>
              )}
            </View>


            {/* Follow / Unfollow button: only for other users' profiles when logged in */}
            {currentUser?.id != null && userId !== undefined && currentUser.id !== userId && (
              <TouchableOpacity
                onPress={async () => {
                  if (followLoading || !profile) return;
                  const isFollowing = profile.followedByCurrentUser ?? false;
                  setFollowLoading(true);
                  try {
                    if (isFollowing) {
                      await unfollowUser(userId);
                      setProfile((prev) =>
                        prev
                          ? {
                              ...prev,
                              followedByCurrentUser: false,
                              followerCount: Math.max(0, (prev.followerCount ?? 0) - 1),
                            }
                          : prev
                      );
                    } else {
                      await followUser(userId);
                      setProfile((prev) =>
                        prev
                          ? {
                              ...prev,
                              followedByCurrentUser: true,
                              followerCount: (prev.followerCount ?? 0) + 1,
                            }
                          : prev
                      );
                    }
                  } catch {
                    // keep previous state on error
                  } finally {
                    setFollowLoading(false);
                  }
                }}
                disabled={followLoading}
                className={`w-2/5 h-14 rounded-lg items-center justify-center ${
                  profile?.followedByCurrentUser
                    ? "bg-primary-dark dark:bg-primary border border-border dark:border-border-dark"
                    : "bg-primary dark:bg-primary-dark"
                }`}
              >
                <Text
                  className={`font-bold text-xl ${
                    profile?.followedByCurrentUser
                      ? "text-text dark:text-text-dark"
                      : "text-text-dark dark:text-text"
                  }`}
                >
                  {followLoading
                    ? "..."
                    : profile?.followedByCurrentUser
                      ? "Unfollow"
                      : "Follow"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Tabs + content */}
        <View className="border-t-[0.7px] border-border dark:border-border-dark">
          <Tabs<TabKey>
            tabs={(["Holdings", "Posts", "Trades"] as const)
            }
            selected={
              selectedTab
            }
            onChange={(tab, _index) => setSelectedTab(tab as TabKey)}
          />
          {selectedTab === "Holdings" && renderHoldingsSection()}
          {selectedTab === "Posts" && renderPostsSection()}
          {(selectedTab === "Trades" || selectedTab === "Allocation history") &&
            (isPercentageMode ? renderAllocationHistorySection() : renderTradesSection())}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
