import { useColorScheme } from "nativewind";
import React, { Fragment, useState } from "react";
import { View, Text, TouchableOpacity, Pressable } from "react-native";
import { Heart, MessageCircle, Share } from "lucide-react-native";
import { Link } from "expo-router";
import ProfileAvatar from "../components/ProfileAvatar";
import { likePost, unlikePost } from "../../api";

export type Tag = {
  id?: number;
  name: string;
  slug?: string;
};

export type assetTag = {
  id?: number;
  assetName: string;
  symbol?: string;
};

export type PostType = {
  id: number;
  title: string;
  body?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  createdAt: string;
  userId?: number;
  username?: string;
  name?: string;
  avatar?: string;
  tags?: Tag[];
  assetTags?: assetTag[];
  likedByCurrentUser?: boolean;
};

type Props = {
  post: PostType;
};

export default function Post({ post }: Props) {
  const [liked, setLiked] = useState(post.likedByCurrentUser ?? false);
  const [likes, setLikes] = useState(post.likes ?? 0);

  const { colorScheme } = useColorScheme();
  const iconColour = colorScheme === "dark" ? "#ffffff" : "#353535";

  const toggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikes((prev) => prev + (nextLiked ? 1 : -1));
    try {
      if (nextLiked) await likePost(post.id);
      else await unlikePost(post.id);
    } catch {
      setLiked(liked);
      setLikes((prev) => prev + (nextLiked ? -1 : 1));
    }
  };

  const tagColors: Record<string, string> = {
    Speculation: "#D1ECFD",
    Charts: "#FFC0C1",
    Finance: "#FDD1D2",
    Meme: "#FFE6B3",
    Tech: "#FDD1D2",
    Healthcare: "#FFE6B3",
    Analysis: "#CCCEFF",
  };

  return (
    <View className="bg-background dark:bg-background-dark pl-7 pr-7 pt-6 pb-2 mb-5 border-t border-border dark:border-border-dark">
      {/* HEADER */}
      <View className="flex-row justify-between items-center mb-3">
        <View className="flex-row items-center gap-4">
          <ProfileAvatar
            userId={post.userId}
            size={50}
            imageUri={post.avatar}
          />
          <Link
            href={{
              pathname: "../profilePage/[id]",
              params: { id: post.userId },
            }}
          >
            <View>
              <Text className="font-semibold text-xl text-text dark:text-text-secondary">
                {post.name ?? "Anonymous"}
              </Text>
              <Text className="text-sm text-text-secondary-dark dark:text-text-secondary">
                @{post.username ?? ""}
              </Text>
            </View>
          </Link>
        </View>

        <Text className="text-sm text-text-secondary-dark dark:text-text-secondary">
          {new Date(post.createdAt).toLocaleDateString()}
        </Text>
      </View>

      {/* CONTENT */}
      <Link
        className="mb-3 flex-row"
        href={{
          pathname: "/post/[id]",
          params: { id: String(post.id) },
        }}
      >
        <View>
          <Text className="text-xl font-semibold text-text dark:text-text-secondary">
            {post.title ?? "Untitled"}
          </Text>
          <Text className="mt-2 text-base font-medium text-text dark:text-text-secondary">
            {post.body ?? ""}
          </Text>
        </View>
      </Link>

      {/* FOOTER */}
      <View className="flex-row mt-2">
        {/* TAGS */}
        <View className="flex-col flex-1">
        <View className="flex-1 items-center flex-row gap-2 flex-wrap pb-4">
        {(post as { assetTags?: { symbol?: string }[] }).assetTags
              ?.map((t) => (typeof t.symbol === "string" ? t.symbol.trim() : ""))
              .filter(Boolean)
              .map((symbol, index, arr) => {
                const ticker = symbol.toUpperCase();
                return (
                  <Fragment key={`${ticker}-${index}`}>
                    <Link
                      href={{
                        pathname: "/asset/[ticker]",
                        params: { ticker },
                      }}
                      asChild
                    >
                      <Pressable hitSlop={6}>
                        <Text className="text-text dark:text-text-dark font-semibold">
                          {symbol}
                        </Text>
                      </Pressable>
                    </Link>
                    {index < arr.length - 1 ? (
                      <Text className="text-text dark:text-text-dark font-semibold">
                        {" "}
                        •{" "}
                      </Text>
                    ) : null}
                  </Fragment>
                );
              })}
          </View>
          <View className="flex-1 items-center flex-row flex-wrap">
            <Text className="font-medium text-[#3B66D9] dark:text-[#8fb0ff]">
              {(post.tags ?? [])
                .map((tag) => tag.name)
                .filter(Boolean)
                .join(" • ")}
            </Text>
          </View>
        </View>

        {/* ACTIONS */}
        <View className="flex-col">
          <View className="flex-1" />
          <View className="justify-end flex-row items-center gap-6">
            <View className="flex-col items-center gap-1">
              <TouchableOpacity hitSlop={6} onPress={toggleLike}>
                <Heart
                  size={22}
                  color={liked ? "red" : iconColour}
                  fill={liked ? "red" : "transparent"}
                  strokeWidth={2.5}
                />
              </TouchableOpacity>
              <Text className="text-sm text-text dark:text-text-secondary">
                {likes}
              </Text>
            </View>

            <View className="flex-col items-center gap-1">
              <MessageCircle size={22} color={iconColour} strokeWidth={2.5} />
              <Text className="text-sm text-text dark:text-text-secondary">
                {post.comments ?? 0}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
