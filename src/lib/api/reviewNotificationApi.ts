import { ApiClientError } from "./authApi";

export interface ReviewItem {
  _id: string;
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        farmImages?: string[];
        location?: { village?: string; district?: string; state?: string };
      };
  userId: string;
  bookingId?: string | null;
  reviewerName: string;
  rating: number;
  comment: string;
  farmerReply?: string;
  farmerRepliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  _id: string;
  recipientId: string;
  recipientRole: string;
  title: string;
  message: string;
  type: "booking" | "review" | "farm" | "farmer" | "inquiry" | "system";
  relatedId: string;
  isRead: boolean;
  createdAt: string;
}

async function rnFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!data || !res.ok || !data.success) {
    throw new ApiClientError(
      data?.message || `Request failed (${res.status})`,
      res.status,
      data?.errors
    );
  }
  return data as T;
}

export const reviewNotificationApi = {
  // Reviews
  getFarmReviews: (farmId: string) =>
    rnFetch<{
      success: boolean;
      reviews: ReviewItem[];
      summary: { totalReviews: number; averageRating: number };
    }>(`/api/reviews/farm/${farmId}`),

  getMyReviews: () =>
    rnFetch<{ success: boolean; reviews: ReviewItem[] }>(
      "/api/reviews/my-reviews"
    ),

  getFarmerReviews: () =>
    rnFetch<{
      success: boolean;
      reviews: ReviewItem[];
      summary: { totalReviews: number; averageRating: number };
    }>("/api/reviews/farmer"),

  createReview: (payload: {
    farmId: string;
    bookingId: string;
    rating: number;
    comment: string;
  }) =>
    rnFetch<{ success: boolean; message: string; review: ReviewItem }>(
      "/api/reviews",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  updateReview: (id: string, payload: { rating?: number; comment?: string }) =>
    rnFetch<{ success: boolean; message: string; review: ReviewItem }>(
      `/api/reviews/${id}`,
      { method: "PUT", body: JSON.stringify(payload) }
    ),

  deleteReview: (id: string) =>
    rnFetch<{ success: boolean; message: string }>(`/api/reviews/${id}`, {
      method: "DELETE",
    }),

  replyToReview: (id: string, farmerReply: string) =>
    rnFetch<{ success: boolean; message: string; review: ReviewItem }>(
      `/api/reviews/${id}/reply`,
      { method: "PATCH", body: JSON.stringify({ farmerReply }) }
    ),

  // Notifications
  getNotifications: (filter: "all" | "read" | "unread" = "all") =>
    rnFetch<{
      success: boolean;
      notifications: NotificationRecord[];
      unreadCount: number;
    }>(`/api/notifications?filter=${filter}`),

  markAsRead: (id: string) =>
    rnFetch<{
      success: boolean;
      notification: NotificationRecord;
      unreadCount: number;
    }>(`/api/notifications/${id}/read`, { method: "PATCH" }),

  markAllAsRead: () =>
    rnFetch<{ success: boolean; message: string; unreadCount: number }>(
      "/api/notifications/read-all",
      { method: "PATCH" }
    ),

  deleteNotification: (id: string) =>
    rnFetch<{ success: boolean; message: string; unreadCount: number }>(
      `/api/notifications/${id}`,
      { method: "DELETE" }
    ),
};
