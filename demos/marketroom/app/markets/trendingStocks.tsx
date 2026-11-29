import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { fetchAssetPrices } from "../../api";
import MarketCard, { MarketCardItem } from "./MarketCard";

const TRENDING_SYMBOLS = ["NVDA", "AAPL", "MSFT", "GOOGL", "AMZN"];

export default function TrendingStocks() {
  const [items, setItems] = useState<MarketCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const quotes: any[] = await fetchAssetPrices(TRENDING_SYMBOLS);
        if (!alive) return;
        // Last available closing price (when markets closed we get last trading day, e.g. Friday)
        // 24h change is from the last available price vs previous close
        const mapped: MarketCardItem[] = (quotes ?? [])
          .filter((q) => q && (q.symbol != null && q.symbol !== ""))
          .map((q, idx) => {
            const lastPrice = q.currentPrice ?? q.price1dAgo ?? 0;
            const priceStr =
              lastPrice > 0 ? `£${Number(lastPrice).toFixed(2)}` : "—";
            let changeStr = "—";
            let isPositive = true;
            const pct = q.pctChange1d;
            const pctNum = pct != null ? Number(pct) : NaN;
            if (!Number.isNaN(pctNum)) {
              changeStr = `${pctNum >= 0 ? "+" : ""}${pctNum.toFixed(2)}%`;
              isPositive = pctNum >= 0;
            }
            return {
              id: `stock-${idx}-${q.symbol}`,
              symbol: String(q.symbol),
              price: priceStr,
              change: changeStr,
              isPositive,
            };
          });
        setItems(mapped);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to load trending stocks");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View className="w-full">
      <Text className="text-xl font-semibold text-text dark:text-text-secondary font-serif mb-3 py-2">
        Trending stocks
      </Text>
      {loading && (
        <View className="py-6 items-center">
          <ActivityIndicator size="small" />
          <Text className="text-sm text-text dark:text-text-secondary mt-2">
            Loading…
          </Text>
        </View>
      )}
      {err && (
        <Text className="text-red-500 dark:text-red-400 text-sm py-2">{err}</Text>
      )}
      {!loading && !err && items.length > 0 && (
        <View className="gap-3">
          {items.map((item) => (
            <MarketCard key={item.id} item={item} />
          ))}
        </View>
      )}
    </View>
  );
}
