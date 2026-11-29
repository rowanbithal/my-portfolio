import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Dimensions,
} from "react-native";
import { fetchMe, fetchUserNews, fetchTabNews } from "../../api";
import { Link } from "expo-router";

const { width } = Dimensions.get("window");

type MarketauxEntity = {
  symbol: string;
  name?: string;
  exchange?: string;
  exchangeLong?: string;
  country?: string;
  type?: string;
  industry?: string;
  matchScore?: number;
  sentimentScore?: number;
  article: NewsArticle;
};

type NewsArticle = {
  uuid?: string;
  title: string;
  description?: string;
  keywords?: string;
  snippet?: string;
  url: string;
  source?: string;
  imageUrl?: string;
  image_url?: string;
  publishedAt?: string;
  published_at?: string;
  language?: string;
  relevanceScore?: number;
  relevance_score?: number;
  entities?: MarketauxEntity[];
  similar?: any[];
};

// personalised endpoint items
type RankedArticle = {
  article: NewsArticle;
  importanceScore: number;
  relevanceScore: number;
  rank: number;
  explanation?: string;
};

type RawItem = NewsArticle | RankedArticle;

type ArticleCardModel = {
  id: string;
  source?: string;
  timeAgo?: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  onPressUrl: string;
  article: NewsArticle;
};

type Props = {
  mode: "personalised" | "tab";
  tab?: string; // e.g. "markets" | "economy" | "politics" | "industries" | "ai"
  industry?: string; // only used when tab === "industries"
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

export default function Articles({ mode, tab, industry }: Props) {
  const GAP = 14;
  const H_PADDING = 16;
  const SMALL_CARD_WIDTH = (width - H_PADDING * 2 - GAP) / 2;

  const [raw, setRaw] = useState<RawItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  function unwrapArticle(item: RawItem): NewsArticle | null {
    if (!item) return null;
    // Ranked shape
    if ((item as RankedArticle).article) return (item as RankedArticle).article;
    // Flat shape
    return item as NewsArticle;
  }

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setErr(null);
        setLoading(true);

        if (mode === "personalised") {
          const me = await fetchMe();
          if (!me?.id) {
            setErr("Please log in to see your personalised news.");
            setRaw([]);
            return;
          }

          const data = await fetchUserNews(me.id, 30, true);
          if (!alive) return;
          setRaw(Array.isArray(data?.items) ? data.items : []);
          return;
        }

        // mode === "tab"
        const t = (tab ?? "").trim().toLowerCase();
        if (!t) {
          setErr("Missing tab.");
          setRaw([]);
          return;
        }

        const data = await fetchTabNews(t, 30, industry, true);
        if (!alive) return;
        setRaw(Array.isArray(data) ? data : []);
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
  }, [mode, tab, industry]);

  const articles: ArticleCardModel[] = useMemo(() => {
    const sorted = [...raw].sort((a, b) => { // sort by rank
      const rankA = (a as RankedArticle).rank;
      const rankB = (b as RankedArticle).rank;
      if (typeof rankA === "number" && typeof rankB === "number") {
        return rankA - rankB;
      }
      if (typeof rankA === "number") return -1;
      if (typeof rankB === "number") return 1;
      return 0;
    });

    return sorted
      .map((item) => {
        const a = unwrapArticle(item);
        if (!a?.title || !a?.url) return null;

        const imageUrl = (a.imageUrl ?? a.image_url ?? "").trim();
        const published = a.publishedAt ?? a.published_at;

        const firstSym = a.entities?.find((e) => e?.symbol)?.symbol;
        const subtitle = firstSym ? `(${firstSym})` : undefined;

        return {
          id: a.uuid ?? a.url,
          source: a.source ?? "News",
          timeAgo: timeAgoFromIso(published),
          title: a.title ?? "",
          subtitle,
          imageUrl: imageUrl || "https://picsum.photos/800/403",
          onPressUrl: a.url,
          article: a,
        } as ArticleCardModel;
      })
      .filter(Boolean) as ArticleCardModel[];
  }, [raw]);

  const featured = articles[0];
  const rest = articles.slice(1);

  // chunk into rows of 2
  const rows: ArticleCardModel[][] = useMemo(() => {
    const out: ArticleCardModel[][] = [];
    for (let i = 0; i < rest.length; i += 2) out.push(rest.slice(i, i + 2));
    return out;
  }, [rest]);

  const FeaturedCard = ({ item }: { item: ArticleCardModel }) => (
    <Link
      asChild
      href={{
        pathname: "/news/[uuid]",
        params: { uuid: item.article.uuid ?? "" },
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark"
        style={{ marginHorizontal: H_PADDING, marginTop: 12, marginBottom: 18 }}
      >
        <Image
          source={{ uri: item.imageUrl }}
          className="w-full h-56"
          resizeMode="cover"
        />

        <View className="px-4 py-4">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-base font-semibold text-neutral-300">
              {item.source || "—"}
            </Text>
            <Text className="text-sm text-neutral-400">
              {item.timeAgo || ""}
            </Text>
          </View>

          <Text numberOfLines={3} className="text-2xl font-semibold text-white">
            {item.title}
          </Text>

          {item.subtitle ? (
            <Text className="text-base text-neutral-300 mt-2">
              {item.subtitle}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </Link>
  );

  const SmallCard = ({ item }: { item: ArticleCardModel }) => (
    <Link
      asChild
      href={{
        pathname: "/news/[uuid]",
        params: { uuid: item.article.uuid ?? "" },
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark"
        style={{ width: SMALL_CARD_WIDTH }}
      >
        <Image
          source={{ uri: item.imageUrl }}
          className="w-full h-28"
          resizeMode="cover"
        />

        <View className="px-3 py-3">
          <View className="flex-row justify-between items-center mb-1">
            <Text
              numberOfLines={1}
              className="text-sm font-semibold text-neutral-300"
            >
              {item.source || "—"}
            </Text>
            <Text className="text-xs text-neutral-400">
              {item.timeAgo || ""}
            </Text>
          </View>

          <Text
            numberOfLines={3}
            className="text-base font-semibold text-white"
          >
            {item.title}
          </Text>

          {item.subtitle ? (
            <Text className="text-sm text-neutral-300 mt-1">
              {item.subtitle}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </Link>
  );

  const renderRow = ({ item }: { item: ArticleCardModel[] }) => {
    const left = item[0];
    const right = item[1];

    return (
      <View
        style={{
          marginHorizontal: H_PADDING,
          marginBottom: 14,
          flexDirection: "row",
          gap: GAP,
        }}
      >
        <SmallCard item={left} />
        {right ? (
          <SmallCard item={right} />
        ) : (
          <View style={{ width: SMALL_CARD_WIDTH }} />
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator size="large" />
        <Text className="text-gray-600 dark:text-muted-dark mt-2">Loading news…</Text>
      </View>
    );
  }

  if (err) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark px-6">
        <Text className="text-red-500 dark:text-red-400 text-center">{err}</Text>
      </View>
    );
  }

  if (!articles.length) {
    const label =
      mode === "personalised"
        ? "No personalised articles yet."
        : "No articles for this tab yet.";

    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark px-6">
        <Text className="text-gray-500 dark:text-muted-dark text-center">{label}</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <FlatList
        data={rows}
        keyExtractor={(row, idx) => `${row[0]?.id ?? idx}-${row[1]?.id ?? "x"}`}
        renderItem={renderRow}
        ListHeaderComponent={featured ? <FeaturedCard item={featured} /> : null}
        contentContainerStyle={{ paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
