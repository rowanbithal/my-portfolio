import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Heart, MessageCircle } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import { useColorScheme } from "nativewind";
import ProfileAvatar from "../components/ProfileAvatar";
import {
  fetchPostComments,
  createPostComment,
  likePostComment,
  unlikePostComment,
  type PostComment,
} from "../../api";

type CommentContextValue = {
  postId: number;
  comments: PostComment[];
  loading: boolean;
  err: string | null;
  tree: CommentTreeNode[];
  replyTo: PostComment | null;
  setReplyTo: (c: PostComment | null) => void;
  input: string;
  setInput: (s: string) => void;
  submitting: boolean;
  loadComments: (silent?: boolean) => Promise<void>;
  /** Call after submit or like to refresh comments without resetting scroll */
  refreshAndRestoreScroll: () => Promise<void>;
  submit: () => Promise<void>;
};

const CommentContext = createContext<CommentContextValue | null>(null);

function useComment() {
  const ctx = useContext(CommentContext);
  if (!ctx) throw new Error("useComment must be used within CommentProvider");
  return ctx;
}

export type CommentTreeNode = {
  comment: PostComment;
  replies: CommentTreeNode[];
};

function buildCommentTree(flat: PostComment[]): CommentTreeNode[] {
  const byParent = new Map<number | null, PostComment[]>();
  byParent.set(null, []);
  for (const c of flat) {
    const key = c.parentCommentId ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(c);
  }
  const sortByCreated = (a: PostComment, b: PostComment) =>
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

  function buildNode(comment: PostComment): CommentTreeNode {
    const children = (byParent.get(comment.id) ?? []).sort(sortByCreated);
    return {
      comment,
      replies: children.map(buildNode),
    };
  }

  const roots = (byParent.get(null) ?? []).sort(sortByCreated);
  return roots.map(buildNode);
}

function toUiDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

type CommentCardProps = {
  comment: PostComment;
  isReply?: boolean;
  postId: number;
  onReply: (c: PostComment) => void;
  onLikeToggle: () => void;
};

function CommentCard({ comment, isReply, postId, onReply, onLikeToggle }: CommentCardProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const iconColour = isDark ? "#ffffff" : "#353535";
  const [liking, setLiking] = useState(false);

  const handleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      if (comment.likedByCurrentUser) {
        await unlikePostComment(postId, comment.id);
      } else {
        await likePostComment(postId, comment.id);
      }
      onLikeToggle();
    } catch {
      // keep state on error
    } finally {
      setLiking(false);
    }
  };

  const likeCount = comment.likeCount ?? 0;
  const replyCount = comment.replyCount ?? 0;

  return (
    <View
      className={`bg-background dark:bg-background-dark pl-7 pr-7 pt-4 pb-3 z-0 border-b border-border dark:border-border-dark ${isReply ? "ml-6 border-l border-l-border dark:border-l-border-dark" : "border-t"}`}
    >
      <View className="flex-row justify-between items-center mb-2">
        <View className="flex-row items-center gap-3">
          <ProfileAvatar
            userId={comment.userId}
            size={40}
            imageUri={undefined}
            className="bg-primary dark:bg-primary-dark"
          />
          <View>
            <Text className="font-semibold text-base text-text dark:text-text-secondary">
              {comment.name || comment.username || "Anonymous"}
            </Text>
            <Text className="text-xs text-text-secondary-dark dark:text-text-secondary">
              @{comment.username || "user"}
            </Text>
          </View>
        </View>
        <Text className="text-xs text-text-secondary-dark dark:text-text-secondary">
          {toUiDate(comment.createdAt)}
        </Text>
      </View>
      <View className="mb-2">
        <Text className="text-text dark:text-text-secondary text-sm font-medium">
          {comment.body}
        </Text>
      </View>
      <View className="flex-row items-center gap-6 ml-auto">
        <TouchableOpacity
          onPress={handleLike}
          disabled={liking}
          activeOpacity={0.8}
          className="flex-col items-center gap-0.5"
        >
          <Heart
            size={18}
            color={comment.likedByCurrentUser ? "red" : iconColour}
            fill={comment.likedByCurrentUser ? "red" : "transparent"}
            strokeWidth={2.5}
          />
          <Text className="text-xs text-text dark:text-text-secondary">{likeCount}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onReply(comment)}
          activeOpacity={0.8}
          className="flex-col items-center gap-0.5"
        >
          <MessageCircle size={18} color={iconColour} strokeWidth={2.5} />
          <Text className="text-xs text-text dark:text-text-secondary">{replyCount}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

type CommentTreeBranchProps = {
  node: CommentTreeNode;
  postId: number;
  onReply: (c: PostComment) => void;
  onLikeToggle: () => void;
  depth: number;
};

function CommentTreeBranch({
  node,
  postId,
  onReply,
  onLikeToggle,
  depth,
}: CommentTreeBranchProps) {
  const isReply = depth > 0;
  return (
    <View key={node.comment.id}>
      <CommentCard
        comment={node.comment}
        isReply={isReply}
        postId={postId}
        onReply={onReply}
        onLikeToggle={onLikeToggle}
      />
      {node.replies.length > 0 ? (
        <View className={depth > 0 ? "ml-6 border-l border-l-border dark:border-l-border-dark" : ""}>
          {node.replies.map((child) => (
            <CommentTreeBranch
              key={child.comment.id}
              node={child}
              postId={postId}
              onReply={onReply}
              onLikeToggle={onLikeToggle}
              depth={depth + 1}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function CommentProvider({
  postId,
  children,
}: {
  postId: number;
  children: React.ReactNode;
}) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const loadComments = useCallback(async (silent = false) => {
    if (!postId || Number.isNaN(postId)) return;
    try {
      if (!silent) {
        setErr(null);
        setLoading(true);
      }
      const list = await fetchPostComments(postId);
      setComments(list);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load comments");
      setComments([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [postId]);

  /** Refresh comments without showing loading spinner, so scroll position is preserved */
  const refreshAndRestoreScroll = useCallback(async () => {
    await loadComments(true);
  }, [loadComments]);

  useEffect(() => {
    loadComments(false);
  }, [loadComments]);

  const tree = useMemo(() => buildCommentTree(comments), [comments]);

  const submit = useCallback(async () => {
    const text = input.trim();
    if (!text || !postId || Number.isNaN(postId)) return;

    setInput("");
    setReplyTo(null);
    setSubmitting(true);

    try {
      await createPostComment(postId, {
        body: text,
        parentCommentId: replyTo?.id ?? null,
      });
      await refreshAndRestoreScroll();
    } catch (e: any) {
      setErr(e?.message ?? "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  }, [postId, input, replyTo, refreshAndRestoreScroll]);

  const value: CommentContextValue = useMemo(
    () => ({
      postId,
      comments,
      loading,
      err,
      tree,
      replyTo,
      setReplyTo,
      input,
      setInput,
      submitting,
      loadComments,
      refreshAndRestoreScroll,
      submit,
    }),
    [postId, comments, loading, err, tree, replyTo, input, submitting, loadComments, refreshAndRestoreScroll, submit]
  );

  return (
    <CommentContext.Provider value={value}>
      {children}
    </CommentContext.Provider>
  );
}

export function CommentInput() {
  const { replyTo, setReplyTo, input, setInput, submitting, submit } = useComment();

  return (
    <View className="px-4 pt-3 pb-4 bg-background dark:bg-background-dark border-t border-border dark:border-border-dark">
      {replyTo ? (
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-text dark:text-text-secondary text-sm">
            Replying to{" "}
            <Text className="font-semibold">{replyTo.name || replyTo.username}</Text>
          </Text>
          <TouchableOpacity onPress={() => setReplyTo(null)} activeOpacity={0.8}>
            <Text className="text-blue-600 dark:text-blue-400 text-sm">Cancel</Text>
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
          className="flex-1 text-base font-medium bg-surface dark:bg-surface-dark text-text dark:text-text-secondary px-3 py-2.5 rounded-2xl border border-border dark:border-border-dark"
        />
        <TouchableOpacity
          onPress={submit}
          disabled={submitting}
          className={`px-4 py-3 rounded-2xl ${submitting ? "opacity-60" : ""} bg-primary dark:bg-primary-dark`}
          activeOpacity={0.85}
        >
          <Text className="text-white dark:text-text-secondary-dark font-semibold">
            {submitting ? "…" : "Post"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function CommentList() {
  const { postId, tree, loading, err, refreshAndRestoreScroll, setReplyTo } = useComment();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <View className="bg-background dark:bg-background-dark">
      {err ? (
        <View className="px-6 py-4">
          <Text className="text-red-500 dark:text-red-400">{err}</Text>
        </View>
      ) : null}

      {loading ? (
        <View className="px-6 py-8 items-center justify-center">
          <ActivityIndicator size="small" color={isDark ? "#e5e5e5" : "#353535"} />
          <Text className="mt-2 text-text dark:text-text-secondary">Loading comments…</Text>
        </View>
      ) : tree.length === 0 ? (
        <View className="px-6 py-8">
          <Text className="text-text-secondary dark:text-text-secondary">
            No comments yet. Be the first to comment.
          </Text>
        </View>
      ) : (
        <View>
          {tree.map((node) => (
            <CommentTreeBranch
              key={node.comment.id}
              node={node}
              postId={postId}
              onReply={setReplyTo}
              onLikeToggle={refreshAndRestoreScroll}
              depth={0}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function Comment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);

  if (Number.isNaN(postId)) {
    return (
      <View className="py-6 px-6">
        <Text className="text-text-secondary dark:text-text-secondary">Invalid post.</Text>
      </View>
    );
  }

  return (
    <CommentProvider postId={postId}>
      <CommentList />
      <CommentInput />
    </CommentProvider>
  );
}
