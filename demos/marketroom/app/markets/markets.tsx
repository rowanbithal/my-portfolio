import { SafeAreaView } from "react-native-safe-area-context";
import TopBar from "./topBar";
import NavBar from "../navBar";
import {
  ScrollView,
  View,
  Text,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import React, { useState, useEffect, useCallback } from "react";
import Tabs from "../tabsEvenlySpread";
import { searchAssets, fetchAssetPrices } from "../../api";
import MarketCard, { MarketCardItem } from "./MarketCard";
import TrendingStocks from "./trendingStocks";
import PopularETFs from "./popularETFs";
import PopularIndices from "./popularIndices";

const CATEGORY_TABS = ["Stocks", "ETFs", "Indices"] as const;
type CategoryTab = (typeof CATEGORY_TABS)[number];

const SEARCH_DEBOUNCE_MS = 350;

export default function Markets() {
  const [selected, setSelected] = useState<CategoryTab>(CATEGORY_TABS[0]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MarketCardItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  // Run search when debounced query changes
  const runSearch = useCallback(async (q: string) => {
    if (!q) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchErr(null);
      return;
    }
    setSearchLoading(true);
    setSearchErr(null);
    try {
      const data = await searchAssets(q, false);
      const symbols = (data ?? [])
        .map((x: any) => x?.symbol ?? x?.ticker ?? "")
        .filter(Boolean)
        .slice(0, 15);
      let items: MarketCardItem[] = data.slice(0, 15).map((x: any, i: number) => ({
        id: `search-${i}-${x?.symbol ?? x?.ticker ?? i}`,
        symbol: x?.symbol ?? x?.ticker ?? "—",
        name: x?.name ?? x?.assetName ?? undefined,
      }));

      if (symbols.length > 0) {
        try {
          const prices = await fetchAssetPrices(symbols) as Array<{
            symbol?: string;
            currentPrice?: number;
            pctChange1d?: number;
          }>;
          const priceMap = new Map(
            (prices ?? []).map((p) => [p?.symbol ?? "", p])
          );
          items = items.map((it) => {
            const p = priceMap.get(it.symbol);
            if (!p) return it;
            const currentPrice = p.currentPrice ?? 0;
            const priceStr = `£${currentPrice.toFixed(2)}`;
            const pctNum = p.pctChange1d != null ? Number(p.pctChange1d) : NaN;
            let change = "—";
            let isPositive = true;
            if (!Number.isNaN(pctNum)) {
              change = `${pctNum >= 0 ? "+" : ""}${pctNum.toFixed(2)}%`;
              isPositive = pctNum >= 0;
            }
            return {
              ...it,
              price: priceStr,
              change,
              isPositive,
            };
          });
        } catch {
          // keep items without price
        }
      }
      setSearchResults(items);
    } catch (e: any) {
      setSearchErr(e?.message ?? "Search failed");
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    runSearch(debouncedQuery);
  }, [debouncedQuery, runSearch]);

  const showSearch = debouncedQuery.length > 0;

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <TopBar query={query} onQueryChange={setQuery} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        {/* Category tabs */}
          <Tabs<CategoryTab>
            tabs={CATEGORY_TABS}
            selected={selected}
            onChange={(tab) => setSelected(tab)}
          />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {showSearch ? (
            <>
              <View className="py-3">
                <Text className="text-lg font-semibold text-text dark:text-text-secondary font-serif">
                  Search results
                </Text>
              </View>
              {searchLoading && (
                <View className="py-6 items-center">
                  <ActivityIndicator size="small" />
                  <Text className="text-sm text-text dark:text-text-secondary mt-2">
                    Searching…
                  </Text>
                </View>
              )}
              {!searchLoading && searchErr && (
                <Text className="text-red-500 dark:text-red-400 text-sm py-2">{searchErr}</Text>
              )}
              {!searchLoading && !searchErr && searchResults.length === 0 && debouncedQuery && (
                <Text className="text-text dark:text-text-secondary py-4">
                  No results for "{debouncedQuery}"
                </Text>
              )}
              {!searchLoading && searchResults.length > 0 && (
                <View className="gap-3 pb-6">
                  {searchResults.map((item) => (
                    <MarketCard key={item.id} item={item} />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View className="pt-2 pb-6">
              {selected === "Stocks" && <TrendingStocks />}
              {selected === "ETFs" && <PopularETFs />}
              {selected === "Indices" && <PopularIndices />}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <NavBar />
    </SafeAreaView>
  );
}
