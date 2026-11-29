import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Search,
  ChevronDown,
  Heart,
  MessageCircle,
  Share,
} from "lucide-react-native";

import TopBar from "./topbar";
import NavBar from "../navBar";
import ProfileAvatar from "../components/ProfileAvatar";

import {
  fetchArticleSummary,
  ArticleSummaryResponse,
  fetchArticleComments,
  createArticleComment,
} from "../../api";
import { useColorScheme } from "nativewind";

type PropsRoute = {
  params?: {
    uuid?: string;
  };
};

type UiComment = {
  id: string;
  name: string;
  handle: string;
  date: string;
  text: string;
  likes: number;
  replies: number;
  userId?: number;
  avatar?: string | null;
};

/** MarketAux scores are -1..1 per entity; we show the same scale for the article average. */
function sentimentUiFromScore(score: number | null | undefined) {
  if (score == null || Number.isNaN(score)) return null;
  const rounded = score.toFixed(2);
  let label = "Neutral";
  let tone = "text-neutral-400";
  if (score > 0.05) {
    label = "Positive";
    tone = "text-green-500 dark:text-green-400";
  } else if (score < -0.05) {
    label = "Negative";
    tone = "text-red-500 dark:text-red-400";
  }
  return { label, tone, rounded };
}

export default function ArticleDetailScreen() {
  const route = useRoute<any>() as PropsRoute;
  const uuid = route?.params?.uuid?.trim();

  const [loading, setLoading] = useState(true);
  const [article, setArticle] = useState<ArticleSummaryResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { colorScheme, setColorScheme } = useColorScheme();

  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";

  const [comments, setComments] = useState<UiComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsErr, setCommentsErr] = useState<string | null>(null);

  // reply UI (optional)
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");

  const imageUrl = useMemo(() => (article?.imageUrl ?? "").trim(), [article]);

  const articleSentiment = useMemo(
    () => sentimentUiFromScore(article?.sentimentScore),
    [article?.sentimentScore],
  );

  const toUiDate = (iso?: string) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleString();
    } catch {
      return iso;
    }
  };

  const mapApiCommentToUi = (x: any): UiComment => {
    // Be defensive: backend DTO shape may evolve.
    const id = String(x?.id ?? x?.commentId ?? x?.uuid ?? `c-${Math.random()}`);
    const name = String(
      x?.user?.name ??
        x?.user?.username ??
        x?.username ??
        x?.name ??
        x?.userEmail ??
        "User",
    );
    const handle = String(
      x?.user?.handle ??
        x?.user?.username ??
        x?.username ??
        (x?.userEmail ? `@${String(x.userEmail).split("@")[0]}` : "@user"),
    );
    const text = String(x?.content ?? x?.body ?? x?.text ?? "").trim();
    const date = toUiDate(
      x?.createdAt ?? x?.created_at ?? x?.created ?? x?.timestamp,
    );
    const likes = Number(x?.likes ?? 0);
    const replies = Number(x?.replies ?? x?.replyCount ?? 0);

    const userId =
      x?.user?.id != null
        ? Number(x.user.id)
        : x?.userId != null
          ? Number(x.userId)
          : undefined;
    const avatarUrl =
      typeof x?.user?.profileImageUrl === "string"
        ? x.user.profileImageUrl.trim()
        : typeof x?.profileImageUrl === "string"
          ? x.profileImageUrl.trim()
          : null;

    return {
      id,
      name,
      handle,
      date: date || "",
      text,
      likes: Number.isFinite(likes) ? likes : 0,
      replies: Number.isFinite(replies) ? replies : 0,
      userId: userId || undefined,
      avatar: avatarUrl || null,
    };
  };

  useEffect(() => {
    if (!uuid) return;

    let alive = true;
    (async () => {
      try {
        setErr(null);
        setLoading(true);
        const s = await fetchArticleSummary(uuid);
        if (!alive) return;
        setArticle(s ?? null);
      } catch (e: any) {
        if (!alive) return;
        setErr(e?.message ?? "Failed to load article");
        setArticle(null);
      } finally {
        if (alive) setLoading(false);
      }

      // comments fetch (non-blocking for article render)
      try {
        if (!alive) return;
        setCommentsErr(null);
        setCommentsLoading(true);
        const list = await fetchArticleComments(uuid);
        if (!alive) return;
        const arr = Array.isArray(list) ? list : [];
        setComments(arr.map(mapApiCommentToUi));
      } catch (e: any) {
        if (!alive) return;
        setCommentsErr(e?.message ?? "Failed to load comments");
        setComments([]);
      } finally {
        if (alive) setCommentsLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [uuid]);

  const filteredComments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return comments;
    return comments.filter((c) => {
      const hay = `${c.name} ${c.handle} ${c.text}`.toLowerCase();
      return hay.includes(q);
    });
  }, [comments, search]);

  const submit = async () => {
    const text = input.trim();
    if (!text || !uuid || !article) return;

    const tempId = `tmp-${Date.now()}`;
    const optimistic: UiComment = {
      id: tempId,
      name: "You",
      handle: "@you",
      date: "Just now",
      text,
      likes: 0,
      replies: 0,
    };

    setInput("");
    setReplyTo(null);
    setSubmitting(true);
    setComments((prev) => [optimistic, ...prev]);

    try {
      await createArticleComment(uuid, {
        articleTitle: article.title ?? "",
        articleUrl: article.url ?? "",
        body: text,
        parentCommentId: replyTo?.id ? Number(replyTo.id) : null,
      });

      const list = await fetchArticleComments(uuid);
      const arr = Array.isArray(list) ? list : [];
      setComments(arr.map(mapApiCommentToUi));
    } catch (e: any) {
      // rollback optimistic
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      setCommentsErr(e?.message ?? "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const CommentCard = ({ c }: { c: UiComment }) => (
    <View className="bg-background dark:bg-background-dark pl-7 pr-7 pt-6 pb-2 mt-5 z-0 border-y-[0.7px] border-border dark:border-border-dark">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-3">
        <View className="flex-row items-center space-x-2">
          <View className="mr-2">
            <ProfileAvatar
              userId={c.userId}
              size={56}
              imageUri={c.avatar}
              className="bg-[#353535]"
            />
          </View>

          <View>
            <Text className="font-semibold text-xl text-text dark:text-text-dark">
              {c.name}
            </Text>
            <Text className="text-text dark:text-text-dark text-md">
              {c.handle}
            </Text>
          </View>
        </View>

        <Text className="text-text dark:text-text-dark text-md">{c.date}</Text>
      </View>

      {/* Content */}
      <View className="mb-3">
        <Text className="mt-2 text-text dark:text-text-dark text-base font-medium">
          {c.text}
        </Text>
      </View>

      {/* Footer icons */}
      <View className="flex-row items-center gap-6 mt-2 justify-end">
        <View className="flex-col items-center gap-1">
          <Heart size={22} color={iconColour} strokeWidth={2.5} />
          <Text className="text-text dark:text-text-dark text-sm">
            {c.likes}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setReplyTo({ id: c.id, name: c.name })}
          activeOpacity={0.8}
          className="flex-col items-center gap-1"
        >
          <MessageCircle size={22} color={iconColour} strokeWidth={2.5} />
          <Text className="text-text dark:text-text-dark text-sm">
            {c.replies}
          </Text>
        </TouchableOpacity>
        <View className="flex-col items-center gap-1">
          <Share size={22} color={iconColour} strokeWidth={2.5} />
          <Text className="text-text dark:text-text-dark text-sm"> </Text>
        </View>
      </View>
    </View>
  );


  return (
    <SafeAreaView className="w-screen h-screen flex-col bg-background dark:bg-background-dark">
      <TopBar
        articleTitle={article?.title}
        articleUrl={article?.url}
        articleImageUrl={article?.imageUrl}
      />

      <View className="flex-1">
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={iconColour} />
            <Text className="mt-2 text-text dark:text-text-secondary">
              Loading article…
            </Text>
          </View>
        ) : err ? (
          <View className="flex-1 items-center justify-center px-6"></View>
        ) : !article ? (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-text dark:text-text-secondary">
              Article not found.
            </Text>
          </View>
        ) : (
          <ScrollView>
            {/* keep article image at top */}
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                className="w-full h-56"
                resizeMode="cover"
              />
            ) : null}

            {/* Article content */}
            <View className="px-6 py-5">
              <Text className="text-neutral-500 dark:text-neutral-400">
                {article.source ?? "News"}
              </Text>

              <Text className="mt-2 font-serif text-3xl font-semibold text-text dark:text-text-dark">
                {article.title}
              </Text>

              <TouchableOpacity
                className="mt-3"
                onPress={() => article.url && Linking.openURL(article.url)}
                activeOpacity={0.8}
              >
                <Text className="text-blue-600 dark:text-blue-400 text-base">
                  Open original article
                </Text>
              </TouchableOpacity>

              {articleSentiment ? (
                <View className="mt-4 flex-row items-center flex-wrap gap-2">
                  <Text className="text-neutral-500 dark:text-neutral-400 text-sm">Sentiment</Text>
                  <Text
                    className={`text-base font-semibold ${articleSentiment.tone}`}
                  >
                    {articleSentiment.label}
                  </Text>
                  <Text className="text-neutral-500 dark:text-neutral-400 text-sm">
                    ({articleSentiment.rounded}, avg. across entities)
                  </Text>
                </View>
              ) : null}

              <View className="mt-5 p-5 rounded-3xl bg-[#111111] dark:bg-surface-dark border border-border dark:border-border-dark">
                <Text className="text-neutral-300 font-semibold mb-2 text-xl">
                  Summary
                </Text>
                <Text className="text-neutral-200 text-base font-semibold">
                  {article.summary?.trim() || "No summary available."}
                </Text>
              </View>
            </View>

            {/* posts-style filter bar */}
            <View className="filter-options flex-row px-6 h-16 w-full items-center justify-between border-t border-border dark:border-border-dark bg-background dark:bg-background-dark">
              <View className="flex-row items-center">
                <Text className="font-serif text-xl font-semibold text-text dark:text-text-dark pr-1">
                  Comments:
                </Text>
              </View>
            </View>

            {/* comment input */}
            <View className="px-6 pt-4 pb-5 border-b border-border dark:border-border-dark bg-background dark:bg-background-dark">
              {replyTo ? (
                <View className="mb-3 flex-row items-center justify-between">
                  <Text className="text-text dark:text-text-dark text-base">
                    Replying to{" "}
                    <Text className="font-semibold">{replyTo.name}</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setReplyTo(null)}
                    activeOpacity={0.8}
                  >
                    <Text className="text-blue-600 dark:text-blue-400 text-base">Cancel</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <View className="flex-row items-center gap-2">
                <TextInput
                  value={input}
                  onChangeText={setInput}
                  placeholder={replyTo ? "Write a reply…" : "Add a comment…"}
                  placeholderTextColor="#888"
                  editable={!submitting}
                  className="ml-2 flex-1 text-xl font-medium bg-primary-dark dark:bg-surface-dark text-[#353535] dark:text-text-dark px-3 py-2 rounded-2xl border border-border dark:border-border-dark"
                />
                <TouchableOpacity
                  onPress={submit}
                  disabled={submitting}
                  className={`px-4 py-3 rounded-2xl ${submitting ? "bg-[#777777]" : "bg-[#353535] dark:bg-primary-dark"}`}
                  activeOpacity={0.85}
                >
                  <Text className="text-white dark:text-text font-semibold">
                    {submitting ? "Posting…" : "Post"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View>
              {commentsLoading ? (
                <View className="px-6 py-6 items-center justify-center">
                  <ActivityIndicator size="small" color={iconColour} />
                  <Text className="mt-2 text-text dark:text-text-secondary">
                    Loading comments…
                  </Text>
                </View>
              ) : filteredComments.length === 0 ? (
                <View className="px-6 py-6">
                  <Text className="text-text dark:text-text-secondary">
                    No comments yet.
                  </Text>
                </View>
              ) : (
                filteredComments.map((c) => <CommentCard key={c.id} c={c} />)
              )}

              <View className="h-32" />
            </View>
          </ScrollView>
        )}
      </View>

      <NavBar />
    </SafeAreaView>
  );
}
