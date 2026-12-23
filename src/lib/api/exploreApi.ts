import { ApiClientError } from "@/lib/api/authApi";
import {
  CropListingRecord,
  FarmRecord,
} from "@/lib/api/farmerApi";

export type FarmingType = "Organic" | "Conventional";
export type FarmSizeFilter = "all" | "small" | "medium" | "large";
export type FarmSortOption =
  | "recent"
  | "price_asc"
  | "price_desc"
  | "size_desc"
  | "alpha";

export interface FarmingPracticesInfo {
  organicPractices?: string;
  fertilizerUsage?: string;
  harvestingMethods?: string;
  certifications?: string;
  sustainabilityPractices?: string;
}

export interface ExploreFarmFarmerInfo {
  _id: string;
  fullName: string;
  profileImage?: string;
  state?: string;
  district?: string;
  village?: string;
  isVerified?: boolean;
  mobileNumber?: string;
  email?: string;
}

export interface FarmReviewItem {
  _id: string;
  farmId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ExploreFarmItem extends Omit<FarmRecord, "farmerId"> {
  farmerId: ExploreFarmFarmerInfo | string;
  description?: string;
  farmingType?: FarmingType;
  farmingPractices?: FarmingPracticesInfo;
  farmerName: string;
  availableProduce: CropListingRecord[];
  availableNowCount: number;
  minProducePrice: number | null;
  maxProducePrice: number | null;
  normalizedAcres: number;
  isFavourited?: boolean;
}

export interface ExplorePagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ExploreFiltersMetadata {
  states: string[];
  districts: string[];
  villages: string[];
  farmingTypes: FarmingType[];
  farmSizes: { id: string; label: string }[];
  priceRange: { min: number; max: number };
}

export interface ExploreCategoryCount {
  name: string;
  count: number;
}

export interface ExploreQueryParams {
  search?: string;
  state?: string;
  district?: string;
  village?: string;
  category?: string;
  farmingType?: string;
  minPrice?: string;
  maxPrice?: string;
  availableOnly?: boolean;
  farmSize?: FarmSizeFilter;
  verifiedOnly?: boolean;
  sort?: FarmSortOption;
  page?: number;
  limit?: number;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include", cache: "no-store" });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      payload?.message || `Request failed (HTTP ${res.status}).`,
      res.status
    );
  }
  return payload as T;
}

export function buildExploreQueryString(params: ExploreQueryParams): string {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.state && params.state !== "all") qs.set("state", params.state);
  if (params.district && params.district !== "all")
    qs.set("district", params.district);
  if (params.village && params.village !== "all")
    qs.set("village", params.village);
  if (params.category && params.category !== "all")
    qs.set("category", params.category);
  if (params.farmingType && params.farmingType !== "all")
    qs.set("farmingType", params.farmingType);
  if (params.minPrice?.trim()) qs.set("minPrice", params.minPrice.trim());
  if (params.maxPrice?.trim()) qs.set("maxPrice", params.maxPrice.trim());
  if (params.availableOnly) qs.set("availableOnly", "true");
  if (params.farmSize && params.farmSize !== "all")
    qs.set("farmSize", params.farmSize);
  if (params.verifiedOnly === false) qs.set("verifiedOnly", "false");
  if (params.sort && params.sort !== "recent") qs.set("sort", params.sort);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  return qs.toString();
}

export const exploreApi = {
  getFarms(params: ExploreQueryParams) {
    const qs = buildExploreQueryString(params);
    return fetchJson<{
      success: boolean;
      farms: ExploreFarmItem[];
      pagination: ExplorePagination;
    }>(`/api/farms${qs ? `?${qs}` : ""}`);
  },

  getFarmById(id: string) {
    return fetchJson<{
      success: boolean;
      farm: ExploreFarmItem;
    }>(`/api/farms/${id}`);
  },

  getFilters() {
    return fetchJson<{
      success: boolean;
      filters: ExploreFiltersMetadata;
    }>("/api/farms/filters");
  },

  getCategories() {
    return fetchJson<{
      success: boolean;
      categories: ExploreCategoryCount[];
    }>("/api/farms/categories");
  },

  getFarmProducts(farmId: string) {
    return fetchJson<{
      success: boolean;
      products: CropListingRecord[];
    }>(`/api/farms/${farmId}/products`);
  },

  getFarmReviews(farmId: string) {
    return fetchJson<{
      success: boolean;
      reviews: FarmReviewItem[];
      summary: { averageRating: number; totalReviews: number };
    }>(`/api/farms/${farmId}/reviews`);
  },

  async addFarmReview(farmId: string, body: { rating: number; comment: string }) {
    const res = await fetch(`/api/farms/${farmId}/reviews`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiClientError(
        payload?.message || "Could not submit review.",
        res.status
      );
    }
    return payload as { success: boolean; review: FarmReviewItem };
  },

  async addFavourite(farmId: string) {
    const res = await fetch(`/api/farms/${farmId}/favourite`, {
      method: "POST",
      credentials: "include",
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiClientError(
        payload?.message || "Could not add favourite.",
        res.status
      );
    }
    return payload as { success: boolean; isFavourited: boolean };
  },

  async removeFavourite(farmId: string) {
    const res = await fetch(`/api/farms/${farmId}/favourite`, {
      method: "DELETE",
      credentials: "include",
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiClientError(
        payload?.message || "Could not remove favourite.",
        res.status
      );
    }
    return payload as { success: boolean; isFavourited: boolean };
  },

  async contactFarmer(farmId: string, message: string) {
    const res = await fetch(`/api/farms/${farmId}/contact`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiClientError(
        payload?.message || "Could not send message.",
        res.status
      );
    }
    return payload as { success: boolean; message: string };
  },
};
