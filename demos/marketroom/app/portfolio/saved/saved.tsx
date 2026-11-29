import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Pressable,
  FlatList,
  Dimensions,
  Image,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import {
  fetchSavedArticles,
  fetchSavedFolders,
  createSavedFolder,
  type SavedArticle,
  type SavedFolder,
} from "../../../api";
import { X } from "lucide-react-native";
import {
  timeAgoFromIso,
  FOLDER_ICONS,
  getFolderIconSource,
} from "./utils";
import NewFolderButton from "./newFolder";

const { width } = Dimensions.get("window");
const CARD_WIDTH = width * 0.65;
const CARD_SPACING = 16;
const FOLDER_GRID_GAP = 12;
const FOLDER_GRID_PADDING = 16;
const FOLDER_CARD_SIZE = (width - FOLDER_GRID_PADDING * 2 - FOLDER_GRID_GAP) / 3.07;

export default function Saved() {
  const router = useRouter();
  const [articles, setArticles] = useState<SavedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [folders, setFolders] = useState<SavedFolder[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderIcon, setNewFolderIcon] = useState<string>(FOLDER_ICONS[0].id);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [savedList, folderList] = await Promise.all([
        fetchSavedArticles(),
        fetchSavedFolders(),
      ]);
      setArticles(Array.isArray(savedList) ? savedList : []);
      setFolders(Array.isArray(folderList) ? folderList : []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load saved articles");
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const articleCards = useMemo(() => {
    return articles
      .filter((a) => a?.uuid && a?.title && a?.url)
      .map((a, idx) => ({
        id: a.uuid || String(idx),
        uuid: a.uuid,
        source: "Source",
        timeAgo: timeAgoFromIso(a.savedAt),
        title: a.title ?? "",
        subtitle: "Bookmarked",
        imageUrl: a.imageUrl?.trim() || "https://picsum.photos/800/403",
      }));
  }, [articles]);

  const handleCreateFolder = useCallback(async () => {
    const name = newFolderName.trim();
    if (!name) return;
    try {
      const created = await createSavedFolder(name, newFolderIcon);
      setFolders((prev) => [...prev, created]);
      setNewFolderName("");
      setNewFolderIcon(FOLDER_ICONS[0].id);
      setCreateModalVisible(false);
    } catch (e) {
      console.error("Failed to create folder", e);
    }
  }, [newFolderName, newFolderIcon]);

  const handleFolderPress = useCallback(
    (folderId: number) => {
      router.push({
        pathname: "/portfolio/saved/[folderId]",
        params: { folderId: String(folderId) },
      });
    },
    [router],
  );

  const renderArticleCard = ({ item }: { item: typeof articleCards[0] }) => (
    <Link
      asChild
      href={{ pathname: "/news/[uuid]", params: { uuid: item.uuid } }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark mr-4"
        style={{ width: CARD_WIDTH }}
      >
        <Image
          source={{ uri: item.imageUrl }}
          className="w-full h-16"
          resizeMode="cover"
        />
        <View className="px-4 py-3">
          <View className="flex-row justify-between items-center">
            <Text className="text-base font-semibold text-neutral-300">
              {item.source || "—"}
            </Text>
            <Text className="text-sm text-neutral-400">{item.timeAgo}</Text>
          </View>
          <Text
            numberOfLines={2}
            className="text-lg font-semibold text-white mt-1"
          >
            {item.title}
          </Text>
          {item.subtitle ? (
            <Text className="text-base text-neutral-300 mt-1">
              {item.subtitle}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </Link>
  );

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Folders section */}
        <View className="border-b border-border dark:border-border-dark">
          <View className="flex-row items-center justify-between px-4 py-3 gap-3">
            <Text className="text-lg font-semibold text-text dark:text-text-secondary">
              Folders
            </Text>
            <NewFolderButton
              active={createModalVisible}
              onPress={() => setCreateModalVisible(true)}
            />
          </View>
          {loading ? (
            <View className="px-4 py-6 flex-row items-center gap-2">
              <ActivityIndicator size="small" />
              <Text className="text-sm text-text dark:text-text-secondary">
                Loading…
              </Text>
            </View>
          ) : err ? (
            <View className="px-4 py-4">
              <Text className="text-red-500 dark:text-red-400 text-sm">{err}</Text>
            </View>
          ) : folders.length === 0 ? (
            <View className="px-4 py-6">
              <Text className="text-sm text-text dark:text-text-secondary">
                No folders yet. Create one to organise articles.
              </Text>
            </View>
          ) : (
            <View
              className="flex-row flex-wrap px-4 pb-8"
              style={{ gap: FOLDER_GRID_GAP }}
            >
              {folders.map((f) => {
                const iconSource = getFolderIconSource(f.icon ?? undefined);
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => handleFolderPress(f.id)}
                    activeOpacity={0.8}
                    className="rounded-2xl overflow-hidden"
                    style={{
                      width: FOLDER_CARD_SIZE,
                    }}
                  >
                    <View className="items-center pt-3 flex-1">
                        <View
                          style={{
                            width: FOLDER_CARD_SIZE,
                            height: FOLDER_CARD_SIZE / 1.5,
                          }}
                          className="items-center justify-center"
                        >
                          <Image
                            source={iconSource}
                            resizeMode="contain"
                            style={{
                              width: "100%",
                              height: "100%",
                            }}
                          />
                        </View>
                      <Text
                        numberOfLines={2}
                        className="text-sm font-medium text-text dark:text-text-secondary text-center px-2 mt-1"
                      >
                        {f.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* All saved articles — same as savedArticles.tsx (horizontal carousel) */}
        <View className="w-full py-4 bg-background dark:bg-background-dark">
          <Text className="text-lg font-semibold text-text dark:text-text-secondary px-4 mb-2">
            Saved articles
          </Text>
          {!loading && !err && articleCards.length === 0 ? (
            <View className="px-4 pb-2">
              <Text className="text-text dark:text-text-secondary">
                No saved articles yet.
              </Text>
            </View>
          ) : null}
          {!loading && !err && articleCards.length > 0 ? (
            <FlatList
              data={articleCards}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderArticleCard}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: CARD_SPACING }}
              snapToAlignment="start"
              decelerationRate="fast"
              snapToInterval={CARD_WIDTH + CARD_SPACING}
            />
          ) : null}
        </View>
      </ScrollView>

      {/* Create folder modal */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 justify-center items-center px-6"
          onPress={() => setCreateModalVisible(false)}
        >
          <Pressable
            className="w-full max-w-sm rounded-2xl bg-neutral-100 dark:bg-neutral-800 p-5 border border-border dark:border-border-dark"
            onPress={(e) => e.stopPropagation()}
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-semibold text-text dark:text-text-secondary">
                New folder
              </Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <X size={22} color="#9ca3af" />
              </TouchableOpacity>
            </View>
            <Text className="text-sm text-neutral-500 dark:text-neutral-400 mb-2">
              Name
            </Text>
            <TextInput
              value={newFolderName}
              onChangeText={setNewFolderName}
              placeholder="e.g. Research"
              placeholderTextColor="#9ca3af"
              className="bg-white dark:bg-neutral-700 border border-border dark:border-border-dark rounded-xl px-4 py-3 text-base text-text dark:text-text-secondary mb-4"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text className="text-sm text-neutral-500 dark:text-neutral-400 mb-2">
              Choose folder colour
            </Text>
            <View
              className="flex-row flex-wrap mb-5"
              style={{ gap: 12 }}
            >
              {FOLDER_ICONS.map((opt) => {
                const source = getFolderIconSource(opt.id);
                const selected = newFolderIcon === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    activeOpacity={1}
                    onPress={() => setNewFolderIcon(opt.id)}
                    className="p-1 rounded-xl border-2 border-transparent overflow-hidden items-center justify-center"
                    style={{
                      width: 88,
                      height: 72,
                      borderColor: selected ? "#3B82F6" : "transparent",
                      borderWidth: selected ? 2 : 0,
                    }}
                  >
                    {source ? (
                      <Image
                        source={source}
                        resizeMode="contain"
                        style={{
                          width: "100%",
                          height: "100%",
                        }}
                      />
                    ) : (
                      <View
                        className="rounded-lg"
                        style={{
                          width: "100%",
                          height: "100%",
                          backgroundColor: "#e5e7eb",
                        }}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => setCreateModalVisible(false)}
                className="flex-1 py-3 rounded-xl bg-neutral-200 dark:bg-neutral-700 items-center"
              >
                <Text className="text-base font-medium text-text dark:text-text-secondary">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateFolder}
                className="flex-1 py-3 rounded-xl bg-primary dark:bg-primary-dark items-center"
              >
                <Text className="text-base font-medium text-white dark:text-text">Create</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
