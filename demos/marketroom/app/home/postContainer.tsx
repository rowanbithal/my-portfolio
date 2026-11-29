import { bottomInset } from "../../components/FloatingSlot";
import { CREATE_BUTTON_HEIGHT } from "./createButton";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Easing,
  Animated,
  Modal,
} from "react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import Post, { PostType } from "./post";
import { Check, ChevronDown, Search } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { BlurView } from "expo-blur";
import { fetchMe, fetchRecentPosts, fetchTrendingPosts, fetchMostPopularPosts, fetchSearchPosts, fetchUserNews } from "../../api";
import type { DailyDebrief as DailyDebriefType } from "../../api";
import DailyDebrief from "./dailyDebrief";

const SORT_OPTIONS = ["Trending", "Recent", "Most Popular"] as const;

const FEED_SCOPE_OPTIONS = ["Everyone", "Following"] as const;
type FeedScope = (typeof FEED_SCOPE_OPTIONS)[number];

const TABS = [
  "All Posts",
  "Question",
  "Speculation",
  "Explainer",
  "Update",
  "Uncertainty",
  "Answer",
  "Evidence",
  "Tutorial",
] as const;

type Category = (typeof TABS)[number];

export default function PostsContainer() {
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([
    "All Posts",
  ]);
  const tabListRef = useRef<FlatList<Category> | null>(null);

  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]>("Recent");
  const [feedScope, setFeedScope] = useState<FeedScope>("Everyone");
  const followingOnly = feedScope === "Following";
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [sortMenuLayout, setSortMenuLayout] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const sortButtonRef = useRef<View>(null);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const [posts, setPosts] = useState<PostType[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dailyDebrief, setDailyDebrief] = useState<DailyDebriefType | null>(
    null
  );

  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const PAGE_SIZE = 10;

  // Debounce search input (300ms)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Refetch posts when screen gains focus (e.g. back from post page after delete)
  useFocusEffect(
    useCallback(() => {
      setPage(0);
      setPosts([]);
      setHasMore(true);
      setRefreshTrigger((t) => t + 1);
    }, []),
  );

  const OFFSET = 5;
  const BASE_HEIGHT = 35;

  const selectAnims = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(
      TABS.map((t) => [t, new Animated.Value(selectedCategories.includes(t) ? 1 : 0)])
    )
  ).current;

  // when selection changes, animate each tab to its selected/unselected state
  useEffect(() => {
    TABS.forEach((t) => {
      const toValue = selectedCategories.includes(t) ? 1 : 0;

      Animated.timing(selectAnims[t], {
        toValue,
        duration: toValue === 1 ? 140 : 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }, [selectedCategories]);

  const toggleCategory = (tab: Category, index: number) => {
    setSelectedCategories((prev) => {
      if (tab === "All Posts") return ["All Posts"];

      let next = prev.includes("All Posts") ? [] : [...prev];
      next = next.includes(tab)
        ? next.filter((c) => c !== tab)
        : [...next, tab];

      if (next.length === 0) next = ["All Posts"];

      tabListRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.5,
      });

      return next;
    });
  };

  // Reset pagination when filters or search change
  useEffect(() => {
    setPosts([]);
    setPage(0);
    setHasMore(true);
  }, [sortBy, selectedCategories, followingOnly, debouncedSearchQuery]);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const me = await fetchMe();
        if (!me?.id || !alive) return;
        const data = await fetchUserNews(me.id, 30, true);
        if (!alive) return;
        setDailyDebrief(data?.dailyDebrief ?? null);
      } catch {
        if (alive) setDailyDebrief(null);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // Load paginated posts (feed or search)
  const isSearchMode = debouncedSearchQuery.trim().length > 0;

  useEffect(() => {
    const loadPosts = async () => {
      if (loading) return;
      if (!hasMore && page !== 0) return;

      try {
        setLoading(true);
        setErr(null);

        let res: { content: PostType[]; last: boolean };
        if (isSearchMode) {
          res = await fetchSearchPosts(
            debouncedSearchQuery.trim(),
            page,
            PAGE_SIZE,
            true,
            followingOnly,
          );
        } else if (sortBy === "Trending") {
          res = await fetchTrendingPosts(7, page, PAGE_SIZE, true, followingOnly);
        } else if (sortBy === "Most Popular") {
          res = await fetchMostPopularPosts(page, PAGE_SIZE, true, followingOnly);
        } else {
          res = await fetchRecentPosts(100, page, PAGE_SIZE, true, followingOnly);
        }

        const newPosts = (res.content ?? []) as PostType[];

        const categoriesFilter =
          selectedCategories.includes("All Posts") ||
          selectedCategories.length === 0
            ? undefined
            : selectedCategories;

        const filtered = !categoriesFilter
          ? newPosts
          : newPosts.filter((post) =>
              post.tags?.some((tag) =>
                categoriesFilter.includes(tag.name as Category)
              )
            );

        if (page === 0) {
          setPosts(filtered);
        } else {
          setPosts((prev) => [...prev, ...filtered]);
        }
        setHasMore(!res.last);
      } catch (e: any) {
        console.error("Failed to load posts:", e?.message);
        setErr(e?.message ?? "Failed to load posts");
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, [page, selectedCategories, sortBy, refreshTrigger, followingOnly, isSearchMode, debouncedSearchQuery]);

  // 🔹 This was at the top before — now it becomes the FlatList header
  const renderHeader = () => (
    <View>
      {/* CATEGORY TABS */}
      {/* DAILY BRIEF CARDS */}
      <DailyDebrief debrief={dailyDebrief} />

      <View className="border-t-[0.7px] border-border dark:border-border-dark">
        <FlatList
          ref={tabListRef}
          data={TABS}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 8,
            marginVertical: 15,
            alignItems: "center",
          }}
          renderItem={({ item: tab, index }) => {
            const isSelected = selectedCategories.includes(tab);
            const anim = selectAnims[tab];

            const animatedHeight = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [BASE_HEIGHT, BASE_HEIGHT + OFFSET],
            });

            const contentTranslateY = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, OFFSET / 1.65],
            });

            return (
              <View style={{ height: BASE_HEIGHT }} className="mx-2">
                {/* offset copy */}
                <View
                  className="absolute left-0 right-0"
                  style={{ transform: [{ translateY: OFFSET }] }}
                >
                  <View
                    className={
                      "rounded-xl " +
                      (isSelected
                        ? "bg-[#222222] dark:bg-[#cfcfcf]"
                        : "bg-[#dcdcdc] dark:bg-black")
                    }
                    style={{ height: BASE_HEIGHT }}
                  />
                </View>

                <Pressable
                  onPress={() => toggleCategory(tab, index)}
                  role="tab"
                  aria-selected={isSelected}
                >
                  <Animated.View
                    className={`px-4 py-1 rounded-xl ${
                      isSelected
                        ? "bg-primary dark:bg-primary-dark"
                        : "bg-primary-dark dark:bg-primary"
                    }`}
                    style={{ height: animatedHeight }}
                  >
                    <Animated.View
                      style={{
                        height: BASE_HEIGHT- OFFSET,
                        transform: [{ translateY: contentTranslateY }],
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        className={`font-serif text-lg font-semibold ${
                          isSelected
                            ? "text-text-secondary dark:text-text-secondary-dark"
                            : "text-text dark:text-text-dark"
                        }`}
                      >
                        {tab}
                      </Text>
                    </Animated.View>
                  </Animated.View>
                </Pressable>
              </View>
            );
          }}
        />
      </View>

      {/* SORT BAR + FEED SCOPE (row 1), then SEARCH (row 2) */}
      <View className="filter-options w-full border-t border-border dark:border-border-dark bg-background dark:bg-background-dark px-6 py-3 gap-3">
        {/* Row 1: Feed scope + Sort dropdown */}
        <View className="flex-row items-center justify-between w-full">

          <View ref={sortButtonRef} className="relative" collapsable={false}>
            <Pressable
              onPress={() => {
                sortButtonRef.current?.measureInWindow((x, y, width, height) => {
                  setSortMenuLayout({ x, y, width, height });
                  setShowSortMenu(true);
                });
              }}
              className="flex-row items-center"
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
          </View>

          <View className="flex-row rounded-xl bg-surface dark:bg-surface-dark border border-border dark:border-border-dark overflow-hidden">
            {FEED_SCOPE_OPTIONS.map((option) => {
              const selected = feedScope === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setFeedScope(option)}
                  className={`px-3 py-2 ${selected ? "bg-primary dark:bg-primary-dark" : ""}`}
                >
                  <Text
                    className={`font-medium text-sm ${
                      selected
                        ? "text-text-secondary dark:text-text-secondary-dark"
                        : "text-text dark:text-text-dark"
                    }`}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Modal
          visible={showSortMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSortMenu(false)}
        >
          <Pressable
            className="flex-1"
            onPress={() => setShowSortMenu(false)}
          >
            {sortMenuLayout && (
              <View
                style={{
                  position: "absolute",
                  top: sortMenuLayout.y + sortMenuLayout.height + 4,
                  left: sortMenuLayout.x,
                }}
                onStartShouldSetResponder={() => true}
              >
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
                        className="px-4 py-2 flex-row items-center justify-between"
                      >
                        <Text className="text-lg text-text dark:text-text-dark">
                          {option}
                        </Text>
                        {selected && <Check size={18} color={isDark ? "#e5e5e5" : "#333"} />}
                      </Pressable>
                    );
                  })}
                </BlurView>
              </View>
            )}
          </Pressable>
        </Modal>

        {/* Row 2: Search bar */}
        <View className="flex-row w-full items-center bg-surface dark:bg-surface-dark px-4 py-2 rounded-2xl border border-border dark:border-border-dark">
          <Search size={20} color="gray" />
          <TextInput
            placeholder="Search posts..."
            placeholderTextColor="#888"
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="pb-[2px] ml-2 flex-1 text-xl font-medium text-text dark:text-text-secondary"
          />
        </View>
      </View>

      {/* Error state */}
      {err && (
        <View className="p-4">
          <Text className="text-red-500 dark:text-red-400">{err}</Text>
        </View>
      )}
    </View>
  );

  const renderFooter = () =>
    loading ? (
      <View className="py-6">
        <ActivityIndicator size="large" />
      </View>
    ) : null;

  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => <Post post={item} />}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (hasMore && !loading) {
          setPage((p) => p + 1);
        }
      }}
      ListHeaderComponent={renderHeader()}
      contentContainerStyle={{
        // Clear of the tab bar and the floating create button.
        paddingBottom: bottomInset({ fabHeight: CREATE_BUTTON_HEIGHT }),
      }}
    />
  );
}
