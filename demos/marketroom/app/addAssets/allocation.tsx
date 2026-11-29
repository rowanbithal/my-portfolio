import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Trash2 } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import {
  fetchMe,
  fetchPortfolioSummary,
  saveAllocation,
  invalidatePortfolioCache,
  type AllocationEntry,
} from "../../api";
import AssetSearchList, { AssetItem } from "./assetSearchList";

const MOCK_ASSETS: AssetItem[] = [
  { id: 1, ticker: "AAPL", name: "Apple Inc." },
  { id: 2, ticker: "MSFT", name: "Microsoft Corporation" },
  { id: 3, ticker: "GOOGL", name: "Alphabet Inc." },
  { id: 4, ticker: "AMZN", name: "Amazon.com Inc." },
  { id: 5, ticker: "NVDA", name: "NVIDIA Corporation" },
  { id: 6, ticker: "META", name: "Meta Platforms Inc." },
  { id: 7, ticker: "TSLA", name: "Tesla Inc." },
  { id: 8, ticker: "SPY", name: "SPDR S&P 500 ETF" },
  { id: 9, ticker: "QQQ", name: "Invesco QQQ Trust" },
  { id: 10, ticker: "VTI", name: "Vanguard Total Stock Market ETF" },
];

export default function AllocationScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColor = isDark ? "#ffffff" : "#353535";

  const [entries, setEntries] = useState<AllocationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setErr(null);
      const me = await fetchMe();
      if (!me?.id) {
        setErr("Please log in.");
        return;
      }
      const summary = await fetchPortfolioSummary(me.id);
      const items = Array.isArray(summary) ? summary : [];
      const list: AllocationEntry[] = items
        .filter((i: any) => i.allocationPercent != null)
        .map((i: any) => ({
          symbol: i.symbol,
          allocationPercent: Number(i.allocationPercent) || 0,
        }));
      setEntries(list);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load allocation.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalPercent = entries.reduce((s, e) => s + e.allocationPercent, 0);
  const isValid = entries.length > 0;

  const handleSave = async () => {
    if (!isValid) return;
    try {
      setSaving(true);
      setErr(null);
      await saveAllocation(entries);
      const me = await fetchMe();
      if (me?.id) await invalidatePortfolioCache(me.id);
      router.back();
    } catch (e: any) {
      setErr(e?.message ?? "Failed to save allocation.");
    } finally {
      setSaving(false);
    }
  };

  const updatePercent = (index: number, value: number) => {
    setEntries((prev) =>
      prev.map((e, i) =>
        i === index ? { ...e, allocationPercent: value } : e,
      ),
    );
  };

  const remove = (index: number) => {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const addAsset = (asset: AssetItem) => {
    if (entries.some((e) => e.symbol.toUpperCase() === asset.ticker.toUpperCase())) return;
    setEntries((prev) => [...prev, { symbol: asset.ticker, allocationPercent: 0 }]);
    setShowAddPicker(false);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-background dark:bg-background-dark items-center justify-center">
        <ActivityIndicator size="large" />
        <Text className="mt-2 text-text dark:text-text-dark">Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <View className="relative px-6 border-b-[0.7px] border-border dark:border-border-dark pb-3">
        <Pressable
          className="absolute left-6 top-3 z-10"
          onPress={() => router.back()}
          hitSlop={12}
        >
          <ArrowLeft size={24} color={iconColor} strokeWidth={2.5} />
        </Pressable>
        <Text className="text-text dark:text-text-dark text-center text-2xl font-medium mt-2">
          Edit allocation
        </Text>
      </View>

      {err ? (
        <View className="px-6 py-2">
          <Text className="text-red-500 dark:text-red-400 text-sm">{err}</Text>
        </View>
      ) : null}

      <ScrollView className="flex-1 px-6" contentContainerStyle={{ paddingBottom: 120 }}>
        <Text className="text-text dark:text-text-dark mt-4 mb-2">
          Set each holding as a percentage of your portfolio. Total: {totalPercent.toFixed(1)}%
        </Text>
        {totalPercent !== 100 && entries.length > 0 ? (
          <Text className="text-amber-600 dark:text-amber-400 text-sm mb-2">
            Tip: You can leave total at {totalPercent}% or adjust to 100%.
          </Text>
        ) : null}

        {entries.map((e, index) => (
          <View
            key={`${e.symbol}-${index}`}
            className="flex-row items-center py-3 border-b border-border dark:border-border-dark"
          >
            <Text className="text-lg font-semibold text-text dark:text-text-dark w-20">
              {e.symbol}
            </Text>
            <View className="flex-1 flex-row items-center">
              <TextInput
                value={e.allocationPercent === 0 ? "" : String(e.allocationPercent)}
                onChangeText={(t) => {
                  const n = parseFloat(t.replace(/[^0-9.]/g, "")) || 0;
                  updatePercent(index, n);
                }}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={isDark ? "#888" : "#999"}
                className="flex-1 py-2 px-3 rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark text-text dark:text-text-dark text-lg"
              />
              <Text className="text-text dark:text-text-dark ml-1">%</Text>
            </View>
            <Pressable onPress={() => remove(index)} className="p-2">
              <Trash2 size={20} color={iconColor} />
            </Pressable>
          </View>
        ))}

        {showAddPicker ? (
          <View className="mt-4">
            <Text className="text-text dark:text-text-dark font-semibold mb-2">
              Choose asset to add
            </Text>
            <AssetSearchList
              assets={MOCK_ASSETS}
              onSelect={addAsset}
            />
            <Pressable
              onPress={() => setShowAddPicker(false)}
              className="mt-4 py-3 rounded-full bg-surface dark:bg-surface-dark border border-border dark:border-border-dark items-center"
            >
              <Text className="text-text dark:text-text-dark">Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => setShowAddPicker(true)}
            className="mt-6 py-3 rounded-full border-2 border-dashed border-border dark:border-border-dark items-center"
          >
            <Text className="text-text dark:text-text-dark font-medium">
              + Add asset
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 px-6 pb-8 pt-4 bg-background dark:bg-background-dark border-t border-border dark:border-border-dark">
        <Pressable
          onPress={handleSave}
          disabled={saving || !isValid}
          className={`w-full py-4 rounded-full items-center justify-center ${
            saving || !isValid
              ? "bg-primary/30 dark:bg-primary-dark/30"
              : "bg-primary dark:bg-primary-dark"
          }`}
        >
          <Text className="text-xl font-semibold text-text-secondary dark:text-text-secondary-dark">
            {saving ? "Saving…" : "Save allocation"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
