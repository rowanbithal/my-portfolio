import { bottomInset } from "../../../components/FloatingSlot";
import React, { useCallback, useState } from "react";
import { ScrollView, View, ActivityIndicator, Text } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Assets from "./assetList";
import {
  fetchMe,
  fetchPortfolioSummary,
  type PortfolioSummaryItem,
} from "../../../api";
import PieChart from "../../pieChart";

type AssetListItem = {
  ticker: string;
  name: string;
  value: string;
  price: string;
  change: string;
  quantity: number | null;
};

function formatCurrency(value: number, currency?: string): string {
  if (value == null || Number.isNaN(value)) return "-";
  const cur = currency || "USD";

  // Very simple formatter to keep it generic:
  const prefix = cur === "USD" || cur === "$" ? "$" : cur + " ";
  return `${prefix}${value.toFixed(2)}`;
}

function formatPrice(price: number, currency?: string): string {
  if (price == null || Number.isNaN(price)) return "-";
  const cur = currency || "USD";

  if (cur === "GBX") {
    return `${price.toFixed(2)}p`;
  }
  if (cur === "GBP") {
    return `£${price.toFixed(2)}`;
  }
  if (cur === "USD") {
    return `$${price.toFixed(2)}`;
  }
  return `${cur} ${price.toFixed(2)}`;
}

function mapSummaryToAssetListItem(item: PortfolioSummaryItem): AssetListItem {
  return {
    ticker: item.symbol,
    name: item.assetName ?? item.symbol,
    value: formatCurrency(item.totalValue, item.currency),
    price: formatPrice(item.price, item.currency),
    quantity: item.quantity ?? null,
    // replace this with real P/L %
    change: "—",
  };
}

export default function PortfolioScreen() {
  const [assets, setAssets] = useState<PortfolioSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      setErr(null);

      const me = await fetchMe();
      if (!me?.id) {
        setErr("Please log in to see your portfolio.");
        return;
      }

      const summary = await fetchPortfolioSummary(me.id);
      setAssets(summary);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load portfolio.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount and whenever screen gains focus (e.g. after adding an asset)
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadAssets().finally(() => {
        if (!alive) setLoading(false);
      });
      return () => {
        alive = false;
      };
    }, [loadAssets]),
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-gray-600 dark:text-muted-dark">Loading portfolio…</Text>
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

  if (!assets || assets.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <Text className="text-gray-700 dark:text-muted-dark">No holdings yet.</Text>
      </View>
    );
  }

  // Split into Shares vs Crypto based on assetType
  const shareItems = assets
    .filter(
      (a) =>
        (a.assetType ?? "").toLowerCase() !== "crypto" // everything not marked as crypto
    )
    .map(mapSummaryToAssetListItem);

  const cryptoItems = assets
    .filter((a) => (a.assetType ?? "").toLowerCase() === "crypto")
    .map(mapSummaryToAssetListItem);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: bottomInset({}) }} className="bg-background dark:bg-background-dark">
      <PieChart holdings={assets}/>
      <View className="mt-[-50px]">
      {shareItems.length > 0 && (
        <Assets title="Shares" assets={shareItems} />
      )}

      {cryptoItems.length > 0 && (
        <Assets title="Crypto" quantityLabel="Units" assets={cryptoItems} />
      )}
      </View>
    </ScrollView>
  );
}