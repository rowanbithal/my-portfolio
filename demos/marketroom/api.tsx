import axios from "axios";
import { Platform } from "react-native";
import * as NativeSecureStore from "expo-secure-store";

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  mockAdapter,
  mockLogout,
  mockRestoreSession,
  setMockAvatar,
} from "./mock/server";
import "./mock/webPolyfills";

/**
 * Mock mode (the default on web) answers every API call in the browser from
 * seeded sample data - see mock/server.ts. Set EXPO_PUBLIC_MOCK=0 and
 * EXPO_PUBLIC_API_BASE to point the web build at a real backend instead.
 */
export const MOCK_MODE =
  Platform.OS === "web"
    ? process.env.EXPO_PUBLIC_MOCK !== "0"
    : process.env.EXPO_PUBLIC_MOCK === "1";

const BASE = process.env.EXPO_PUBLIC_API_BASE ?? "";
const TOKEN_KEY = "authToken";
const USER_KEY = "currentUser";

// expo-secure-store has no web implementation; fall back to AsyncStorage
// (localStorage) there. Native builds keep using the keychain/keystore.
const SecureStore =
  Platform.OS === "web"
    ? {
        getItemAsync: (k: string) => AsyncStorage.getItem(`secure:${k}`),
        setItemAsync: (k: string, v: string) =>
          AsyncStorage.setItem(`secure:${k}`, v),
        deleteItemAsync: (k: string) => AsyncStorage.removeItem(`secure:${k}`),
      }
    : NativeSecureStore;

export const api = axios.create({
  baseURL: BASE,
  timeout: 100000,
  ...(MOCK_MODE ? { adapter: mockAdapter } : {}),
});

// Simple cache types
type CacheEntry<T> = {
  data: T;
  timestamp: number; // ms since epoch
};

const MEMORY_CACHE: Record<string, CacheEntry<any>> = {};

// How long data is fresh per key
const DEFAULT_TTL_MS = 60 * 1000; // 1 minute

async function getCached<T>(
  key: string,
  ttlMs: number = DEFAULT_TTL_MS,
): Promise<T | null> {
  const now = Date.now();

  // Try in-memory
  const mem = MEMORY_CACHE[key];
  if (mem && now - mem.timestamp < ttlMs) {
    return mem.data as T;
  }

  // Trys AsyncStorage
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;

  try {
    const parsed: CacheEntry<T> = JSON.parse(raw);
    if (now - parsed.timestamp < ttlMs) {
      // rehydrate in memory for faster next time
      MEMORY_CACHE[key] = parsed;
      return parsed.data;
    }
  } catch {
    return null;
  }

  return null;
}

async function setCached<T>(key: string, data: T) {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  MEMORY_CACHE[key] = entry;
  await AsyncStorage.setItem(key, JSON.stringify(entry));
}

const PORTFOLIO_CACHE_PREFIX = "portfolio:";
const POSTS_CACHE_PREFIX = "posts:";

/**
 * Clears the entire frontend cache (in-memory + AsyncStorage).
 * Use after adding an asset/transaction so all screens get fresh data.
 */
export async function clearAllCache(): Promise<void> {
  Object.keys(MEMORY_CACHE).forEach((k) => delete MEMORY_CACHE[k]);
  try {
    await AsyncStorage.clear();
  } catch (e) {
    // On iOS simulator, clear() can fail with "couldn't remove RCTAsyncLocalStorage" (directory missing). In-memory cache is still cleared.
  }
}

/**
 * Removes portfolio-related cache entries so the next fetch gets fresh data.
 * Call this after adding/editing a transaction or otherwise changing portfolio.
 * If userId is provided, only that user's portfolio caches are cleared.
 */
export async function invalidatePortfolioCache(userId?: number): Promise<void> {
  const prefix =
    userId != null ? `${PORTFOLIO_CACHE_PREFIX}summary:${userId}` : PORTFOLIO_CACHE_PREFIX;
  const match = (key: string) =>
    userId != null
      ? key === prefix || key.startsWith(`${PORTFOLIO_CACHE_PREFIX}series:${userId}:`)
      : key.startsWith(PORTFOLIO_CACHE_PREFIX);

  Object.keys(MEMORY_CACHE).forEach((k) => {
    if (match(k)) delete MEMORY_CACHE[k];
  });

  const allKeys = await AsyncStorage.getAllKeys();
  const toRemove = allKeys.filter((k) => match(k));
  if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
}

/**
 * Removes post list caches (recent, trending, most-popular, asset trending)
 * so the next fetch gets fresh data. Call after deleting a post.
 */
export async function invalidatePostsListCache(): Promise<void> {
  const match = (key: string) => key.startsWith(POSTS_CACHE_PREFIX);
  Object.keys(MEMORY_CACHE).forEach((k) => {
    if (match(k)) delete MEMORY_CACHE[k];
  });
  const allKeys = await AsyncStorage.getAllKeys();
  const toRemove = allKeys.filter((k) => match(k));
  if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
}

// in-memory cache so we can set a sync header
let memToken: string | null = null;

// attach token synchronously if we have it in memory
api.interceptors.request.use((config) => {
  if (memToken) {
    // ensure headers object exists and allow assignment without strict Axios types
    config.headers = (config.headers ?? {}) as any;
    (config.headers as any).Authorization = `Bearer ${memToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response) {
      const s = err.response.status;
      const msg =
        err.response.data?.message ??
        (s === 401 ? "Unauthorized" : `HTTP ${s}`);
      return Promise.reject(new Error(msg));
    }
    if (err.request)
      return Promise.reject(new Error("Network error or server not reachable"));
    return Promise.reject(err);
  },
);

// call this at app startup
export async function initAuth() {
  const t = await SecureStore.getItemAsync(TOKEN_KEY);
  if (MOCK_MODE && t && !mockRestoreSession(t)) {
    // stale token from a different demo session
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    return;
  }
  if (t) {
    memToken = t;
    api.defaults.headers.common.Authorization = `Bearer ${t}`;
  }
}

export async function login(email: string, password: string) {
  const { data } = await api.post("/api/auth/login", { email, password });
  // expect backend to return { token, id, email, username, role }
  if (!data?.token) throw new Error("No token returned from server");

  const user = {
    id: data.id,
    email: data.email,
    username: data.username,
    name: data.name,
    role: data.role,
  };
  memToken = data.token;
  api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
  await SecureStore.setItemAsync(TOKEN_KEY, data.token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  MEMORY_CACHE[ME_CACHE_KEY] = { data: user, timestamp: Date.now() };
  fetchMePromise = null;
  return user;
}

export async function signup(
  email: string,
  password: string,
  name?: string | null,
  username?: string | null,
) {
  const { data } = await api.post("/api/auth/register", {
    email,
    password,
    name: name ?? null,
    username: username ?? null,
  });
  if (!data?.token) throw new Error("No token returned from server");

  const user = {
    id: data.id,
    email: data.email,
    username: data.username,
    name: data.name,
    role: data.role,
  };
  memToken = data.token;
  api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
  await SecureStore.setItemAsync(TOKEN_KEY, data.token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  MEMORY_CACHE[ME_CACHE_KEY] = { data: user, timestamp: Date.now() };
  fetchMePromise = null;
  return user;
}

const ME_CACHE_KEY = "me";
let fetchMePromise: Promise<any> | null = null;

export async function fetchMe() {
  const cached = MEMORY_CACHE[ME_CACHE_KEY];
  if (cached?.data !== undefined) return cached.data as any;

  if (fetchMePromise != null) return fetchMePromise;

  fetchMePromise = (async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token) {
        // If token is gone, treat session as logged out and clear stale user cache/storage.
        await SecureStore.deleteItemAsync(USER_KEY);
        MEMORY_CACHE[ME_CACHE_KEY] = { data: null, timestamp: Date.now() };
        return null;
      }

      const raw = await SecureStore.getItemAsync(USER_KEY);
      const user = raw ? JSON.parse(raw) : null;
      MEMORY_CACHE[ME_CACHE_KEY] = { data: user, timestamp: Date.now() };
      return user;
    } finally {
      fetchMePromise = null;
    }
  })();

  return fetchMePromise;
}

export async function logout() {
  memToken = null;
  delete api.defaults.headers.common.Authorization;
  delete MEMORY_CACHE[ME_CACHE_KEY];
  fetchMePromise = null;
  if (MOCK_MODE) mockLogout();
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}

export async function fetchRecentPosts(
  days = 10,
  page = 0,
  size = 10,
  useCache = true,
  followingOnly = false,
) {
  const cacheKey = `${POSTS_CACHE_PREFIX}recent:${days}:${page}:${size}:${followingOnly}`;
  if (useCache) {
    const cached = await getCached(cacheKey, DEFAULT_TTL_MS);
    if (cached) return cached;
  }
  const { data } = await api.get(`/api/posts/recent`, {
    params: { days, page, size, followingOnly },
  });
  await setCached(cacheKey, data);
  return data;
}

/** Paginated trending posts (likes + recency). Same shape as fetchRecentPosts. */
export async function fetchTrendingPosts(
  days = 7,
  page = 0,
  size = 10,
  useCache = true,
  followingOnly = false,
) {
  const cacheKey = `${POSTS_CACHE_PREFIX}trending:${days}:${page}:${size}:${followingOnly}`;
  if (useCache) {
    const cached = await getCached(cacheKey, DEFAULT_TTL_MS);
    if (cached) return cached;
  }
  const { data } = await api.get(`/api/posts/trending`, {
    params: { days, page, size, followingOnly },
  });
  await setCached(cacheKey, data);
  return data;
}

/** Paginated most popular posts (by likes). Same shape as fetchRecentPosts. */
export async function fetchMostPopularPosts(
  page = 0,
  size = 10,
  useCache = true,
  followingOnly = false,
) {
  const cacheKey = `${POSTS_CACHE_PREFIX}most-popular:${page}:${size}:${followingOnly}`;
  if (useCache) {
    const cached = await getCached(cacheKey, DEFAULT_TTL_MS);
    if (cached) return cached;
  }
  const { data } = await api.get(`/api/posts/most-popular`, {
    params: { page, size, followingOnly },
  });
  await setCached(cacheKey, data);
  return data;
}

/** Paginated search in post title and body. Same page shape as other post list endpoints. */
export async function fetchSearchPosts(
  q: string,
  page = 0,
  size = 10,
  useCache = true,
  followingOnly = false,
) {
  const trimmed = (q ?? "").trim();
  const cacheKey = `${POSTS_CACHE_PREFIX}search:${trimmed}:${page}:${size}:${followingOnly}`;
  if (useCache && trimmed) {
    const cached = await getCached(cacheKey, DEFAULT_TTL_MS);
    if (cached) return cached;
  }
  const { data } = await api.get(`/api/posts/search`, {
    params: { q: trimmed, page, size, followingOnly },
  });
  if (trimmed) await setCached(cacheKey, data);
  return data;
}

export type CreatePostRequest = {
  title: string;
  body: string;
  tags?: string[];
  assetTags?: string[];
};

export async function createPost(body: CreatePostRequest): Promise<unknown> {
  const { data } = await api.post("/api/posts", {
    title: body.title,
    body: body.body,
    tags: body.tags ?? [],
    assetTags: body.assetTags ?? [],
  });
  await invalidatePostsListCache();
  return data;
}

export async function fetchPostByID(postId: number) {
  const { data } = await api.get(`/api/posts/${postId}`);
  return data;
}

export async function likePost(postId: number): Promise<void> {
  await api.post(`/api/posts/${postId}/like`);
}

export async function unlikePost(postId: number): Promise<void> {
  await api.delete(`/api/posts/${postId}/like`);
}

export async function deletePost(postId: number): Promise<void> {
  await api.delete(`/api/posts/${postId}`);
  await invalidatePostsListCache();
}

export type PostComment = {
  id: number;
  body: string;
  parentCommentId: number | null;
  createdAt: string;
  userId: number;
  username: string;
  name: string;
  likeCount: number;
  likedByCurrentUser: boolean;
  replyCount: number;
};

export type CreatePostCommentRequest = {
  body: string;
  parentCommentId?: number | null;
};

export async function fetchPostComments(postId: number): Promise<PostComment[]> {
  const { data } = await api.get(`/api/posts/${postId}/comments`);
  return (Array.isArray(data) ? data : []) as PostComment[];
}

export async function createPostComment(
  postId: number,
  body: CreatePostCommentRequest,
): Promise<PostComment> {
  const { data } = await api.post(`/api/posts/${postId}/comments`, {
    body: body.body,
    parentCommentId: body.parentCommentId ?? null,
  });
  return data as PostComment;
}

export async function likePostComment(
  postId: number,
  commentId: number,
): Promise<void> {
  await api.post(`/api/posts/${postId}/comments/${commentId}/like`);
}

export async function unlikePostComment(
  postId: number,
  commentId: number,
): Promise<void> {
  await api.delete(`/api/posts/${postId}/comments/${commentId}/like`);
}

export type DailyDebrief = {
  title?: string;
  topics?: string[];
  shortSummary?: string;
  summary?: string;
  date?: string;
};

export type UserNewsResponse = {
  dailyDebrief?: DailyDebrief | null;
  items: any[];
};

export async function fetchUserNews(
  userId: number,
  limit?: number,
  useCache = true,
): Promise<UserNewsResponse> {
  const cacheKey = `news:user:${userId}:${limit ?? "all"}`;

  if (useCache) {
    const cached = await getCached<UserNewsResponse>(cacheKey, 15000 * 1000);
    if (cached) return cached;
  }
  const { data } = await api.get("/api/news/user", {
    params: { userId, limit },
  });

  const normalized: UserNewsResponse = Array.isArray(data)
    ? { items: data, dailyDebrief: null }
    : {
        items: Array.isArray(data?.items) ? data.items : [],
        dailyDebrief: data?.dailyDebrief ?? null,
      };

  await setCached(cacheKey, normalized);
  return normalized;
}

export async function fetchPortfolioSummary(userId: number, useCache = true) {
  const cacheKey = `portfolio:summary:${userId}`;

  if (useCache) {
    const cached = await getCached<PortfolioSummaryItem[]>(cacheKey, 60 * 1000);
    if (cached) return cached;
  }

  const res = await api.get("/api/portfolio/summary", { params: { userId } });
  await setCached(cacheKey, res.data);
  return res.data;
}

export async function fetchAssetSeries(
  symbol: string,
  period: PortfolioPeriod,
) {
  const cacheKey = `asset:value:${symbol}:${period}`;
  const cached = await getCached<PortfolioSummaryItem[]>(cacheKey, 60 * 1000);
  if (cached) return cached;
  const res = await api.get("/api/asset/value", {
    params: { symbol, period },
  });
  await setCached(cacheKey, res.data);
  return res.data;
}

export async function fetchAssetPrices(symbols: string[]) {
  const cacheKey = `asset:prices:${symbols.join(",")}`;

  const cached = await getCached<any[]>(cacheKey, 60 * 1000);
  if (cached && cached.length > 0) return cached;

  const res = await api.post("/api/asset/prices", symbols);

  if (res.data && Array.isArray(res.data) && res.data.length > 0) {
    await setCached(cacheKey, res.data);
  }
  return res.data ?? [];
}

export async function fetchPortfolioSeries(
  userId: number,
  period: PortfolioPeriod,
  useCache = true,
): Promise<PortfolioSeriesPoint[]> {
  const cacheKey = `portfolio:series:${userId}:${period}`;

  if (useCache) {
    const cached = await getCached<PortfolioSeriesPoint[]>(cacheKey, 60 * 1000);
    if (cached) return cached;
  }

  const res = await api.get("/api/portfolio/value", {
    params: { userId, period },
  });

  await setCached(cacheKey, res.data);
  return res.data;
}

export type PortfolioSummaryItem = {
  symbol: string;
  assetName: string | null;
  assetType: string | null; // e.g. "SHARE", "CRYPTO"
  quantity: number | null; // e.g. 10.5; null in percentage mode
  price: number; // latest price
  totalValue: number; // price * quantity, or allocation % in percentage mode
  currency: string; // e.g. "USD"
  allocationPercent?: number | null; // set in percentage mode
};

export type PortfolioSeriesPoint = {
  t: number; // epoch millis (UTC)
  value: number;
};

export type PortfolioPeriod = "1D" | "1W" | "1M" | "3M" | "1Y" | "All";

// in api.ts
export type NewTransactionRequest = {
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  pricePerUnit: number;
  executedAt?: string; // ISO string
};

export async function createTransaction(
  userId: number,
  body: NewTransactionRequest,
) {
  const { data } = await api.post("/api/transactions", body, {
    params: { userId },
  });
  return data;
}

export async function fetchTransactions(userId: number) {
  const { data } = await api.get("/api/transactions", {
    params: { userId },
  });
  return data;
}

export async function fetchUserProfile(userId: number, page = 0, size = 10) {
  const { data } = await api.get("/api/user/profile", {
    params: { userId, page, size },
  });

  return data;
}

export type PrivacySettings = {
  holdingsPublic: boolean;
  tradesPublic: boolean;
};

export async function fetchPrivacySettings(): Promise<PrivacySettings> {
  const { data } = await api.get("/api/user/privacy");
  return {
    holdingsPublic: !!data?.holdingsPublic,
    tradesPublic: !!data?.tradesPublic,
  };
}

export async function updatePrivacySettings(
  settings: PrivacySettings,
): Promise<PrivacySettings> {
  const { data } = await api.put("/api/user/privacy", {
    holdingsPublic: settings.holdingsPublic,
    tradesPublic: settings.tradesPublic,
  });

  return {
    holdingsPublic: !!data?.holdingsPublic,
    tradesPublic: !!data?.tradesPublic,
  };
}

export type PortfolioEntryMode = "percentage" | "actual";

export async function fetchPortfolioEntryMode(
  userId: number,
): Promise<{ portfolioEntryMode: PortfolioEntryMode }> {
  const { data } = await api.get("/api/user/portfolio-entry-mode", {
    params: { userId },
  });
  return data;
}

export async function setPortfolioEntryMode(
  mode: PortfolioEntryMode,
): Promise<{ portfolioEntryMode: PortfolioEntryMode }> {
  const { data } = await api.put("/api/user/portfolio-entry-mode", {
    portfolioEntryMode: mode,
  });
  return data;
}

export type AllocationEntry = { symbol: string; allocationPercent: number };

export async function saveAllocation(allocations: AllocationEntry[]): Promise<void> {
  await api.post("/api/portfolio/allocation", { allocations });
}

export type AllocationSnapshotDto = {
  id: number;
  createdAt: string; // ISO
  items: { symbol: string; allocationPercent: number }[];
};

export async function fetchAllocationHistory(
  userId: number,
  page = 0,
  size = 20,
): Promise<AllocationSnapshotDto[]> {
  const { data } = await api.get("/api/portfolio/allocation-history", {
    params: { userId, page, size },
  });
  return Array.isArray(data) ? data : [];
}

export async function followUser(userId: number): Promise<void> {
  await api.post("/api/user/follow", null, { params: { userId } });
}

export async function unfollowUser(userId: number): Promise<void> {
  await api.delete("/api/user/follow", { params: { userId } });
}

export type UserSummary = {
  id: number;
  username: string;
  name: string | null;
};

export async function fetchFollowing(userId: number): Promise<UserSummary[]> {
  const { data } = await api.get("/api/user/following", { params: { userId } });
  return Array.isArray(data) ? data : [];
}

export async function fetchFollowers(userId: number): Promise<UserSummary[]> {
  const { data } = await api.get("/api/user/followers", { params: { userId } });
  return Array.isArray(data) ? data : [];
}

export async function fetchProfileUploadUrl(
  userId: number | string,
): Promise<string> {
  const { data } = await api.get("/api/s3/upload-url", {
    params: { userId },
  });
  // backend returns the URL as a plain string body
  return data as string;
}

export async function uploadProfileImageToS3(
  presignedUrl: string,
  localUri: string,
): Promise<void> {
  if (MOCK_MODE && presignedUrl.startsWith("mock-upload://")) {
    // No S3 in the demo: keep the picked image as a data URL for this session.
    const userId = Number(presignedUrl.slice("mock-upload://".length));
    const dataUrl = localUri.startsWith("data:")
      ? localUri
      : await blobUriToDataUrl(localUri);
    setMockAvatar(userId, dataUrl);
    invalidateProfileImageCache(userId);
    return;
  }
  const response = await fetch(localUri);
  const blob = await response.blob();

  const putRes = await fetch(presignedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/jpeg",
    },
    body: blob,
  });

  if (!putRes.ok) {
    const text = await putRes.text().catch(() => "");
    console.error("S3 upload failed:", {
      status: putRes.status,
      statusText: putRes.statusText,
      body: text,
    });
    throw new Error(
      `Failed to upload image (${putRes.status}): ${text || putRes.statusText}`,
    );
  }
}

const PROFILE_IMAGE_CACHE_KEY = (userId: number | string) =>
  `profilePicture:${userId}`;

/** Clear cached profile image URL so the next fetch hits the server. Call after image load fails. */
export function invalidateProfileImageCache(userId: number | string): void {
  const key = PROFILE_IMAGE_CACHE_KEY(userId);
  delete MEMORY_CACHE[key];
  AsyncStorage.removeItem(key);
}

export async function fetchProfileImageUrl(
  userId: number | string,
): Promise<string> {
  const cacheKey = PROFILE_IMAGE_CACHE_KEY(userId);
  const cached = await getCached<string>(cacheKey, 60 * 1000);
  if (cached) return cached;
  const { data } = await api.get("/api/s3/profile-url", {
    params: { userId },
  });

  const url =
    typeof data === "string"
      ? data.trim()
      : data && typeof (data as any).url === "string"
        ? (data as any).url.trim()
        : "";
  if (url) await setCached(cacheKey, url);
  return url;
}

export async function fetchAssetNews(
  symbol: string,
  useCache = true,
  ttlMs = 60 * 1000, // 1 minute cache
) {
  const sym = (symbol ?? "").trim().toUpperCase();
  if (!sym) throw new Error("symbol is required");

  const cacheKey = `news:asset:${sym}`;

  if (useCache) {
    const cached = await getCached(cacheKey, ttlMs);
    if (cached) return cached;
  }

  const { data } = await api.get("/api/news/asset", {
    params: { symbol: sym },
  });

  await setCached(cacheKey, data);
  return data;
}

export async function fetchTrendingPostsForAsset(
  symbol: string,
  days = 7,
  useCache = true,
) {
  const sym = (symbol ?? "").trim().toUpperCase();
  if (!sym) throw new Error("symbol is required");

  const cacheKey = `posts:asset:trending:${sym}:${days}`;

  if (useCache) {
    const cached = await getCached<any[]>(cacheKey, 5 * 1000); // 1 min TTL
    if (cached) return cached;
  }

  const { data } = await api.get(`/api/posts/trending-asset`, {
    params: { symbol: sym, days },
  });

  await setCached(cacheKey, data);
  return data;
}

export async function fetchTabNews(
  tab: string, // e.g. "markets", "economy", "politics", "ai", "industries"
  limit = 30,
  industry?: string,
  useCache = true,
): Promise<any[]> {
  const t = (tab ?? "").trim().toLowerCase();
  const ind = (industry ?? "").trim();

  const cacheKey = `news:tab:${t}:${limit}:${ind || "-"}`;

  if (useCache) {
    const cached = await getCached<any[]>(cacheKey, 120 * 1000);
    if (cached) return cached;
  }

  const { data } = await api.get(`/api/news/tab`, {
    params: {
      tab: t,
      limit,
      ...(ind ? { industry: ind } : {}),
    },
  });

  const arr = Array.isArray(data) ? data : [];
  await setCached(cacheKey, arr);
  return arr;
}

const assetSearchCache = new Map<string, { ts: number; data: any[] }>();
const ASSET_SEARCH_TTL_MS = 60_000;

export async function searchAssets(q: string, useCache = true) {
  const key = (q ?? "").trim().toLowerCase();
  if (!key) return [];

  const now = Date.now();
  const cached = assetSearchCache.get(key);
  if (useCache && cached && now - cached.ts < ASSET_SEARCH_TTL_MS) {
    return cached.data;
  }

  const res = await api.get(`/api/asset/search`, { params: { q: key } });
  const data = Array.isArray(res.data) ? res.data : [];
  assetSearchCache.set(key, { ts: now, data });
  return data;
}

export type ArticleSummaryResponse = {
  uuid: string;
  title: string;
  url: string;
  summary: string;
  source?: string;
  publishedAt?: string;
  imageUrl?: string;
  /** Average of MarketAux per-entity sentiment scores (-1..1), if present */
  sentimentScore?: number | null;
};

export async function fetchArticleSummary(
  uuid: string,
  useCache = true,
  ttlMs = 30 * 60 * 1000, // 30 minutes (summaries don't change often)
): Promise<ArticleSummaryResponse> {
  const id = (uuid ?? "").trim();
  if (!id) throw new Error("uuid is required");

  const cacheKey = `article:summary:${id}`;

  if (useCache) {
    const cached = await getCached<ArticleSummaryResponse>(cacheKey, ttlMs);
    if (cached) return cached;
  }

  const { data } = await api.get(
    `/api/articles/${encodeURIComponent(id)}/summary`,
  );

  // backend returns a single object
  await setCached(cacheKey, data);
  return data as ArticleSummaryResponse;
}

export type ArticleComment = {
  id: number;
  body: string;
  parentCommentId?: number | null;
  createdAt: string;
  email?: string;
};

export type CreateArticleCommentRequest = {
  // required by backend when creating article if missing
  articleUrl: string;
  articleTitle: string;

  body: string;
  parentCommentId?: number | null;
};

export async function createArticleComment(
  uuid: string,
  body: CreateArticleCommentRequest,
): Promise<ArticleComment> {
  const { data } = await api.post(
    `/api/articles/${encodeURIComponent(uuid)}/comments`,
    {
      articleUrl: body.articleUrl,
      articleTitle: body.articleTitle,
      body: body.body,
      parentCommentId: body.parentCommentId ?? null,
    }
  );

  return data as ArticleComment;
}

export async function fetchArticleComments(uuid: string): Promise<ArticleComment[]> {
  const { data } = await api.get(
    `/api/articles/${encodeURIComponent(uuid)}/comments`,
  );
  return (Array.isArray(data) ? data : []) as ArticleComment[];
}


export type SavedArticle = {
  id: number;
  uuid: string;
  url: string;
  title: string;
  savedAt: string;
  imageUrl?: string | null;
  folderId?: number | null;
  folderName?: string | null;
  folderIcon?: string | null;
  folderIds?: number[]; // all folders this article is in (single + join table)
};

export type SaveArticleRequest = {
  uuid: string;
  url: string;
  title: string;
  imageUrl?: string;
  folderId?: number | null;
};

/**
 * Save an article for the current user (optionally into a folder)
 */
export async function saveArticle(
  body: SaveArticleRequest,
): Promise<void> {
  await api.post("/api/saved-articles", {
    uuid: body.uuid,
    url: body.url,
    title: body.title,
    imageUrl: body.imageUrl,
    folderId: body.folderId ?? null,
  });
}

/**
 * Update which folder a saved article is in (null = Unfiled)
 */
export async function updateArticleFolder(
  uuid: string,
  folderId: number | null,
): Promise<void> {
  await api.patch(`/api/saved-articles/${encodeURIComponent(uuid)}/folder`, {
    folderId,
  });
}

/**
 * Add a saved article to multiple folders (additive)
 */
export async function addArticleToFolders(
  uuid: string,
  folderIds: number[],
): Promise<void> {
  await api.post(`/api/saved-articles/${encodeURIComponent(uuid)}/folders`, {
    folderIds,
  });
}

/**
 * Remove a saved article from the given folders (article stays saved)
 */
export async function removeArticleFromFolders(
  uuid: string,
  folderIds: number[],
): Promise<void> {
  await api.delete(`/api/saved-articles/${encodeURIComponent(uuid)}/folders`, {
    data: { folderIds },
  });
}

 /**
 * Remove a saved article for the current user
 */
export async function unsaveArticle(uuid: string): Promise<void> {
  await api.delete(`/api/saved-articles/${encodeURIComponent(uuid)}`);
}


/**
 * Fetch all articles saved by the current user
 */
export async function fetchSavedArticles(): Promise<SavedArticle[]> {
  const { data } = await api.get("/api/saved-articles");
  return data as SavedArticle[];
}

// --- Saved folders (backend) ---

export type SavedFolder = {
  id: number;
  name: string;
  icon: string;
};

export async function fetchSavedFolders(): Promise<SavedFolder[]> {
  const { data } = await api.get("/api/saved-folders");
  return (Array.isArray(data) ? data : []) as SavedFolder[];
}

export async function createSavedFolder(
  name: string,
  icon: string,
): Promise<SavedFolder> {
  const { data } = await api.post("/api/saved-folders", { name, icon });
  return data as SavedFolder;
}

export async function deleteSavedFolder(id: number): Promise<void> {
  await api.delete(`/api/saved-folders/${id}`);
}

export type SaveAssetRequest = {
  ticker: string;
};

export type SavedAsset = {
  id?: number;
  ticker: string;
  assetName?: string | null;
  savedAt?: string;
};

export async function saveAsset(body: SaveAssetRequest): Promise<void> {
  await api.post("/api/saved-assets", {
    ticker: body.ticker,
  });
}

export async function unsaveAsset(ticker: string): Promise<void> {
  await api.delete(`/api/saved-assets/${encodeURIComponent(ticker)}`);
}

export async function fetchSavedAssets(): Promise<SavedAsset[]> {
  const { data } = await api.get("/api/saved-assets");
  const arr = Array.isArray(data) ? data : [];
  return arr.map((item: any) => ({
    id: item?.id,
    ticker: item?.ticker ?? item?.symbol ?? "",
    assetName: item?.assetName ?? null,
    savedAt: item?.savedAt,
  })) as SavedAsset[];
}
async function blobUriToDataUrl(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(blob);
  });
}
