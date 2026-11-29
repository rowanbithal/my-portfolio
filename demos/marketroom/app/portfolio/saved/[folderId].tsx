import { useColorScheme } from "nativewind";
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
  FlatList,
  Pressable,
  Alert,
} from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Trash2 } from "lucide-react-native";
import {
  fetchSavedArticles,
  fetchSavedFolders,
  deleteSavedFolder,
  type SavedArticle,
  type SavedFolder,
} from "../../../api";
import { timeAgoFromIso } from "./utils";

const { width } = Dimensions.get("window");
const GRID_GAP = 12;
const PAD = 16;
const CARD_WIDTH = (width - PAD * 2 - GRID_GAP) / 2;

export default function FolderScreen() {
  const { folderId } = useLocalSearchParams<{ folderId: string }>();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const iconColour =
    colorScheme === "dark" ? "#ffffff" : "#353535";

  const [folder, setFolder] = useState<SavedFolder | null>(null);
  const [articles, setArticles] = useState<SavedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const folderIdNum = folderId != null ? Number(folderId) : NaN;

  const loadData = useCallback(async () => {
    if (!folderId || Number.isNaN(folderIdNum)) return;
    setLoading(true);
    setErr(null);
    try {
      const [savedList, folderList] = await Promise.all([
        fetchSavedArticles(),
        fetchSavedFolders(),
      ]);
      const f = (folderList ?? []).find((x) => x.id === folderIdNum) ?? null;
      setFolder(f);
      const inFolder = (savedList ?? []).filter(
        (a) =>
          (Array.isArray(a.folderIds) && a.folderIds.includes(folderIdNum)) ||
          (a.folderId != null && a.folderId === folderIdNum),
      );
      setArticles(inFolder);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load folder");
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, [folderId, folderIdNum]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteFolder = useCallback(async () => {
    if (Number.isNaN(folderIdNum)) return;
    Alert.alert(
      "Delete folder",
      "Articles in this folder will still be in your Saved Articles. Delete this folder?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteSavedFolder(folderIdNum);
              router.back();
            } catch (e) {
              console.error("Failed to delete folder", e);
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }, [folderIdNum, router]);

  const renderItem = ({ item }: { item: SavedArticle }) => {
    const imageUrl =
      item.imageUrl?.trim() || "https://picsum.photos/800/403";
    return (
      <View style={{ width: CARD_WIDTH, marginBottom: GRID_GAP }}>
        <Link
          asChild
          href={{ pathname: "/news/[uuid]", params: { uuid: item.uuid } }}
        >
          <Pressable
            className="rounded-3xl overflow-hidden bg-[#111111] dark:bg-surface-dark flex-1"
            style={{ width: CARD_WIDTH }}
          >
            <Image
              source={{ uri: imageUrl }}
              className="w-full h-16"
              resizeMode="cover"
            />
            <View className="px-3 py-2">
              <View className="flex-row justify-between items-center">
                <Text
                  className="text-xs font-semibold text-neutral-300"
                  numberOfLines={1}
                >
                  Source
                </Text>
                <Text className="text-xs text-neutral-400">
                  {timeAgoFromIso(item.savedAt)}
                </Text>
              </View>
              <Text
                numberOfLines={2}
                className="text-sm font-semibold text-white mt-1"
              >
                {item.title}
              </Text>
              <Text className="text-xs text-neutral-300 mt-0.5">
                Bookmarked
              </Text>
            </View>
          </Pressable>
        </Link>
      </View>
    );
  };

  return (
    <SafeAreaView
      className="flex-1 bg-background dark:bg-background-dark"
      edges={["top", "left", "right"]}
    >
      <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 px-4 pb-4">
        <View className="profile-top-bar h-15 relative flex-row items-center">
          <View className="flex-1 items-start">
            <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
              <ArrowLeft size={28} color={iconColour} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
          <Text
            className="text-2xl font-medium text-text dark:text-text-dark flex-1 text-center"
            numberOfLines={1}
          >
            {folder?.name ?? "Folder"}
          </Text>
          <View className="flex-1 flex-row justify-end">
            <TouchableOpacity
              onPress={handleDeleteFolder}
              disabled={deleting}
              hitSlop={12}
            >
              {deleting ? (
                <ActivityIndicator size="small" />
              ) : (
                <Trash2 size={26} color={iconColour} strokeWidth={2.5} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center py-12">
          <ActivityIndicator size="small" />
          <Text className="text-sm text-text dark:text-text-secondary mt-2">
            Loading…
          </Text>
        </View>
      ) : err ? (
        <View className="px-4 py-6">
          <Text className="text-red-500 dark:text-red-400 text-sm">{err}</Text>
        </View>
      ) : articles.length === 0 ? (
        <View className="py-12 items-center">
          <Text className="text-text dark:text-text-secondary text-center">
            No articles in this folder.
          </Text>
        </View>
      ) : (
        <FlatList
          data={articles}
          keyExtractor={(item) => item.uuid}
          renderItem={renderItem}
          numColumns={2}
          contentContainerStyle={{
            padding: PAD,
            paddingBottom: 24,
          }}
          columnWrapperStyle={{ gap: GRID_GAP }}
        />
      )}
    </SafeAreaView>
  );
}
