import { ApiClientError } from "@/lib/api/authApi";

export type LandAreaUnit = "Acre" | "Hectare" | "Bigha";
export type FarmVerificationStatus = "Pending" | "Approved" | "Rejected";
export type QuantityUnit = "KG" | "Quintal" | "Ton";
export type CropQuality = "Grade A" | "Grade B" | "Grade C";
export type CropListingStatus =
  | "Draft"
  | "Pending Approval"
  | "Approved"
  | "Rejected"
  | "Sold Out";

export interface FarmerProfileRecord {
  _id: string;
  userId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  profileImage: string;
  address: string;
  state: string;
  district: string;
  village: string;
  pincode: string;
  profileCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FarmRecord {
  _id: string;
  farmerId:
    | string
    | {
        _id: string;
        fullName: string;
        mobileNumber?: string;
        email?: string;
        state?: string;
        district?: string;
        village?: string;
      };
  farmName: string;
  businessCategory?: string;
  landArea: number;
  landAreaUnit: LandAreaUnit;
  farmingType?: "Organic" | "Conventional";
  location: {
    state: string;
    district: string;
    village: string;
    address: string;
  };
  soilType: string;
  irrigationType: string;
  waterSources: string[];
  cultivatedCrops: string[];
  farmImages: string[];
  verificationStatus: FarmVerificationStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CropListingRecord {
  _id: string;
  farmerId:
    | string
    | {
        _id: string;
        fullName: string;
        mobileNumber?: string;
        state?: string;
        district?: string;
      };
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        location?: {
          state: string;
          district: string;
          village?: string;
        };
        verificationStatus?: FarmVerificationStatus;
      };
  cropName: string;
  category: string;
  quantity: number;
  quantityUnit: QuantityUnit;
  expectedPrice: number;
  priceUnit: string;
  quality: CropQuality;
  harvestDate: string;
  availabilityDate: string;
  description: string;
  images: string[];
  listingStatus: CropListingStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

async function requestApi<T>(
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

  const rawText = await res.text();
  let payload: {
    success?: boolean;
    message?: string;
    errors?: Record<string, string>;
  } | null = null;

  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    throw new ApiClientError(
      payload?.message || `Request failed (HTTP ${res.status}).`,
      res.status,
      payload?.errors
    );
  }

  if (!payload) {
    throw new ApiClientError("Invalid response from server.", res.status);
  }

  return payload as T;
}

export const farmerApi = {
  // Farmer Profile
  async getProfile() {
    const res = await fetch("/api/farmers/profile", {
      credentials: "include",
    });
    const payload = await res.json().catch(() => null);
    if (res.status === 404 && payload) {
      return payload as {
        success: boolean;
        profile: null;
        accountDefaults: {
          fullName: string;
          mobileNumber: string;
          email: string;
          isVerified: boolean;
        };
      };
    }
    if (!res.ok) {
      throw new ApiClientError(
        payload?.message || `Request failed (HTTP ${res.status}).`,
        res.status,
        payload?.errors
      );
    }
    return payload as {
      success: boolean;
      profile: FarmerProfileRecord | null;
      accountDefaults: {
        fullName: string;
        mobileNumber: string;
        email: string;
        isVerified: boolean;
      };
    };
  },

  createProfile(formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      profile: FarmerProfileRecord;
    }>("/api/farmers/profile", {
      method: "POST",
      body: formData,
    });
  },

  updateProfile(formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      profile: FarmerProfileRecord;
    }>("/api/farmers/profile", {
      method: "PUT",
      body: formData,
    });
  },

  // Farms
  getMyFarms() {
    return requestApi<{
      success: boolean;
      farms: FarmRecord[];
      profileCompleted: boolean;
    }>("/api/farms/my-farms");
  },

  getFarmById(id: string) {
    return requestApi<{ success: boolean; farm: FarmRecord }>(
      `/api/farms/${id}`
    );
  },

  createFarm(formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      farm: FarmRecord;
    }>("/api/farms", {
      method: "POST",
      body: formData,
    });
  },

  updateFarm(id: string, formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      farm: FarmRecord;
    }>(`/api/farms/${id}`, {
      method: "PUT",
      body: formData,
    });
  },

  deleteFarm(id: string) {
    return requestApi<{ success: boolean; message: string }>(
      `/api/farms/${id}`,
      { method: "DELETE" }
    );
  },

  // Crop Listings
  getMyCrops(status = "all") {
    const qs = status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
    return requestApi<{ success: boolean; crops: CropListingRecord[] }>(
      `/api/crops/my-listings${qs}`
    );
  },

  getCropById(id: string) {
    return requestApi<{ success: boolean; crop: CropListingRecord }>(
      `/api/crops/${id}`
    );
  },

  createCrop(formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      crop: CropListingRecord;
    }>("/api/crops", {
      method: "POST",
      body: formData,
    });
  },

  updateCrop(id: string, formData: FormData) {
    return requestApi<{
      success: boolean;
      message: string;
      crop: CropListingRecord;
    }>(`/api/crops/${id}`, {
      method: "PUT",
      body: formData,
    });
  },

  deleteCrop(id: string) {
    return requestApi<{ success: boolean; message: string }>(
      `/api/crops/${id}`,
      { method: "DELETE" }
    );
  },

  // Admin Verification
  adminGetFarmers() {
    return requestApi<{
      success: boolean;
      farmers: FarmerProfileRecord[];
    }>("/api/admin/farmers");
  },

  adminGetFarms(status = "Pending") {
    return requestApi<{
      success: boolean;
      farms: FarmRecord[];
    }>(`/api/admin/farms/pending?status=${encodeURIComponent(status)}`);
  },

  adminApproveFarm(id: string) {
    return requestApi<{
      success: boolean;
      message: string;
      farm: FarmRecord;
    }>(`/api/admin/farms/${id}/approve`, { method: "PATCH" });
  },

  adminRejectFarm(id: string, rejectionReason: string) {
    return requestApi<{
      success: boolean;
      message: string;
      farm: FarmRecord;
    }>(`/api/admin/farms/${id}/reject`, {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    });
  },

  adminGetCrops(status = "Pending Approval") {
    return requestApi<{
      success: boolean;
      crops: CropListingRecord[];
    }>(`/api/admin/crops/pending?status=${encodeURIComponent(status)}`);
  },

  adminApproveCrop(id: string) {
    return requestApi<{
      success: boolean;
      message: string;
      crop: CropListingRecord;
    }>(`/api/admin/crops/${id}/approve`, { method: "PATCH" });
  },

  adminRejectCrop(id: string, rejectionReason: string) {
    return requestApi<{
      success: boolean;
      message: string;
      crop: CropListingRecord;
    }>(`/api/admin/crops/${id}/reject`, {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    });
  },
};
