import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
} from "react-native";
import React, { useRef, useState, useMemo } from "react";
import Post, { PostType } from "../home/post";
import { Check, ChevronDown, Search } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { BlurView } from "expo-blur";

const SORT_OPTIONS = ["Trending", "Recent", "Most Popular"] as const;


type Props = {
  posts: PostType[];
  loading?: boolean;
  err?: string | null;
  /**
   * If `false`, this component will render posts using plain Views (no FlatList),
   * which avoids nesting a VirtualizedList inside a parent ScrollView.
   */
  useVirtualizedList?: boolean;
};

export default function PostsContainer({
  posts,
  loading = false,
  err = null,
  useVirtualizedList = true,
}: Props) {
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(0);

  const [sortBy, setSortBy] =
    useState<(typeof SORT_OPTIONS)[number]>("Trending");
  const [showSortMenu, setShowSortMenu] = useState(false);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";


  // 🔁 Derive filtered + sorted posts from props
  const processedPosts = useMemo(() => {
    if (!posts || posts.length === 0) return [];

    let result = posts;

    // Sort
    const sorted = [...result];
    sorted.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      const likesA = a.likes ?? 0;
      const likesB = b.likes ?? 0;

      switch (sortBy) {
        case "Recent":
          return dateB - dateA; // newest first
        case "Most Popular":
          return likesB - likesA; // most likes
        case "Trending":
        default:
          // Simple heuristic: likes + recency
          const scoreA = likesA * 2 + dateA / 1e11;
          const scoreB = likesB * 2 + dateB / 1e11;
          return scoreB - scoreA;
      }
    });

    return sorted;
  }, [posts, sortBy]);

  return (
    <View>

      {/* FILTER + SEARCH BAR */}
      <View className="filter-options flex-row px-6 h-16 w-full items-center justify-between bg-background dark:bg-background-dark">
        {/* Sort dropdown */}
        <View className="relative">
          <Pressable
            onPress={() => setShowSortMenu((prev) => !prev)}
            className="flex-row items-center"
            hitSlop={8}
          >
            <Text className="font-serif text-xl font-semibold text-text dark:text-text-secondary">
              {sortBy}
            </Text>
            <ChevronDown
              size={16}
              color={isDark ? "#e5e5e5" : "gray"}
              style={{ marginLeft: 4 }}
            />
          </Pressable>

          {showSortMenu && (
            <View className="absolute top-12 left-0 z-50">
              <BlurView
                intensity={40}
                tint={isDark ? "dark" : "light"}
                className="rounded-2xl overflow-hidden border border-border dark:border-border-dark w-40"
              >
                {SORT_OPTIONS.map((option) => {
                  const selected = option === sortBy;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => {
                        setSortBy(option);
                        setShowSortMenu(false);
                      }}
                      className={`flex-row items-center justify-between px-4 py-2 ${
                        selected
                          ? "bg-background-dark/50 dark:bg-background/40"
                          : "bg-transparent"
                      }`}
                    >
                      <Text
                        className={`text-lg ${
                          selected
                            ? "text-black dark:text-text-secondary"
                            : "text-black dark:text-text-secondary"
                        }`}
                      >
                        {option}
                      </Text>

                      {selected && (
                        <Check
                          size={18}
                          color={isDark ? "#e5e5e5" : "#111827"}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </BlurView>
            </View>
          )}
        </View>

        {/* Search box (still not wired up) */}
        <View className="flex-row w-60 items-center bg-surface dark:bg-surface-dark px-4 py-1 rounded-2xl border border-border dark:border-border-dark">
          <Search size={20} color="gray" />
          <TextInput
            placeholder="Search"
            placeholderTextColor="#888"
            className="ml-2 flex-1 text-xl font-medium text-text dark:text-text-secondary"
          />
        </View>
      </View>

      {/* POSTS FEED */}
      {useVirtualizedList ? (
        <FlatList
          data={processedPosts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => <Post post={item} />}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasMore && !loading) {
              setPage((p) => p + 1);
            }
          }}
          contentContainerStyle={{
            paddingBottom: 40,
          }}
        />
      ) : (
        <View className="pb-10">
          {processedPosts.map((item) => (
            <Post key={item.id.toString()} post={item} />
          ))}
        </View>
      )}
    </View>
  );
}