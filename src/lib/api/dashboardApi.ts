import { ApiClientError, AuthenticatedUser } from "./authApi";
import { BookingRecord } from "./bookingApi";
import { FarmRecord, FarmerProfileRecord } from "./farmerApi";

export interface DashboardNotification {
  id: string;
  type: "info" | "success" | "warning";
  title: string;
  message: string;
  createdAt: string;
}

export interface TouristWishlistFarm {
  _id: string;
  farmName: string;
  farmingType: string;
  farmImages: string[];
  verificationStatus?: string;
  landArea?: number;
  landAreaUnit?: string;
  location?: {
    village?: string;
    district?: string;
    state?: string;
  };
}

export interface FarmReviewItem {
  _id: string;
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        location?: {
          village?: string;
          district?: string;
          state?: string;
        };
      };
  userId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface TouristDashboardData {
  success: boolean;
  user: AuthenticatedUser;
  stats: {
    totalBookings: number;
    upcomingBookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    wishlistCount: number;
    reviewsCount: number;
  };
  bookings: BookingRecord[];
  wishlist: TouristWishlistFarm[];
  reviews: FarmReviewItem[];
  notifications: DashboardNotification[];
}

export interface FarmerTransactionItem {
  id: string;
  reference: string;
  type: "Farm Visit Booking" | "Produce Order";
  party: string;
  farmName: string;
  amount: number;
  status: string;
  date: string;
}

export interface FarmerDashboardData {
  success: boolean;
  user: AuthenticatedUser;
  profile: FarmerProfileRecord | null;
  stats: {
    totalFarms: number;
    approvedFarms: number;
    totalBookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    completedBookings: number;
    totalVisitors: number;
    bookingEarnings: number;
    produceSales: number;
    totalEarnings: number;
    averageRating: number;
    reviewsCount: number;
  };
  farms: FarmRecord[];
  bookings: BookingRecord[];
  transactions: FarmerTransactionItem[];
  reviews: FarmReviewItem[];
  notifications: DashboardNotification[];
}

async function dashFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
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

export const dashboardApi = {
  getTouristDashboard: () =>
    dashFetch<TouristDashboardData>("/api/dashboard/tourist"),

  createTouristReview: (payload: {
    farmId: string;
    rating: number;
    comment: string;
  }) =>
    dashFetch<{
      success: boolean;
      message: string;
      review: FarmReviewItem;
    }>("/api/dashboard/tourist/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteTouristReview: (reviewId: string) =>
    dashFetch<{ success: boolean; message: string }>(
      `/api/dashboard/tourist/reviews/${reviewId}`,
      { method: "DELETE" }
    ),

  removeWishlistFarm: (farmId: string) =>
    dashFetch<{ success: boolean; message?: string }>(
      `/api/farms/${farmId}/favourite`,
      { method: "DELETE" }
    ),

  getFarmerDashboard: () =>
    dashFetch<FarmerDashboardData>("/api/dashboard/farmer"),
};
