import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ImageSourcePropType } from "react-native";

export type SavedFolder = {
  id: string;
  name: string;
  /** @deprecated Use icon for folder icon image. Kept for backward compat. */
  color?: string;
  /** Folder icon variant id (e.g. 'gray', 'blue'). Used to show folder icon image. */
  icon?: string;
};

/** Folder icon options: id and image source for the create-folder picker and grid. */
export const FOLDER_ICONS = [
  { id: "gray", label: "Gray" },
  { id: "blue", label: "Blue" },
  { id: "purple", label: "Purple" },
  { id: "red", label: "red" },
  { id: "pink", label: "Pink" },
  { id: "green", label: "Green" },
] as const;

/** Static require() map for Metro. Use getFolderIconSource(iconId) to resolve. */
const FOLDER_ICON_SOURCES: Record<string, ImageSourcePropType> = {
  gray: require("./folder gray.png"),
  blue: require("./folder blue.png"),
  purple: require("./folder purple.png"),
  red: require("./folder red.png"),
  pink: require("./folder pink.png"),
  green: require("./folder green.png"),
};

const GRAY_FOLDER_SOURCE = require("./folder gray.png");

export function getFolderIconSource(iconId: string | undefined): ImageSourcePropType {
  if (!iconId) return GRAY_FOLDER_SOURCE;
  return FOLDER_ICON_SOURCES[iconId] ?? GRAY_FOLDER_SOURCE;
}

export const SAVED_FOLDERS_KEY = "saved_folders";
export const SAVED_ARTICLE_FOLDERS_KEY = "saved_article_folders";

export function timeAgoFromIso(iso?: string): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const diffMs = Date.now() - t;
  const diffMins = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

export async function loadFolders(): Promise<SavedFolder[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_FOLDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveFolders(folders: SavedFolder[]): Promise<void> {
  await AsyncStorage.setItem(SAVED_FOLDERS_KEY, JSON.stringify(folders));
}

export async function loadArticleFolderMap(): Promise<Record<string, string | null>> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_ARTICLE_FOLDERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveArticleFolderMap(
  map: Record<string, string | null>,
): Promise<void> {
  await AsyncStorage.setItem(SAVED_ARTICLE_FOLDERS_KEY, JSON.stringify(map));
}
