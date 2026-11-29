import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { fetchSavedArticles } from "../../../api";
import { Link } from "expo-router";

const { width } = Dimensions.get("window");

export type SavedArticle = {
  id?: number; // db id
  uuid: string;
  title: string;
  url: string;
  createdAt?: string;
  imageUrl?: string | null; // optional if your backend returns it later
  source?: string | null; // optional
};

export type ArticleCard = {
  id: string | number;
  uuid: string;
  source: string;
  timeAgo: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  onPressUrl?: string;
};

type Props = {
  onPressArticle?: (article: ArticleCard) => void;
};

function timeAgoFromIso(iso?: string) {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const diffMs = Date.now() - t;
  const diffMins = Math.max(0, Math.floor(diffMs / 60000));

  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

export default function SavedArticleCarousel({ onPressArticle }: Props) {
  const CARD_WIDTH = width * 0.65;
  const CARD_SPACING = 16;

  const [raw, setRaw] = useState<SavedArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    try {
      setLoading(true);
      setErr(null);
      const saved = await fetchSavedArticles();
      setRaw(Array.isArray(saved) ? saved : []);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load saved articles");
      setRaw([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSaved();
    }, [loadSaved]),
  );

  const articles: ArticleCard[] = useMemo(() => {
    return raw
      .filter((a) => a?.uuid && a?.title && a?.url)
      .map((a, idx) => {
        const img = (a.imageUrl ?? "").trim();
        const created = a.createdAt;

        return {
          id: a.uuid || a.id || idx,
          uuid: a.uuid,
          source: (a.source ?? "Source").trim() || "Source",
          timeAgo: timeAgoFromIso(created),
          title: a.title ?? "",
          subtitle: "Bookmarked",
          imageUrl: img || "https://picsum.photos/800/403",
          onPressUrl: a.url,
        };
      });
  }, [raw]);

  const renderItem = ({ item }: { item: ArticleCard }) => (
    <Link
      asChild
      href={{
        pathname: "/news/[uuid]",
        params: { uuid: item.uuid ?? "" },
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPressArticle?.(item)}
        className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark mr-4"
        style={{ width: CARD_WIDTH }}
      >
        <Image
          source={{ uri: item.imageUrl }}
          className="w-full h-16"
          resizeMode="cover"
        />

        <View className="px-4 py-3">
          <View className="flex-row justify-between items-center">
            <Text className="text-base font-semibold text-neutral-300">
              {item.source || "—"}
            </Text>
            <Text className="text-sm text-neutral-400">
              {item.timeAgo || ""}
            </Text>
          </View>

          <Text
            numberOfLines={2}
            className="text-lg font-semibold text-white mt-1"
          >
            {item.title}
          </Text>

          {item.subtitle && (
            <Text className="text-base text-neutral-300 mt-1">
              {item.subtitle}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    </Link>
  );

  return (
    <View className="w-full py-4 bg-background dark:bg-background-dark">

      {loading ? (
        <View className="px-6 flex-row items-center gap-2">
          <ActivityIndicator size="small" />
          <Text className="text-sm text-text dark:text-text-secondary">
            Loading saved…
          </Text>
        </View>
      ) : null}

      {err ? (
        <View className="px-6 pb-2">
          <Text className="text-red-500 dark:text-red-400 text-sm">{err}</Text>
        </View>
      ) : null}

      {!loading && !err && articles.length === 0 ? (
        <View className="px-6 pb-2">
          <Text className="text-text dark:text-text-secondary">
            No saved articles yet.
          </Text>
        </View>
      ) : null}

      <FlatList
        data={articles}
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
