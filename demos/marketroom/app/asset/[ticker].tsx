import FloatingSlot, { bottomInset } from "../../components/FloatingSlot";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import LineGraph from "../lineGraph";
import { fetchMe, fetchAssetSeries, PortfolioSeriesPoint } from "../../api";
import TopBar from "./topBar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import ArticleCarousel from "./articleCarousel";
import PostCarousel from "./postCarousel";
import StartDiscussionButton from "./StartDiscussion";

export type ArticleMarker = {
  title: string;
  date: string;
  imageUrl: string;
  url?: string;
};

type AssetValue = {
  totalValue: number;
  currency: string;
};

const NVDA_ARTICLES: ArticleMarker[] = require("./NVDA_articles.json");
const AAPL_ARTICLES: ArticleMarker[] = require("./AAPL_articles.json");
const MSFT_ARTICLES: ArticleMarker[] = require("./MSFT_articles.json");

const TABS = ["1D", "1W", "1M", "3M", "1Y", "All"] as const;

export default function Portfolio() {
  const [selected, setSelected] = useState<(typeof TABS)[number]>("1D");
  const [asset, setAsset] = useState<AssetValue | null>(null);
  const [series, setSeries] = useState<PortfolioSeriesPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const { ticker } = useLocalSearchParams<{ ticker: string }>();

  // Load snapshot (static) + initial series
  useEffect(() => {
    (async () => {
      try {
        setErr(null);
        setLoading(true);

        const me = await fetchMe();
        if (!me?.id) {
          setErr("Please log in to see your portfolio.");
          return;
        }

        // Fetch series for this asset (by ticker); 1D uses last trading day when markets closed
        const hist = await fetchAssetSeries(ticker ?? "", selected);
        setSeries(hist);

        // Latest price = last point of the series (was a hard-coded placeholder)
        setAsset({
          totalValue: hist?.length ? hist[hist.length - 1].value : 0,
          currency: "USD",
        });
      } catch (e: any) {
        setErr(e?.message ?? "Failed to load asset.");
      } finally {
        setLoading(false);
      }
    })();
  }, [ticker]);

  // Refetch series when tab or ticker changes
  useEffect(() => {
    if (!ticker) return;
    (async () => {
      try {
        setErr(null);
        const hist = await fetchAssetSeries(ticker, selected);
        setSeries(hist);
      } catch (e: any) {
        setErr(e?.message ?? "Failed to load asset history.");
      }
    })();
  }, [ticker, selected]);

  const formatCurrency = (value?: number, currency?: string) => {
    if (value == null) return "-";
    const cur = currency || "USD";

    return `${cur === "USD" ? "$" : cur + " "}${value.toFixed(2)}`;
  };

  const getChangeForSeries = (points: PortfolioSeriesPoint[]) => {
    if (!points || points.length < 2) {
      return { abs: null, pct: null };
    }

    const first = points[0].value;
    const last = points[points.length - 1].value;

    // avoiding division by zero
    if (first === 0) {
      return { abs: null, pct: null };
    }

    const abs = last - first;
    const pct = (abs / first) * 100;

    return { abs, pct };
  };

  const { abs: absChange, pct: pctChange } = getChangeForSeries(series);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-secondary">
          Loading Asset…
        </Text>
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

  if (!asset) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <Text className="text-text dark:text-text-secondary">
          No asset data yet.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      className="w-screen h-screen bg-background dark:bg-background-dark"
    >
      <TopBar />
      <ScrollView
        className="h-full w-full"
        contentContainerStyle={{ paddingBottom: bottomInset({ tabBar: false, fabHeight: 55 }) }}
      >
        <View className="line-graph-and-options border-b border-border dark:border-border-dark">
          <View className="asset-info flex-row pt-6 mx-6">
            <View className="flex-col flex-1">
              <Text className="text-2xl font-semibold text-text dark:text-text-secondary">
                ${ticker}
              </Text>
              <Text className="text-3xl font-bold text-text dark:text-text-secondary pb-3">
                {formatCurrency(asset.totalValue, asset.currency)}
              </Text>
            </View>

            <View className="flex-col flex-1">
              <Text className="text-xl font-semibold text-right text-text dark:text-text-secondary">
                Last {selected}
              </Text>

              {absChange == null || pctChange == null ? (
                <Text className="text-right font-bold text-text dark:text-text-secondary">
                  — (—%)
                </Text>
              ) : (
                <Text
                  className={`text-right font-bold ${
                    absChange > 0
                      ? "text-green-600 dark:text-green-400"
                      : absChange < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-text dark:text-text-secondary"
                  }`}
                >
                  {absChange > 0 ? "+" : ""}
                  {absChange.toFixed(2)} ({pctChange > 0 ? "+" : ""}
                  {pctChange.toFixed(2)}%)
                </Text>
              )}
            </View>
          </View>

          {/* Line chart */}
          <View className="h-60 justify-center mx-6">
            <LineGraph
              data={series}
              articleMarkers={
                ticker?.toUpperCase() === "NVDA"
                  ? NVDA_ARTICLES
                  : ticker?.toUpperCase() === "AAPL"
                    ? AAPL_ARTICLES
                    : ticker?.toUpperCase() === "MSFT"
                      ? MSFT_ARTICLES
                    : undefined
              }
            />
          </View>

          {/* Time-range tabs */}
          <View className="posts-type px-2 h-16 w-full flex-row items-center justify-around border-t border-border dark:border-border-dark bg-background dark:bg-background-dark">
            {TABS.map((tab) => {
              const isSelected = selected === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setSelected(tab)}
                  className={`px-4 py-1 rounded-xl ${
                    isSelected
                      ? "bg-primary dark:bg-primary-dark"
                      : "bg-transparent"
                  }`}
                >
                  <Text
                    className={`font-serif text-lg font-semibold ${
                      isSelected
                        ? "text-text-secondary dark:text-text-secondary-dark"
                        : "text-text dark:text-text-secondary"
                    }`}
                  >
                    {tab}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View className="posts-news-section">
          <View className="w-full pl-6 pt-5 border-b border-border dark:border-border-dark">
            <Text className="text-text dark:text-text-dark font-bold text-2xl font-serif pb-2">
              News Articles
            </Text>
            <ArticleCarousel symbol={ticker}/>
          </View>
          <View className="w-full pl-6 pt-5 border-b border-border dark:border-border-dark">
            <Text className="text-text dark:text-text-dark font-bold text-2xl font-serif pb-2">
              Posts
            </Text>
            <PostCarousel symbol={ticker}/>
          </View>
        </View>
      </ScrollView>
      <FloatingSlot
        height={55}
        tabBar={false}
        nativeClassName="absolute bottom-24 -translate-x-1/2 z-50 left-[70%]"
      >
        <StartDiscussionButton ticker={ticker ?? undefined} />
      </FloatingSlot>
    </SafeAreaView>
  );
}
