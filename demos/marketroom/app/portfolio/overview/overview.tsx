import FloatingSlot, { bottomInset } from "../../../components/FloatingSlot";

// Add Assets button: 50px face + 5px pressed offset.
const ADD_BUTTON_HEIGHT = 55;
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, View, Text, ActivityIndicator } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import LineGraph from "../../lineGraph";
import {
  fetchMe,
  fetchSavedAssets,
  fetchPortfolioSeries,
  fetchPortfolioSummary,
  fetchPortfolioEntryMode,
  PortfolioSeriesPoint,
  PortfolioSummaryItem,
  SavedAsset,
  type PortfolioEntryMode,
} from "../../../api";
import AddButton from "./addAssets";
import Tabs from "../../tabsEvenlySpread";
import SavedArticles from "./savedArticles";
import { Link } from "expo-router";

type Position = {
  symbol: string;
  assetName?: string;
  quantity: number | null;
  price: number;
  value: number;
  allocationPercent?: number | null;
};

type PortfolioValue = {
  totalValue: number;
  currency: string;
  positions?: Position[];
};

const POST_TABS = ["1D", "1W", "1M", "3M", "1Y", "All"] as const;
type PostTab = (typeof POST_TABS)[number];

export default function Portfolio() {
  const [selected, setSelected] = useState<PostTab>(POST_TABS[0]);
  const [portfolio, setPortfolio] = useState<PortfolioValue | null>(null);
  const [series, setSeries] = useState<PortfolioSeriesPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<SavedAsset[]>([]);
  const [watchlistErr, setWatchlistErr] = useState<string | null>(null);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [portfolioEntryMode, setPortfolioEntryModeState] =
    useState<PortfolioEntryMode>("percentage");
  const [seriesLoading, setSeriesLoading] = useState(false);
  const skipNextSeriesTabFetch = useRef(true);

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

        const [modeRes, hist, summary] = await Promise.all([
          fetchPortfolioEntryMode(me.id),
          fetchPortfolioSeries(me.id, selected),
          fetchPortfolioSummary(me.id),
        ]);
        setSeries(hist);
        setPortfolioEntryModeState(
          (modeRes?.portfolioEntryMode as PortfolioEntryMode) || "percentage",
        );

        const items = Array.isArray(summary) ? summary : [];
        const isPercentage = (modeRes?.portfolioEntryMode ?? "percentage") === "percentage";
        const totalValue = items.reduce((sum, i) => sum + (i.totalValue ?? 0), 0);
        const currency = items[0]?.currency ?? "USD";
        const positions: Position[] = items.map((i: PortfolioSummaryItem) => ({
          symbol: i.symbol,
          assetName: i.assetName ?? undefined,
          quantity: i.quantity ?? null,
          price: i.price,
          value: i.totalValue,
          allocationPercent: i.allocationPercent ?? null,
        }));
        setPortfolio({ totalValue, currency, positions });
      } catch (e: any) {
        setErr(e?.message ?? "Failed to load portfolio.");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // only on mount

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setWatchlistErr(null);
        setWatchlistLoading(true);
        const list = await fetchSavedAssets();
        if (!alive) return;
        setWatchlist(Array.isArray(list) ? list : []);
      } catch (e: any) {
        if (!alive) return;
        setWatchlistErr(e?.message ?? "Failed to load watchlist.");
      } finally {
        if (alive) setWatchlistLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Refetch ONLY the series when the user changes time-range tab (mount load is handled above)
  useEffect(() => {
    if (skipNextSeriesTabFetch.current) {
      skipNextSeriesTabFetch.current = false;
      return;
    }

    let alive = true;
    (async () => {
      try {
        setErr(null);
        setSeriesLoading(true);

        const me = await fetchMe();
        if (!me?.id) {
          if (alive) setErr("Please log in to see your portfolio.");
          return;
        }

        const hist = await fetchPortfolioSeries(me.id, selected);
        if (alive) setSeries(hist);
      } catch (e: any) {
        if (alive) setErr(e?.message ?? "Failed to load portfolio history.");
      } finally {
        if (alive) setSeriesLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [selected]);

  // Refetch series, summary, mode, and watchlist when screen gains focus (e.g. after adding an asset)
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const me = await fetchMe();
          if (!me?.id || !alive) return;
          const [modeRes, hist, summary, list] = await Promise.all([
            fetchPortfolioEntryMode(me.id),
            fetchPortfolioSeries(me.id, selected),
            fetchPortfolioSummary(me.id),
            fetchSavedAssets(),
          ]);
          if (!alive) return;
          setPortfolioEntryModeState(
            (modeRes?.portfolioEntryMode as PortfolioEntryMode) || "percentage",
          );
          setSeries(hist);
          setWatchlist(Array.isArray(list) ? list : []);

          const items = Array.isArray(summary) ? summary : [];
          const totalValue = items.reduce((sum, i) => sum + (i.totalValue ?? 0), 0);
          const currency = items[0]?.currency ?? "USD";
          const positions: Position[] = items.map((i: PortfolioSummaryItem) => ({
            symbol: i.symbol,
            assetName: i.assetName ?? undefined,
            quantity: i.quantity ?? null,
            price: i.price,
            value: i.totalValue,
            allocationPercent: i.allocationPercent ?? null,
          }));
          setPortfolio({ totalValue, currency, positions });
        } catch (e: any) {
          if (alive) setErr(e?.message ?? "Failed to load portfolio.");
        }
      })();
      return () => {
        alive = false;
      };
    }, [selected]),
  );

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

    // avoid division by zero
    if (first === 0) {
      return { abs: null, pct: null };
    }

    const abs = last - first;
    const pct = (abs / first) * 100;

    return { abs, pct };
  };

  const { abs: absChange, pct: pctChange } = getChangeForSeries(series);
  const isPercentageMode = portfolioEntryMode === "percentage";
  const showSeriesChange =
    !seriesLoading && absChange != null && pctChange != null;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-secondary">
          Loading portfolio…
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

  if (!portfolio) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <Text className="text-text dark:text-text-secondary">
          No portfolio data yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView contentContainerStyle={{ paddingBottom: bottomInset({ fabHeight: ADD_BUTTON_HEIGHT }) }}>
        {/* Header + value card */}
        <View className="bg-background dark:bg-background-dark border-border dark:border-border-dark">
          <View className="flex-row pt-4 mx-6">
            <View className="flex-col flex-1">
              <Text className="text-2xl font-semibold text-text dark:text-text-secondary">
                {isPercentageMode ? "Portfolio Allocation" : "Portfolio Value"}
              </Text>
              {isPercentageMode ? (
                <Text className="text-base text-text dark:text-text-secondary pb-3">
                  Allocation by weight
                </Text>
              ) : (
                <Text className="text-3xl font-bold text-text dark:text-text-secondary pb-3">
                  {formatCurrency(portfolio.totalValue, portfolio.currency)}
                </Text>
              )}
            </View>

            <View className="flex-col flex-1">
              <Text className="text-xl font-semibold text-right text-text dark:text-text-secondary">
                Last {selected}
              </Text>

              {seriesLoading ? (
                <View className="flex-row items-center justify-end gap-2 py-1">
                  <ActivityIndicator size="small" />
                  <Text className="text-right text-sm text-text dark:text-text-secondary">
                    Updating…
                  </Text>
                </View>
              ) : !showSeriesChange ? (
                <Text className="text-right font-bold text-text dark:text-text-secondary">
                  — (—%)
                </Text>
              ) : (
                <Text
                  className={`text-right font-bold ${
                    pctChange! > 0
                      ? "text-green-600 dark:text-green-400"
                      : pctChange! < 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-text dark:text-text-secondary"
                  }`}
                >
                  {isPercentageMode
                    ? `${pctChange! > 0 ? "+" : ""}${pctChange!.toFixed(2)}%`
                    : `${absChange! > 0 ? "+" : ""}${absChange!.toFixed(2)} (${pctChange! > 0 ? "+" : ""}${pctChange!.toFixed(2)}%)`}
                </Text>
              )}
            </View>
          </View>

          {/* Line chart — hide previous range while fetching a new one */}
          <View className="h-60 justify-center mx-6">
            {seriesLoading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" />
                <Text className="mt-2 text-sm text-text dark:text-text-secondary">
                  Loading chart…
                </Text>
              </View>
            ) : (
              <LineGraph data={series} />
            )}
          </View>

          {/* Time-range tabs */}
          <View className="mt-3 border-t-[0.7px] border-border dark:border-border-dark">
            <Tabs<PostTab>
              tabs={POST_TABS}
              selected={selected}
              onChange={setSelected}
            />
          </View>
        </View>
        <SavedArticles />

        {/* Watchlist */}
        <View className="px-6">
          <Text className="text-2xl font-semibold text-text dark:text-text-secondary">
            Watchlist
          </Text>

          {watchlistLoading ? (
            <View className="py-4">
              <ActivityIndicator size="small" />
            </View>
          ) : null}

          {watchlistErr ? (
            <Text className="text-red-500 dark:text-red-400 text-sm mt-2">{watchlistErr}</Text>
          ) : null}

          {!watchlistLoading && !watchlistErr && watchlist.length === 0 ? (
            <Text className="text-text dark:text-text-secondary mt-2">
              No assets in your watchlist yet.
            </Text>
          ) : null}

          <View className="flex-row flex-wrap gap-3 mt-3">
            {watchlist.map((item) => (
              <Link
                key={item.ticker}
                href={{
                  pathname: "/asset/[ticker]",
                  params: { ticker: item.ticker },
                }}
              >
                <View className="px-3 py-2 rounded-xl bg-[#EFEFEF] dark:bg-surface-strong-dark">
                  <Text className="text-text dark:text-text-secondary font-medium">
                    {item.ticker}
                  </Text>
                </View>
              </Link>
            ))}
          </View>
        </View>
      </ScrollView>
      {/* tabBar={false}: on web this view already ends at the tab bar's
          spacer (app/navBar.tsx), so the button only needs the usual gap. */}
      <FloatingSlot
        height={ADD_BUTTON_HEIGHT}
        tabBar={false}
        nativeClassName="absolute bottom-36 -translate-x-1/2 z-50 left-[80%]"
      >
        <AddButton entryMode={portfolioEntryMode} />
      </FloatingSlot>
    </View>
  );
}
