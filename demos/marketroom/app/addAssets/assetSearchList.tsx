import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import PlusSelectButton from "./selectedButton";
import { searchAssets } from "../../api"; // adjust path
import { Search } from "lucide-react-native";

export type AssetItem = {
  id: string | number;
  ticker: string;
  name: string;
};

type Props = {
  // optional initial list (e.g. trending / recent)
  assets?: AssetItem[];
  onSelect?: (asset: AssetItem) => void;
};

export default function AssetSearchList({ assets = [], onSelect }: Props) {
  const [selectedId, setSelectedId] = useState<string | number | null>(null);

  const [q, setQ] = useState("");
  const [results, setResults] = useState<AssetItem[]>(assets);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // simple debounce
  const debouncedQ = useMemo(() => q.trim(), [q]);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const query = debouncedQ;

      // empty search -> show initial list
      if (!query) {
        if (alive) {
          setErr(null);
          setLoading(false);
          setResults(assets);
        }
        return;
      }

      try {
        if (!alive) return;
        setLoading(true);
        setErr(null);

        const data = await searchAssets(query, true);
        if (!alive) return;

        // ensure it matches your UI model
        const mapped: AssetItem[] = (data ?? []).map((a: any, idx: number) => ({
          id: a.id ?? `${a.ticker ?? a.symbol ?? idx}`,
          ticker: a.ticker ?? a.symbol ?? "",
          name: a.name ?? a.assetName ?? "",
        }));

        setResults(mapped);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to search assets");
        setResults([]);
      } finally {
        if (alive) setLoading(false);
      }
    }, 250);

    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [debouncedQ, assets]);

  const handlePress = (asset: AssetItem) => {
    setSelectedId(asset.id);
    onSelect?.(asset);
  };

  const renderItem = ({ item }: { item: AssetItem }) => {
    const isSelected = selectedId === item.id;

    return (
      <TouchableOpacity
        onPress={() => handlePress(item)}
        className="flex-row items-center px-5 py-4"
        activeOpacity={1}
      >
        <PlusSelectButton
          isSelected={isSelected}
          onPress={() => handlePress(item)}
          className="mr-4"
        />

        <View className="flex-col">
          <Text className="text-xl font-semibold text-text dark:text-text-dark">
            {item.ticker}
          </Text>
          <Text className="text-base text-text dark:text-text-dark mt-1">
            {item.name}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    // flex-1 bounds the list to the screen so it scrolls (without it the page
    // grew past the window and the lower results were unreachable on web).
    <View className="flex-1 bg-background dark:bg-background-dark w-full">
      {/* Search bar */}
      <View className="px-5 pt-4 pb-3">
        <View className="flex-row gap-2 items-center bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl px-4 py-3">
          <Search size={20} color="gray" />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search assets (e.g. TSLA, Microsoft)"
            placeholderTextColor="#888"
            autoCorrect={false}
            className="pb-1 flex-1 text-lg text-text dark:text-text-secondary"
          />
          {loading ? <ActivityIndicator size="small" /> : null}
        </View>

        {err ? (
          <Text className="text-red-500 dark:text-red-400 text-sm mt-2">{err}</Text>
        ) : null}
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 32 }}
        ItemSeparatorComponent={() => (
          <View className="px-5">
            <View className="h-px bg-border dark:bg-border-dark" />
          </View>
        )}
        ListEmptyComponent={() => (
          <View className="px-5 py-8">
            <Text className="text-text dark:text-text-secondary">
              {q.trim()
                ? "No assets found. Try a different search."
                : "Start typing to search assets."}
            </Text>
          </View>
        )}
      />
    </View>
  );
}