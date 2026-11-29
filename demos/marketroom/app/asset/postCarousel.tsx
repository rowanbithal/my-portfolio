import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { fetchTrendingPostsForAsset } from "../../api";
import ProfileAvatar from "../components/ProfileAvatar";

const { width } = Dimensions.get("window");

export type Tag = {
  id?: number;
  name: string;
};

export type PostCard = {
  id: number;
  userId?: number;
  username: string;
  name?: string;
  avatar?: string;
  createdAt: string;
  title: string;
  body?: string;
  tags?: Tag[];
  assetTags?: { symbol: string }[]; // optional if your PostDto includes them
};

type Props = {
  symbol: string;
  onPressPost?: (post: PostCard) => void;
};

export default function PostCarousel({ symbol, onPressPost }: Props) {
  const CARD_WIDTH = width * 0.65;
  const CARD_SPACING = 16;

  const [posts, setPosts] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setErr(null);

        const data = await fetchTrendingPostsForAsset(symbol, 7, true);

        const list = Array.isArray(data) ? data : (data?.content ?? []);

        if (!cancelled) setPosts(list);
      } catch (e: any) {
        if (!cancelled) {
          setErr(e?.message ?? "Failed to load posts");
          setPosts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const renderItem = ({ item }: { item: PostCard }) => {
    const timeAgo = getTimeAgo(item.createdAt);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPressPost?.(item)}
        className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark mr-4"
        style={{ width: CARD_WIDTH }}
      >
        {/* Header */}
        <View className="flex-row items-center px-4 py-3">
          <View className="mr-3">
            <ProfileAvatar
              userId={item.userId}
              size={40}
              imageUri={item.avatar}
              className="bg-neutral-700"
            />
          </View>

          <View className="flex-1">
            <Text className="text-white font-semibold">
              {item.name ?? item.username}
            </Text>
            <Text className="text-neutral-400 text-xs">{timeAgo}</Text>
          </View>
        </View>

        {/* Title + snippet */}
        <View className="px-4 pb-4">
          <Text className="text-lg font-semibold text-white mb-2">
            {item.title}
          </Text>

          {item.body ? (
            <Text numberOfLines={2} className="text-neutral-300 text-base">
              {item.body}
            </Text>
          ) : null}

          {/* Tags */}
          <View className="flex-row flex-wrap gap-2 mt-3">
            {item.tags?.map((tag) => (
              <View
                key={`${item.id}-${tag.name}`}
                className="px-2 py-1 rounded-lg bg-neutral-800"
              >
                <Text className="text-neutral-300 text-xs">{tag.name}</Text>
              </View>
            ))}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View className="w-full py-4 bg-background dark:bg-background-dark px-6">
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" />
          <Text className="text-text dark:text-text-secondary">
            Loading posts…
          </Text>
        </View>
      </View>
    );
  }

  if (err) {
    return (
      <View className="w-full py-4 bg-background dark:bg-background-dark px-6">
        <Text className="text-red-500 dark:text-red-400">{err}</Text>
      </View>
    );
  }

  if (!posts.length) {
    return (
      <View className="w-full py-4 bg-background dark:bg-background-dark px-6">
        <Text className="text-text dark:text-text-secondary">
          No popular posts for {symbol.toUpperCase()} yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="w-full py-4 bg-background dark:bg-background-dark">
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: CARD_SPACING }}
        snapToAlignment="start"
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + CARD_SPACING}
      />
    </View>
  );
}

function getTimeAgo(isoDate: string) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}