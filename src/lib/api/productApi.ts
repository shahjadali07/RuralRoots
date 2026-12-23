import { ApiClientError } from "@/lib/api/authApi";

export type ProductUnit = "kg" | "quintal" | "ton";
export type ProductQualityGrade =
  | "Grade A"
  | "Grade B"
  | "Grade C"
  | "Export Quality";
export type ProductOrganicStatus = "Organic" | "Conventional";
export type ProductAvailabilityStatus =
  | "Available"
  | "Limited Stock"
  | "Out of Stock"
  | "Upcoming Harvest";

export interface ProductRecord {
  _id: string;
  farmerId:
    | string
    | {
        _id: string;
        fullName: string;
        profileImage?: string;
        state?: string;
        district?: string;
        village?: string;
        isVerified?: boolean;
        mobileNumber?: string;
        email?: string;
      };
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        location?: {
          state: string;
          district: string;
          village: string;
          address?: string;
        };
        farmingType?: string;
        verificationStatus?: string;
      };
  productName: string;
  description: string;
  category: string;
  images: string[];
  quantity: number;
  unit: ProductUnit;
  minimumOrderQuantity: number;
  expectedFutureQuantity: number;
  price: number;
  minNegotiablePrice: number | null;
  bulkPricing: string;
  qualityGrade: ProductQualityGrade;
  qualityDescription: string;
  organicStatus: ProductOrganicStatus;
  certifications: string;
  harvestDate: string;
  availabilityDate: string;
  freshnessInfo: string;
  availabilityStatus: ProductAvailabilityStatus;
  viewsCount: number;
  inquiriesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPerformance {
  totalProducts: number;
  availableCount: number;
  limitedOrOutCount: number;
  totalViews: number;
  totalInquiries: number;
}

export interface ProductQueryParams {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  location?: string;
  organicStatus?: string;
  minQuantity?: string;
  qualityGrade?: string;
  availabilityStatus?: string;
  sort?: "recent" | "price_asc" | "price_desc" | "quantity_desc";
  page?: number;
  limit?: number;
}

async function requestProductApi<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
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

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      payload?.message || `Request failed (HTTP ${res.status}).`,
      res.status,
      payload?.errors
    );
  }
  return payload as T;
}

export const productApi = {
  getProducts(params: ProductQueryParams = {}) {
    const qs = new URLSearchParams();
    if (params.search?.trim()) qs.set("search", params.search.trim());
    if (params.category && params.category !== "all")
      qs.set("category", params.category);
    if (params.minPrice?.trim()) qs.set("minPrice", params.minPrice.trim());
    if (params.maxPrice?.trim()) qs.set("maxPrice", params.maxPrice.trim());
    if (params.location?.trim()) qs.set("location", params.location.trim());
    if (params.organicStatus && params.organicStatus !== "all")
      qs.set("organicStatus", params.organicStatus);
    if (params.minQuantity?.trim())
      qs.set("minQuantity", params.minQuantity.trim());
    if (params.qualityGrade && params.qualityGrade !== "all")
      qs.set("qualityGrade", params.qualityGrade);
    if (params.availabilityStatus && params.availabilityStatus !== "all")
      qs.set("availabilityStatus", params.availabilityStatus);
    if (params.sort && params.sort !== "recent") qs.set("sort", params.sort);
    if (params.page && params.page > 1) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();

    return requestProductApi<{
      success: boolean;
      products: ProductRecord[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
    }>(`/api/products${q ? `?${q}` : ""}`);
  },

  getMyProducts() {
    return requestProductApi<{
      success: boolean;
      products: ProductRecord[];
      performance: ProductPerformance;
    }>("/api/products/my-products");
  },

  getProductById(productId: string) {
    return requestProductApi<{
      success: boolean;
      product: ProductRecord;
    }>(`/api/products/${productId}`);
  },

  createProduct(formData: FormData) {
    return requestProductApi<{
      success: boolean;
      message: string;
      product: ProductRecord;
    }>("/api/products", {
      method: "POST",
      body: formData,
    });
  },

  updateProduct(productId: string, formData: FormData) {
    return requestProductApi<{
      success: boolean;
      message: string;
      product: ProductRecord;
    }>(`/api/products/${productId}`, {
      method: "PUT",
      body: formData,
    });
  },

  updateAvailability(
    productId: string,
    body: {
      availabilityStatus?: ProductAvailabilityStatus;
      quantity?: number;
    }
  ) {
    return requestProductApi<{
      success: boolean;
      message: string;
      product: ProductRecord;
    }>(`/api/products/${productId}/availability`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  deleteProduct(productId: string) {
    return requestProductApi<{ success: boolean; message: string }>(
      `/api/products/${productId}`,
      { method: "DELETE" }
    );
  },

  inquireProduct(productId: string, message: string) {
    return requestProductApi<{ success: boolean; message: string }>(
      `/api/products/${productId}/inquire`,
      {
        method: "POST",
        body: JSON.stringify({ message }),
      }
    );
  },
};
