import React, { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import TopBar from "./topBar";
import PostPage from "./postPage";
import NavBar from "../navBar";
import { CommentProvider, CommentList, CommentInput } from "./Comment";
import {
  ScrollView,
  View,
  Text,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Search, ChevronDown } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { fetchPostByID } from "../../api";

type Tag = {
  id?: number;
  name: string;
  slug?: string;
};

export type PostDto = {
  id: number;
  title: string;
  body?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  createdAt: string;
  userId?: number;
  username: string;
  name?: string;
  avatar?: string;
  tags?: Tag[];
  likedByCurrentUser?: boolean;
};

export default function Header() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);

  const [post, setPost] = useState<PostDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!postId || Number.isNaN(postId)) {
      setErr("Invalid post id");
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        setErr(null);
        setLoading(true);
        const data: PostDto = await fetchPostByID(postId);
        if (!cancelled) setPost(data);
      } catch (e: any) {
        if (!cancelled) setErr(e?.message ?? "Failed to load post");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  return (
    <SafeAreaView className="w-screen h-screen flex-col bg-background dark:bg-background-dark">
      <TopBar postId={post?.id} postCreatorId={post?.userId} />

      <View className="flex-1">
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" />
            <Text className="mt-2 text-text dark:text-text-secondary">
              Loading post…
            </Text>
          </View>
        ) : err ? (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-red-500 dark:text-red-400 text-center">{err}</Text>
          </View>
        ) : !post ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-text dark:text-text-secondary">
              Post not found.
            </Text>
          </View>
        ) : (
          <CommentProvider postId={post.id}>
            <KeyboardAvoidingView
              className="flex-1"
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
            >
              <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 100 }}
                keyboardShouldPersistTaps="handled"
              >
                {React.createElement(PostPage as any, { post })}

                <View className="filter-options flex-row px-6 h-16 w-full items-center justify-between border-t border-border dark:border-border-dark bg-background dark:bg-background-dark">
                  <View className="flex-row items-center">
                    <Text className="font-serif text-xl font-semibold text-text dark:text-text-dark pr-1">
                      Comments:
                    </Text>
                  </View>
                </View>

                <CommentList />
              </ScrollView>

              <CommentInput />
            </KeyboardAvoidingView>
          </CommentProvider>
        )}
      </View>
    </SafeAreaView>
  );
}