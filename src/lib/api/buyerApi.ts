import { ApiClientError, AuthenticatedUser } from "./authApi";

export const BUYER_TYPES = [
  "Individual Consumer",
  "Retailer",
  "Wholesaler",
  "Restaurant / Hotel",
  "Food Processing Company",
  "Other",
] as const;

export type BuyerType = (typeof BUYER_TYPES)[number];

export interface BuyerAddress {
  state: string;
  district: string;
  cityOrVillage: string;
  completeAddress: string;
  pincode: string;
}

export interface BuyerPurchasingPreferences {
  preferredFarmingType: "All" | "Organic" | "Conventional";
  minPrice: number | null;
  maxPrice: number | null;
  bulkRequirements: string;
}

export interface BuyerProfileData {
  _id: string;
  userId: string;
  buyerType: BuyerType;
  businessName: string;
  businessRegistrationNumber: string;
  gstNumber: string;
  address: BuyerAddress;
  preferredCategories: string[];
  preferredLocations: string[];
  purchasingPreferences: BuyerPurchasingPreferences;
  profileCompletion: number;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerSummaryProduct {
  _id: string;
  productName: string;
  category: string;
  price: number;
  unit: string;
  images: string[];
  availabilityStatus: string;
  organicStatus?: string;
  farmId?: {
    _id: string;
    farmName: string;
    location?: {
      village?: string;
      district?: string;
      state?: string;
    };
  };
}

export interface BuyerSummaryFarm {
  _id: string;
  farmName: string;
  farmingType: string;
  farmImages: string[];
  verificationStatus?: string;
  location?: {
    village?: string;
    district?: string;
    state?: string;
  };
}

export interface BuyerInquiryItem {
  _id: string;
  message: string;
  requestedQuantity?: number;
  status: string;
  createdAt: string;
  farmId?: {
    _id: string;
    farmName: string;
    location?: {
      village?: string;
      district?: string;
      state?: string;
    };
  };
}

export interface BuyerDashboardResponse {
  success: boolean;
  user: AuthenticatedUser;
  buyerProfile: BuyerProfileData;
  stats: {
    profileCompletion: number;
    favouriteFarmsCount: number;
    favouriteProductsCount: number;
    inquiriesCount: number;
  };
  recentlyViewedProducts: BuyerSummaryProduct[];
  recentlyViewedFarms: BuyerSummaryFarm[];
  recommendedProducts: BuyerSummaryProduct[];
  purchasing: {
    activeOrders: unknown[];
    pendingRequests: BuyerInquiryItem[];
    completedTransactions: unknown[];
  };
}

export interface BuyerActivityResponse {
  success: boolean;
  activity: {
    recentlyViewedProducts: BuyerSummaryProduct[];
    recentlyViewedFarms: BuyerSummaryFarm[];
    favouriteFarms: BuyerSummaryFarm[];
    favouriteProducts: BuyerSummaryProduct[];
    savedSearches: Array<{
      query: string;
      filters?: Record<string, unknown>;
      createdAt?: string;
    }>;
  };
}

export interface BuyerFavouritesResponse {
  success: boolean;
  favouriteFarms: BuyerSummaryFarm[];
  favouriteProducts: BuyerSummaryProduct[];
}

async function buyerFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const res = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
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

export const buyerApi = {
  getProfile: () =>
    buyerFetch<{
      success: boolean;
      user: AuthenticatedUser;
      buyerProfile: BuyerProfileData;
    }>("/api/buyers/profile"),

  updateProfile: (payload: FormData | Record<string, unknown>) =>
    buyerFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
      buyerProfile: BuyerProfileData;
    }>("/api/buyers/profile", {
      method: "PUT",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  getDashboard: () =>
    buyerFetch<BuyerDashboardResponse>("/api/buyers/dashboard"),

  getActivity: () => buyerFetch<BuyerActivityResponse>("/api/buyers/activity"),

  getFavourites: () =>
    buyerFetch<BuyerFavouritesResponse>("/api/buyers/favourites"),

  updatePreferences: (payload: {
    preferredCategories: string[];
    preferredLocations: string[];
    preferredFarmingType: "All" | "Organic" | "Conventional";
    minPrice?: number | null;
    maxPrice?: number | null;
    bulkRequirements?: string;
  }) =>
    buyerFetch<{
      success: boolean;
      message: string;
      buyerProfile: BuyerProfileData;
    }>("/api/buyers/preferences", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    buyerFetch<{ success: boolean; message: string }>(
      "/api/auth/change-password",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
};
