import { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Modal,
  TouchableOpacity,
  Image,
} from "react-native";
import { ArrowLeft, Bookmark, Check } from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";

import {
  saveArticle,
  unsaveArticle,
  addArticleToFolders,
  removeArticleFromFolders,
  fetchSavedArticles,
  fetchSavedFolders,
  type SavedFolder,
} from "../../api";
import { getFolderIconSource } from "../portfolio/saved/utils";

type Props = {
  articleTitle?: string;
  articleUrl?: string;
  articleImageUrl?: string;
};

export default function TopBar({
  articleTitle,
  articleUrl,
  articleImageUrl,
}: Props) {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();

  const { colorScheme } = useColorScheme();
  const iconColour = colorScheme === "dark" ? "#ffffff" : "#353535";

  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [folderPickerVisible, setFolderPickerVisible] = useState(false);
  const [folders, setFolders] = useState<SavedFolder[]>([]);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<number>>(new Set());

  // Check if article is already saved
  useEffect(() => {
    if (!uuid) return;

    let alive = true;

    (async () => {
      try {
        const savedArticles = await fetchSavedArticles();
        if (!alive) return;
        setSaved(savedArticles.some((a) => a.uuid === uuid));
      } catch {
        // fail silently
      }
    })();

    return () => {
      alive = false;
    };
  }, [uuid]);

  const openFolderPicker = async () => {
    setFolderPickerVisible(true);
    setFoldersLoading(true);
    try {
      const [savedList, allFolders] = await Promise.all([
        fetchSavedArticles(),
        fetchSavedFolders(),
      ]);
      setFolders(allFolders ?? []);
      const article = (savedList ?? []).find((a) => a.uuid === uuid);
      const articleFolderIds = article?.folderIds ?? (article?.folderId != null ? [article.folderId] : []);
      setSelectedFolderIds(new Set(articleFolderIds));
    } catch {
      setFolders([]);
      setSelectedFolderIds(new Set());
    } finally {
      setFoldersLoading(false);
    }
  };

  const toggleFolder = async (folderId: number) => {
    if (!uuid || loading) return;
    const isInFolder = selectedFolderIds.has(folderId);
    setLoading(true);
    try {
      if (isInFolder) {
        await removeArticleFromFolders(uuid, [folderId]);
        setSelectedFolderIds((prev) => {
          const next = new Set(prev);
          next.delete(folderId);
          return next;
        });
      } else {
        await addArticleToFolders(uuid, [folderId]);
        setSelectedFolderIds((prev) => new Set(prev).add(folderId));
      }
    } catch (e) {
      console.error(isInFolder ? "Failed to remove from folder" : "Failed to add to folder", e);
    } finally {
      setLoading(false);
    }
  };

  const handleUnsaveArticle = async () => {
    if (!uuid || loading) return;
    setLoading(true);
    try {
      await unsaveArticle(uuid);
      setSaved(false);
      setFolderPickerVisible(false);
    } catch (e) {
      console.error("Failed to unsave article", e);
    } finally {
      setLoading(false);
    }
  };

  const toggleSave = async () => {
    if (!uuid || !articleTitle || !articleUrl || loading) return;

    if (saved) {
      openFolderPicker();
      return;
    }

    // Not saved: save immediately (unfiled), then show modal to optionally add to folder
    setLoading(true);
    try {
      await saveArticle({
        uuid,
        title: articleTitle,
        url: articleUrl,
        imageUrl: articleImageUrl,
        folderId: null,
      });
      setSaved(true);
      openFolderPicker();
    } catch (e) {
      console.error("Failed to save article", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <View className="border-b-[0.7px] border-border dark:border-border-dark bg-background dark:bg-background-dark z-10 p-4 pt-0">
        <View className="flex-row items-center justify-between pb-2">
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <ArrowLeft size={24} color={iconColour} strokeWidth={2.5} />
          </Pressable>

          <Pressable onPress={toggleSave} hitSlop={12}>
            {loading ? (
              <ActivityIndicator size="small" />
            ) : (
              <Bookmark
                size={26}
                strokeWidth={2.5}
                color={iconColour}
                fill={saved ? iconColour : "none"}
              />
            )}
          </Pressable>
        </View>
      </View>

      <Modal
        visible={folderPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFolderPickerVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 justify-end"
          onPress={() => setFolderPickerVisible(false)}
        >
          <Pressable
            className="bg-neutral-100 dark:bg-neutral-800 rounded-t-2xl border-t border-border dark:border-border-dark p-5 pb-8"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="text-lg font-semibold text-text dark:text-text-secondary mb-3">
              Folders
            </Text>
            <Text className="text-sm text-neutral-500 dark:text-neutral-400 mb-3">
              You have saved this article. Tap a folder to add or remove this article.
            </Text>
            {foldersLoading ? (
              <ActivityIndicator size="small" className="py-4" />
            ) : (
              <>
                {folders.map((f) => {
                  const iconSource = getFolderIconSource(f.icon ?? undefined);
                  const isSelected = selectedFolderIds.has(f.id);
                  return (
                    <TouchableOpacity
                      key={f.id}
                      onPress={() => toggleFolder(f.id)}
                      disabled={loading}
                      className={`flex-row items-center py-3 px-4 rounded-xl mb-2 ${
                        isSelected
                          ? "bg-primary/20 dark:bg-primary-dark/20 border border-primary dark:border-primary-dark"
                          : "bg-neutral-200 dark:bg-neutral-700"
                      }`}
                    >
                      <Image
                        source={iconSource}
                        resizeMode="contain"
                        style={{ width: 28, height: 22 }}
                        className="mr-3"
                      />
                      <Text className="flex-1 text-base font-medium text-text dark:text-text-secondary">
                        {f.name}
                      </Text>
                      {isSelected && (
                        <Check size={20} color={colorScheme === "dark" ? "#e5e5e5" : "#353535"} />
                      )}
                    </TouchableOpacity>
                  );
                })}
                {folders.length === 0 && (
                  <Text className="text-sm text-neutral-500 dark:text-neutral-400 py-2">
                    No folders yet. Create one in Saved.
                  </Text>
                )}
              </>
            )}
            <View className="gap-2 mt-2">
            <TouchableOpacity
                onPress={() => setFolderPickerVisible(false)}
                className="py-3 rounded-xl border border-border dark:border-border-dark"
              >
                <Text className="text-center text-base font-medium text-text dark:text-text-secondary">
                  Done
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUnsaveArticle}
                disabled={loading}
                className="py-3 rounded-xl border border-red-500"
              >
                <Text className="text-center text-base font-medium text-red-500 dark:text-red-400">
                  Unsave article completely
                </Text>
              </TouchableOpacity>

            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
