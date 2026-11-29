import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Image,
  Modal,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Settings, ArrowLeft, Check } from "lucide-react-native";
import { Link, useRouter, useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";
import { api, createPost } from "../../api";

export default function Create() {
  const router = useRouter();
  const { asset: assetParam } = useLocalSearchParams<{ asset?: string }>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";
  const iconColourOpposite = isDark ? "#353535" : "#ffffff";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedAssetTags, setSelectedAssetTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [availableTags, setAvailableTags] = useState<
    { id: number; name: string; slug: string }[]
  >([]);
  const [tagsLoaded, setTagsLoaded] = useState(false);
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const [tagLoading, setTagLoading] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);

  const [availableAssetTags, setAvailableAssetTags] = useState<
    { id: number; assetName: string | null; symbol: string }[]
  >([]);
  const [assetTagsLoaded, setAssetTagsLoaded] = useState(false);
  const [assetTagModalVisible, setAssetTagModalVisible] = useState(false);
  const [assetTagSearch, setAssetTagSearch] = useState("");
  const [assetTagLoading, setAssetTagLoading] = useState(false);
  const [assetTagError, setAssetTagError] = useState<string | null>(null);

  const tagColors: Record<string, string> = {
    Analysis: "#D1ECFD",
    Question: "#FFC0C1",
    Speculation: "#CCCEFF",
    Meme: "#FFE6B3",
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleAssetTag = (tag: string) => {
    setSelectedAssetTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const loadTags = async (force = false) => {
    if (tagsLoaded && !force) return;
    setTagLoading(true);
    setTagError(null);
    try {
      const { data } = await api.get("/api/tags");
      const arr = Array.isArray(data) ? data : [];
      setAvailableTags(arr);
      setTagsLoaded(true);
    } catch (e: any) {
      setTagError(e?.message ?? "Failed to load tags.");
    } finally {
      setTagLoading(false);
    }
  };

  const loadAssetTags = async (force = false) => {
    if (assetTagsLoaded && !force) return;
    setAssetTagLoading(true);
    setAssetTagError(null);
    try {
      const { data } = await api.get("/api/asset-tags");
      const arr = Array.isArray(data) ? data : [];
      setAvailableAssetTags(arr);
      setAssetTagsLoaded(true);
    } catch (e: any) {
      setAssetTagError(e?.message ?? "Failed to load asset tags.");
    } finally {
      setAssetTagLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
    loadAssetTags();
  }, []);

  // Pre-fill asset tag when opened from an asset page (e.g. Start Discussion)
  useEffect(() => {
    const symbol = assetParam?.trim().toUpperCase();
    if (!symbol) return;
    setSelectedAssetTags((prev) =>
      prev.includes(symbol) ? prev : [symbol, ...prev]
    );
  }, [assetParam]);

  const formatTagSearch = (value: string) => {
    return value
      .trim()
      .split(/\s+/)
      .map((word) =>
        word ? `${word.charAt(0).toUpperCase()}${word.slice(1)}` : ""
      )
      .join(" ");
  };

  const formattedTagSearch = formatTagSearch(tagSearch);
  const formattedAssetTagSearch = assetTagSearch.trim().toUpperCase();

  // Show asset tag from URL first in the Assets list
  const orderedAssetTagsForDisplay = useMemo(() => {
    const symbol = assetParam?.trim().toUpperCase();
    if (!symbol) return availableAssetTags;
    const existing = availableAssetTags.find((t) => t.symbol === symbol);
    if (existing) {
      const rest = availableAssetTags.filter((t) => t.symbol !== symbol);
      return [existing, ...rest];
    }
    return [{ id: -1, assetName: null, symbol }, ...availableAssetTags];
  }, [availableAssetTags, assetParam]);

  const handleSelectTypedTag = async () => {
    if (!formattedTagSearch) return;

    const existing = availableTags.find(
      (t) => t.name.toLowerCase() === formattedTagSearch.toLowerCase()
    );
    if (!existing) {
      try {
        setTagLoading(true);
        const { data } = await api.post("/api/tags", {
          name: formattedTagSearch,
        });
        if (data?.name) {
          setAvailableTags((prev) => {
            const exists = prev.some(
              (t) => t.name.toLowerCase() === data.name.toLowerCase()
            );
            return exists ? prev : [...prev, data];
          });
        }
      } catch (e: any) {
        setTagError(e?.message ?? "Failed to create tag.");
        setTagLoading(false);
        return;
      }
    }

    toggleTag(existing?.name ?? formattedTagSearch);
    setTagModalVisible(false);
    setTagSearch("");
    setTagLoading(false);
  };

  const handleSelectTypedAssetTag = async () => {
    if (!formattedAssetTagSearch) return;
    const existing = availableAssetTags.find(
      (t) => t.symbol.toUpperCase() === formattedAssetTagSearch
    );
    if (!existing) {
      try {
        setAssetTagLoading(true);
        const { data } = await api.post("/api/asset-tags", {
          symbol: formattedAssetTagSearch,
        });
        if (data?.symbol) {
          setAvailableAssetTags((prev) => {
            const exists = prev.some(
              (t) => t.symbol.toUpperCase() === data.symbol.toUpperCase()
            );
            return exists ? prev : [...prev, data];
          });
        }
      } catch (e: any) {
        setAssetTagError(e?.message ?? "Failed to create asset tag.");
        setAssetTagLoading(false);
        return;
      }
    }

    toggleAssetTag(existing?.symbol ?? formattedAssetTagSearch);
    setAssetTagModalVisible(false);
    setAssetTagSearch("");
    setAssetTagLoading(false);
  };

  const filteredTags = useMemo(() => {
    const trimmed = tagSearch.trim().toLowerCase();
    if (!trimmed) return availableTags;
    return availableTags.filter((t) => t.name.toLowerCase().includes(trimmed));
  }, [availableTags, tagSearch]);

  const filteredTagsWithoutTyped = useMemo(() => {
    const formattedLower = formattedTagSearch.toLowerCase();
    if (!formattedLower) return filteredTags;
    return filteredTags.filter((t) => t.name.toLowerCase() !== formattedLower);
  }, [filteredTags, formattedTagSearch]);

  const filteredAssetTags = useMemo(() => {
    const trimmed = assetTagSearch.trim().toLowerCase();
    if (!trimmed) return availableAssetTags;
    return availableAssetTags.filter((t) => {
      const symbolMatch = t.symbol.toLowerCase().includes(trimmed);
      const nameMatch = (t.assetName ?? "")
        .toLowerCase()
        .includes(trimmed);
      return symbolMatch || nameMatch;
    });
  }, [availableAssetTags, assetTagSearch]);

  const filteredAssetTagsWithoutTyped = useMemo(() => {
    const formattedLower = formattedAssetTagSearch.toLowerCase();
    if (!formattedLower) return filteredAssetTags;
    return filteredAssetTags.filter(
      (t) => t.symbol.toLowerCase() !== formattedLower
    );
  }, [filteredAssetTags, formattedAssetTagSearch]);

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    if (!trimmedTitle || !trimmedDesc) {
      setError("Please add a title and description.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await createPost({
        title: trimmedTitle,
        body: trimmedDesc,
        tags: selectedTags,
        assetTags: selectedAssetTags,
      });

      // Clear form
      setTitle("");
      setDescription("");
      setSelectedTags([]);
      setSelectedAssetTags([]);

      // Go back to home / feed
      router.push("/");
    } catch (e: any) {
      setError(e?.message ?? "Failed to create post.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 py-4 bg-background dark:bg-background-dark border-b border-border dark:border-border-dark">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <ArrowLeft size={28} color={iconColour} strokeWidth={2.5} />
          </Pressable>

          <Text className="text-2xl font-semibold text-text dark:text-text-secondary">
            Create A Post
          </Text>
        </View>

        <View className="flex-row gap-3">
          <Link href="/settings/settings">
            <Settings size={26} color={iconColour} strokeWidth={2.5} />
          </Link>
        </View>
      </View>

      {/* -------- CONTENT -------- */}
      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        {/* Title */}
        <TextInput
          placeholder="Title"
          placeholderTextColor="#999"
          value={title}
          onChangeText={setTitle}
          className="bg-[#EFEFEF] dark:bg-surface-strong-dark text-text dark:text-text-secondary rounded-xl px-4 py-3 mt-4 text-lg"
        />

        {/* Description */}
        <TextInput
          placeholder="Description"
          placeholderTextColor="#999"
          value={description}
          onChangeText={setDescription}
          multiline
          className="bg-[#EFEFEF] dark:bg-surface-strong-dark text-text dark:text-text-secondary rounded-xl px-4 py-3 mt-4 text-lg h-56"
        />

        {/* Tags */}
        <Text className="mt-8 mb-2 text-lg font-semibold text-text dark:text-text-secondary">
          Assets:
        </Text>

        <View className="flex-row flex-wrap gap-3">
          {orderedAssetTagsForDisplay.map((assetTag) => {
            const isSelected = selectedAssetTags.includes(assetTag.symbol);
            return (
              <TouchableOpacity
                key={assetTag.id ?? assetTag.symbol}
                className="px-4 py-2 rounded-xl flex-row items-center h-[32px]"
                style={{
                  backgroundColor:
                    tagColors[assetTag.symbol] ?? ("#EFEFEF"),
                }}
                onPress={() => toggleAssetTag(assetTag.symbol)}
              >
                <Text className="font-medium text-text pr-1">{assetTag.symbol}</Text>
                {isSelected ? (
                  <Check size={16} color="#353535" />
                ) : (
                  <Plus size={16} color="#353535" />
                )}
              </TouchableOpacity>
            );
          })}

          {/* Add tag button (future custom tags) */}
          <TouchableOpacity
            className="w-10 h-10 bg-[#EFEFEF] rounded-full items-center justify-center"
            onPress={() => {
              setAssetTagModalVisible(true);
              setAssetTagError(null);
              loadAssetTags(true);
            }}
          >
            <Plus size={20} color="#353535" />
          </TouchableOpacity>
        </View>
                    {/* Tags */}
        <Text className="mt-8 mb-2 text-lg font-semibold text-text dark:text-text-secondary">
          Tags:
        </Text>
        <View className="flex-row flex-wrap gap-3">
          {availableTags.map((tag) => {
            const isSelected = selectedTags.includes(tag.name);
            return (
              <TouchableOpacity
                key={tag.id ?? tag.name}
                className="px-4 py-2 rounded-xl flex-row items-center bg-primary h-[32px]"
                onPress={() => toggleTag(tag.name)}
              >
                <Text className="font-medium pr-1 text-text-dark">
                  {tag.name}
                </Text>
                {isSelected ? (
                  <Check size={16} color="#ffffff" />
                ) : (
                  <Plus size={16} color="#ffffff" />
                )}
              </TouchableOpacity>
            );
          })}

          {/* Add tag button (future custom tags) */}
          <TouchableOpacity
            className="w-10 h-10 bg-[#353535] rounded-full items-center justify-center"
            onPress={() => {
              setTagModalVisible(true);
              setTagError(null);
              loadTags(true);
            }}
          >
            <Plus size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Error message */}
        {error ? (
          <Text className="mt-4 text-red-500 dark:text-red-400 text-sm">{error}</Text>
        ) : null}

        {/* Post button */}
        <TouchableOpacity
          className="mt-10 w-full py-4 rounded-xl bg-[#D3E8FF] active:opacity-80"
          disabled={submitting}
          onPress={handleSubmit}
        >
          <Text className="text-center text-lg font-semibold text-[#353535]">
            {submitting ? "Posting..." : "Post"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={assetTagModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAssetTagModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-end"
          onPress={() => setAssetTagModalVisible(false)}
        >
          <Pressable
            className="bg-background dark:bg-background-dark rounded-t-2xl px-6 pt-4 pb-8"
            onPress={() => {}}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-semibold text-text dark:text-text-secondary">
                Add Asset Tags
              </Text>
              <Pressable onPress={() => setAssetTagModalVisible(false)}>
                <Text className="text-base text-primary dark:text-primary-dark">
                  Done
                </Text>
              </Pressable>
            </View>

            <TextInput
              placeholder="Search or create a symbol"
              placeholderTextColor="#999"
              value={assetTagSearch}
              onChangeText={(text) => {
                setAssetTagSearch(text);
                if (assetTagError) setAssetTagError(null);
              }}
              className="bg-[#EFEFEF] dark:bg-surface-strong-dark text-text dark:text-text-secondary rounded-xl px-4 py-3 text-base"
            />

            {assetTagError ? (
              <Text className="mt-3 text-red-500 dark:text-red-400 text-sm">{assetTagError}</Text>
            ) : null}

            <View className="mt-4 max-h-[320px]">
              {assetTagLoading ? (
                <View className="py-6 items-center">
                  <ActivityIndicator color={iconColour} />
                </View>
              ) : (
                <ScrollView>
                  {assetTagSearch.length > 0 ? (
                    <TouchableOpacity
                      className="px-4 py-3 rounded-xl flex-row items-center bg-[#EFEFEF] dark:bg-surface-strong-dark mb-2"
                      onPress={handleSelectTypedAssetTag}
                    >
                      <Text className="flex-1 text-text dark:text-text-secondary">
                        {formattedAssetTagSearch}
                      </Text>
                      <Plus size={16} color={iconColour} />
                    </TouchableOpacity>
                  ) : null}

                  {filteredAssetTagsWithoutTyped.length === 0 && !assetTagSearch ? (
                    <Text className="text-text/70 dark:text-text-secondary/70 py-4">
                      No asset tags yet.
                    </Text>
                  ) : null}

                  {filteredAssetTagsWithoutTyped.map((tag) => {
                    const isSelected = selectedAssetTags.includes(tag.symbol);
                    return (
                      <TouchableOpacity
                        key={tag.id ?? tag.symbol}
                        className="px-4 py-3 rounded-xl flex-row items-center bg-[#EFEFEF] dark:bg-surface-strong-dark mb-2"
                        onPress={() => {
                          toggleAssetTag(tag.symbol);
                          setAssetTagModalVisible(false);
                          setAssetTagSearch("");
                        }}
                      >
                        <Text className="flex-1 text-text dark:text-text-secondary">
                          {tag.symbol}
                        </Text>
                        {isSelected ? (
                          <Check size={16} color={iconColour} />
                        ) : (
                          <Plus size={16} color={iconColour} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={tagModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTagModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-end"
          onPress={() => setTagModalVisible(false)}
        >
          <Pressable
            className="bg-background dark:bg-background-dark rounded-t-2xl px-6 pt-4 pb-8"
            onPress={() => {}}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-semibold text-text dark:text-text-secondary">
                Add Tags
              </Text>
              <Pressable onPress={() => setTagModalVisible(false)}>
                <Text className="text-base text-primary dark:text-primary-dark">
                  Done
                </Text>
              </Pressable>
            </View>

            <TextInput
              placeholder="Search or create a tag"
              placeholderTextColor="#999"
              value={tagSearch}
              onChangeText={(text) => {
                setTagSearch(text);
                if (tagError) setTagError(null);
              }}
              className="bg-[#EFEFEF] dark:bg-surface-strong-dark text-text dark:text-text-secondary rounded-xl px-4 py-3 text-base"
            />

            {tagError ? (
              <Text className="mt-3 text-red-500 dark:text-red-400 text-sm">{tagError}</Text>
            ) : null}

            <View className="mt-4 max-h-[320px]">
              {tagLoading ? (
                <View className="py-6 items-center">
                  <ActivityIndicator color={iconColour} />
                </View>
              ) : (
                <ScrollView>
                  {tagSearch.length > 0 ? (
                    <TouchableOpacity
                      className="px-4 py-3 rounded-xl flex-row items-center bg-[#EFEFEF] dark:bg-surface-strong-dark mb-2"
                      onPress={handleSelectTypedTag}
                    >
                      <Text className="flex-1 text-text dark:text-text-secondary">
                        {formattedTagSearch}
                      </Text>
                      <Plus size={16} color={iconColour} />
                    </TouchableOpacity>
                  ) : null}

                  {filteredTagsWithoutTyped.length === 0 &&
                  !tagSearch ? (
                    <Text className="text-text/70 dark:text-text-secondary/70 py-4">
                      No tags yet.
                    </Text>
                  ) : null}

                  {filteredTagsWithoutTyped.map((tag) => {
                    const isSelected = selectedTags.includes(tag.name);
                    return (
                      <TouchableOpacity
                        key={tag.id ?? tag.name}
                        className="px-4 py-3 rounded-xl flex-row items-center bg-[#EFEFEF] dark:bg-surface-strong-dark mb-2"
                        onPress={() => {
                          toggleTag(tag.name);
                          setAssetTagModalVisible(false);
                          setTagSearch("");
                        }}
                      >
                        <Text className="flex-1 text-text dark:text-text-secondary">
                          {tag.name}
                        </Text>
                        {isSelected ? (
                          <Check size={16} color={iconColour} />
                        ) : (
                          <Plus size={16} color={iconColour} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}