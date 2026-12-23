import { ApiClientError } from "@/lib/api/authApi";

export type BusinessCategoryOption =
  | "Agricultural Farm"
  | "Dairy Farm"
  | "Poultry Farm"
  | "Fishery"
  | "Sericulture Farm"
  | "Artisan & Handicraft Business";

export const BUSINESS_CATEGORY_OPTIONS: {
  value: BusinessCategoryOption;
  label: string;
  subtitle: string;
}[] = [
  {
    value: "Agricultural Farm",
    label: "Agricultural Farm",
    subtitle: "Crops, orchards, spices & organic cultivation",
  },
  {
    value: "Dairy Farm",
    label: "Dairy Farm",
    subtitle: "A2 milk, ghee, cattle & dairy homesteads",
  },
  {
    value: "Poultry Farm",
    label: "Poultry Farm",
    subtitle: "Free-range poultry & farm eggs",
  },
  {
    value: "Fishery",
    label: "Fishery",
    subtitle: "Aquaculture & freshwater fish farming",
  },
  {
    value: "Sericulture Farm",
    label: "Sericulture Farm",
    subtitle: "Mulberry cultivation & raw silk production",
  },
  {
    value: "Artisan & Handicraft Business",
    label: "Artisan & Handicraft Business",
    subtitle: "Pottery, woodcraft, handloom, metal, bamboo & traditional crafts",
  },
];

export interface ArtisanProductEntry {
  name: string;
  description: string;
  materials: string[];
  manufacturingMethod: string;
}

export type ArtisanProductCategory = string;

export const ARTISAN_PRODUCT_CATEGORY_OPTIONS: string[] = [
  "Textile & Handloom",
  "Pottery & Terracotta",
  "Woodcraft",
  "Bamboo & Cane Craft",
  "Metal Craft",
  "Jewellery & Accessories",
  "Embroidery & Needlework",
  "Leather Craft",
  "Stone Craft",
  "Painting & Decorative Art",
  "Handmade Furniture",
  "Other Handicrafts",
];

export type ArtisanVerificationStatus = "Pending" | "Approved" | "Rejected";

export interface ArtisanBusinessRecord {
  _id: string;
  ownerId:
    | string
    | {
        _id: string;
        name: string;
        email?: string;
        phone?: string;
      };
  businessCategory: string;
  businessName: string;
  ownerName: string;
  businessPhone?: string;
  businessDescription: string;
  establishmentYear: number;
  location: {
    state: string;
    district: string;
    villageOrCity: string;
    address: string;
    pincode: string;
  };
  productCategories: ArtisanProductCategory[];
  products?: ArtisanProductEntry[];
  materialsUsed: string[];
  monthlyCapacity: number;
  productionUnit?: string;
  minPrice: number;
  maxPrice: number;
  customOrdersAvailable: boolean;
  workshopName?: string;
  workshopSize?: string;
  numberOfArtisans: number;
  traditionalHandloomAvailable: boolean;
  traditionalToolsUsed?: string[];
  workshopDescription: string;
  manufacturingProcess: string;
  yearsOfExperience: number;
  businessLogo: string;
  workshopImages: string[];
  productImages: string[];
  processImages?: string[];
  businessDocuments?: string[];
  verificationStatus: ArtisanVerificationStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ArtisanPublicPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: isFormData
      ? options.headers
      : {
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
    const fallbackMessage =
      res.status >= 500
        ? `Backend server error or unreachable (HTTP ${res.status}). Ensure the Express backend is running on port 5000.`
        : `Request failed with status ${res.status}.`;
    throw new ApiClientError(
      payload?.message || fallbackMessage,
      res.status,
      payload?.errors
    );
  }

  return payload as T;
}

export const artisanBusinessApi = {
  create(formData: FormData) {
    return requestJson<{
      success: boolean;
      message: string;
      business: ArtisanBusinessRecord;
    }>("/api/artisan-businesses", {
      method: "POST",
      body: formData,
    });
  },

  getMyBusinesses() {
    return requestJson<{
      success: boolean;
      businesses: ArtisanBusinessRecord[];
    }>("/api/artisan-businesses/my-businesses");
  },

  getById(id: string) {
    return requestJson<{
      success: boolean;
      business: ArtisanBusinessRecord;
    }>(`/api/artisan-businesses/${id}`);
  },

  update(id: string, formData: FormData) {
    return requestJson<{
      success: boolean;
      message: string;
      business: ArtisanBusinessRecord;
    }>(`/api/artisan-businesses/${id}`, {
      method: "PUT",
      body: formData,
    });
  },

  remove(id: string) {
    return requestJson<{
      success: boolean;
      message: string;
    }>(`/api/artisan-businesses/${id}`, {
      method: "DELETE",
    });
  },

  getPublic(params: {
    search?: string;
    category?: string;
    state?: string;
    customOrders?: string;
    minPrice?: string;
    maxPrice?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.category && params.category !== "all")
      qs.set("category", params.category);
    if (params.state && params.state !== "all") qs.set("state", params.state);
    if (params.customOrders && params.customOrders !== "all")
      qs.set("customOrders", params.customOrders);
    if (params.minPrice) qs.set("minPrice", params.minPrice);
    if (params.maxPrice) qs.set("maxPrice", params.maxPrice);
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const query = qs.toString();
    return requestJson<{
      success: boolean;
      businesses: ArtisanBusinessRecord[];
      filters: { states: string[] };
      pagination: ArtisanPublicPagination;
    }>(`/api/artisan-businesses/public${query ? `?${query}` : ""}`);
  },

  contact(id: string, message: string) {
    return requestJson<{
      success: boolean;
      message: string;
    }>(`/api/artisan-businesses/${id}/contact`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },

  // Admin endpoints
  adminGetPending() {
    return requestJson<{
      success: boolean;
      businesses: ArtisanBusinessRecord[];
    }>("/api/admin/artisan-businesses/pending");
  },

  adminGetById(id: string) {
    return requestJson<{
      success: boolean;
      business: ArtisanBusinessRecord;
    }>(`/api/admin/artisan-businesses/${id}`);
  },

  adminList(params: { status?: string; search?: string; page?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.search) qs.set("search", params.search);
    if (params.page) qs.set("page", String(params.page));
    const query = qs.toString();
    return requestJson<{
      success: boolean;
      businesses: ArtisanBusinessRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/artisan-businesses${query ? `?${query}` : ""}`);
  },

  adminApprove(id: string) {
    return requestJson<{
      success: boolean;
      message: string;
      business: ArtisanBusinessRecord;
    }>(`/api/admin/artisan-businesses/${id}/approve`, {
      method: "PATCH",
    });
  },

  adminReject(id: string, rejectionReason: string) {
    return requestJson<{
      success: boolean;
      message: string;
      business: ArtisanBusinessRecord;
    }>(`/api/admin/artisan-businesses/${id}/reject`, {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    });
  },
};
