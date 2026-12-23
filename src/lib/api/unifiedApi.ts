import { ApiClientError } from "@/lib/api/authApi";

export type UnifiedApplicationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "changes_requested";

export interface UnifiedApplicationRecord {
  _id: string;
  ownerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        phone?: string;
      };
  ownerName: string;
  businessType: string;
  businessModel: "Farm" | "ArtisanBusiness";
  businessId: string;
  businessName: string;
  location: {
    state: string;
    district: string;
    villageOrCity: string;
  };
  verificationStatus: UnifiedApplicationStatus;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: { _id: string; name: string; email?: string } | null;
  rejectionReason?: string;
  requestedChanges?: string;
}

export interface UnifiedApplicationCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  changes_requested: number;
}

export interface MarketplaceListingRecord {
  _id: string;
  entityType: "Farm" | "ArtisanBusiness";
  businessType: string;
  businessName: string;
  coverImage: string;
  images: string[];
  location: {
    state: string;
    district: string;
    villageOrCity: string;
  };
  shortDescription: string;
  priceRange: { min: number; max: number } | null;
  experiences: string[];
  details: Record<string, unknown>;
  createdAt: string;
}

async function fetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let payload: {
    success?: boolean;
    message?: string;
    errors?: Record<string, string>;
  } | null = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    throw new ApiClientError(
      payload?.message || `Request failed with status ${res.status}.`,
      res.status,
      payload?.errors
    );
  }

  return payload as T;
}

export const unifiedApi = {
  // Admin Unified Verification
  getApplications(params: {
    status?: string;
    businessType?: string;
    state?: string;
    district?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "all")
      qs.set("status", params.status);
    if (params.businessType && params.businessType !== "all")
      qs.set("businessType", params.businessType);
    if (params.state && params.state !== "all") qs.set("state", params.state);
    if (params.district && params.district !== "all")
      qs.set("district", params.district);
    if (params.dateFrom) qs.set("dateFrom", params.dateFrom);
    if (params.dateTo) qs.set("dateTo", params.dateTo);
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();

    return fetchJson<{
      success: boolean;
      applications: UnifiedApplicationRecord[];
      counts: UnifiedApplicationCounts;
      filters: {
        states: string[];
        districts: string[];
        businessTypes: string[];
      };
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    }>(`/api/admin/applications${query ? `?${query}` : ""}`);
  },

  getApplicationById(id: string) {
    return fetchJson<{
      success: boolean;
      application: UnifiedApplicationRecord;
      businessDetails: Record<string, unknown> | null;
    }>(`/api/admin/applications/${id}`);
  },

  approveApplication(id: string) {
    return fetchJson<{
      success: boolean;
      message: string;
      application: UnifiedApplicationRecord;
    }>(`/api/admin/applications/${id}/approve`, { method: "PATCH" });
  },

  rejectApplication(id: string, rejectionReason: string) {
    return fetchJson<{
      success: boolean;
      message: string;
      application: UnifiedApplicationRecord;
    }>(`/api/admin/applications/${id}/reject`, {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    });
  },

  requestApplicationChanges(id: string, requestedChanges: string) {
    return fetchJson<{
      success: boolean;
      message: string;
      application: UnifiedApplicationRecord;
    }>(`/api/admin/applications/${id}/request-changes`, {
      method: "PATCH",
      body: JSON.stringify({ requestedChanges }),
    });
  },

  // Owner Unified Tracking
  getMyApplications() {
    return fetchJson<{
      success: boolean;
      applications: UnifiedApplicationRecord[];
    }>("/api/applications/my-applications");
  },

  // Public Unified Tourist Marketplace
  getMarketplaceListings(params: {
    category?: string;
    artisanCategory?: string;
    state?: string;
    district?: string;
    search?: string;
    minPrice?: string;
    maxPrice?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.category && params.category !== "all")
      qs.set("category", params.category);
    if (params.artisanCategory && params.artisanCategory !== "all")
      qs.set("artisanCategory", params.artisanCategory);
    if (params.state && params.state !== "all") qs.set("state", params.state);
    if (params.district && params.district !== "all")
      qs.set("district", params.district);
    if (params.search) qs.set("search", params.search);
    if (params.minPrice) qs.set("minPrice", params.minPrice);
    if (params.maxPrice) qs.set("maxPrice", params.maxPrice);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();

    return fetchJson<{
      success: boolean;
      listings: MarketplaceListingRecord[];
      filters: { states: string[]; districts: string[] };
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    }>(`/api/marketplace/listings${query ? `?${query}` : ""}`);
  },

  getMarketplaceListingById(id: string) {
    return fetchJson<{
      success: boolean;
      listing: MarketplaceListingRecord;
    }>(`/api/marketplace/listings/${id}`);
  },
};
