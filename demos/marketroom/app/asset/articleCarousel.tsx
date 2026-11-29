import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { fetchAssetNews } from "../../api";

const { width } = Dimensions.get("window");

export type Article = {
  id: string | number;
  source: string;
  timeAgo: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  onPressUrl?: string;
};

type Props = {
  symbol: string; // pass in "NVDA", "AAPL", etc.
  onPressArticle?: (article: Article) => void;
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

export default function ArticleCarousel({ symbol, onPressArticle }: Props) {
  const CARD_WIDTH = width * 0.65;
  const CARD_SPACING = 16;

  const [raw, setRaw] = useState<any>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const articles = await fetchAssetNews(symbol, true);
        if (!alive) return;

        setRaw(Array.isArray(articles) ? articles : []);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to load news");
        setRaw([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [symbol]);

  const articles: Article[] = useMemo(() => {
    return raw
      .filter((a) => a?.title && a?.url)
      .map((a, idx) => {
        const imageUrl = (a.imageUrl ?? a.image_url ?? "").trim();
        const published = a.publishedAt ?? a.published_at;

        return {
          id: a.url || idx,
          source: a.source ?? "",
          timeAgo: timeAgoFromIso(published),
          title: a.title ?? "",
          subtitle: symbol ? `(${symbol})` : undefined,
          imageUrl: imageUrl || "https://picsum.photos/800/403", // fallback so cards don’t break
          onPressUrl: a.url,
        };
      });
  }, [raw, symbol]);

  const renderItem = ({ item }: { item: Article }) => (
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
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-base font-semibold text-neutral-300">
            {item.source || "—"}
          </Text>
          <Text className="text-sm text-neutral-400">{item.timeAgo || ""}</Text>
        </View>

        <Text numberOfLines={2} className="text-lg font-semibold text-white mt-1">
          {item.title}
        </Text>

        {item.subtitle && (
          <Text className="text-base text-neutral-300 mt-1">
            {item.subtitle}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="w-full py-4 bg-background dark:bg-background-dark">
      {loading ? (
        <View className="px-6 flex-row items-center gap-2">
          <ActivityIndicator size="small" />
          <Text className="text-sm text-text dark:text-text-secondary">
            Loading news…
          </Text>
        </View>
      ) : null}

      {err ? (
        <View className="px-6 pb-2">
          <Text className="text-red-500 dark:text-red-400 text-sm">{err}</Text>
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