import { ApiClientError } from "./authApi";

export type FarmerVerificationStatus =
  | "Pending"
  | "Under Review"
  | "Verified"
  | "Rejected"
  | "Suspended";

export type FarmApprovalStatus =
  | "Pending"
  | "Under Review"
  | "Approved"
  | "Rejected"
  | "Inactive";

export interface AdminOverviewStats {
  totalFarmers: number;
  totalTourists: number;
  totalFarms: number;
  pendingFarmerVerifications: number;
  pendingFarmApprovals: number;
  totalBookings: number;
  completedBookings: number;
  totalRevenue: number;
}

export interface AdminDashboardResponse {
  success: boolean;
  stats: AdminOverviewStats;
  recentRegistrations: Array<{
    _id: string;
    name: string;
    email: string;
    role: string;
    accountStatus: string;
    isVerified: boolean;
    createdAt: string;
  }>;
  pendingVerificationRequests: AdminFarmerVerificationRecord[];
  recentFarms: AdminFarmRecord[];
  recentBookings: AdminBookingRecord[];
  charts: {
    monthlyRegistrations: Array<{
      month: string;
      farmers: number;
      tourists: number;
    }>;
    bookingStatistics: Array<{ status: string; count: number }>;
  };
}

export interface AdminFarmerDocument {
  _id: string;
  docType: string;
  filename: string;
  originalName: string;
  mimeType: string;
  uploadedAt: string;
}

export interface AdminFarmerVerificationRecord {
  _id: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  state: string;
  district: string;
  village: string;
  address: string;
  pincode: string;
  verificationStatus: FarmerVerificationStatus;
  rejectionReason?: string;
  requestedDocumentsNote?: string;
  identityDocuments?: AdminFarmerDocument[];
  reviewedAt?: string | null;
  createdAt: string;
  userId?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    accountStatus: string;
    isVerified: boolean;
  };
}

export interface AdminFarmRecord {
  _id: string;
  farmName: string;
  description?: string;
  landArea: number;
  landAreaUnit: string;
  farmingType: string;
  cultivatedCrops: string[];
  farmImages: string[];
  verificationStatus: FarmApprovalStatus;
  rejectionReason?: string;
  modificationNote?: string;
  location: {
    state: string;
    district: string;
    village: string;
    address: string;
  };
  createdAt: string;
  farmerId?: {
    _id: string;
    fullName: string;
    mobileNumber?: string;
    email?: string;
    district?: string;
    state?: string;
  };
}

export interface AdminTouristRecord {
  _id: string;
  name: string;
  email: string;
  phone: string;
  isVerified: boolean;
  accountStatus: "active" | "inactive" | "suspended";
  createdAt: string;
  bookingsCount: number;
}

export interface AdminBookingRecord {
  _id: string;
  bookingCode: string;
  bookingDate: string;
  timeSlot: string;
  visitors: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  customer?: { _id: string; name: string; email: string; phone?: string };
  farmer?: { _id: string; fullName: string; district?: string; state?: string };
  farm?: { _id: string; farmName: string };
}

export interface AdminAnalyticsResponse {
  success: boolean;
  analytics: {
    userGrowth: Array<{
      _id: { month: string; role: string };
      count: number;
    }>;
    farmGrowth: Array<{ month: string; count: number }>;
    bookingTrends: Array<{ month: string; bookings: number; revenue: number }>;
    popularFarms: Array<{
      farmId: string;
      farmName: string;
      bookings: number;
      visitors: number;
      revenue: number;
    }>;
    activeFarmers: Array<{
      farmerId: string;
      fullName: string;
      bookings: number;
      revenue: number;
    }>;
  };
}

export interface AdminActivityLogRecord {
  _id: string;
  actionType: string;
  targetModel: string;
  targetId: string;
  description: string;
  createdAt: string;
  adminId?: {
    _id: string;
    name: string;
    email: string;
  };
}

async function adminFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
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

export const adminApi = {
  getDashboardStats: () =>
    adminFetch<AdminDashboardResponse>("/api/admin/dashboard/stats"),

  getFarmerVerifications: (params?: {
    status?: string;
    search?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all")
      qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    if (params?.page) qs.set("page", String(params.page));
    const q = qs.toString();
    return adminFetch<{
      success: boolean;
      farmers: AdminFarmerVerificationRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/farmers/verifications${q ? `?${q}` : ""}`);
  },

  verifyFarmer: (id: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farmers/${id}/verify`,
      { method: "PATCH" }
    ),

  rejectFarmer: (id: string, rejectionReason: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farmers/${id}/reject`,
      {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason }),
      }
    ),

  requestFarmerDocs: (id: string, note: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farmers/${id}/request-docs`,
      {
        method: "PATCH",
        body: JSON.stringify({ note }),
      }
    ),

  updateFarmerAccountStatus: (id: string, action: "suspend" | "reactivate") =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farmers/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ action }),
      }
    ),

  getAllFarms: (params?: {
    status?: string;
    search?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all")
      qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    if (params?.page) qs.set("page", String(params.page));
    const q = qs.toString();
    return adminFetch<{
      success: boolean;
      farms: AdminFarmRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/farms${q ? `?${q}` : ""}`);
  },

  approveFarm: (id: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farms/${id}/approve`,
      { method: "PATCH" }
    ),

  rejectFarm: (id: string, rejectionReason: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farms/${id}/reject`,
      {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason }),
      }
    ),

  requestFarmModifications: (id: string, modificationNote: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farms/${id}/request-modifications`,
      {
        method: "PATCH",
        body: JSON.stringify({ modificationNote }),
      }
    ),

  deactivateFarm: (id: string) =>
    adminFetch<{ success: boolean; message: string }>(
      `/api/admin/farms/${id}/deactivate`,
      { method: "PATCH" }
    ),

  getTourists: (params?: {
    status?: string;
    search?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all")
      qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    if (params?.page) qs.set("page", String(params.page));
    const q = qs.toString();
    return adminFetch<{
      success: boolean;
      tourists: AdminTouristRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/tourists${q ? `?${q}` : ""}`);
  },

  getTouristDetails: (id: string) =>
    adminFetch<{
      success: boolean;
      tourist: AdminTouristRecord;
      bookings: AdminBookingRecord[];
    }>(`/api/admin/tourists/${id}`),

  getBookings: (params?: {
    status?: string;
    from?: string;
    to?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all")
      qs.set("status", params.status);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    if (params?.page) qs.set("page", String(params.page));
    const q = qs.toString();
    return adminFetch<{
      success: boolean;
      bookings: AdminBookingRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/bookings${q ? `?${q}` : ""}`);
  },

  getAnalytics: () =>
    adminFetch<AdminAnalyticsResponse>("/api/admin/analytics"),

  getReviews: () =>
    adminFetch<{
      success: boolean;
      reviews: Array<{
        _id: string;
        reviewerName: string;
        rating: number;
        comment: string;
        createdAt: string;
        farmId?: { farmName: string };
      }>;
    }>("/api/admin/reviews"),

  getActivityLogs: (page = 1) =>
    adminFetch<{
      success: boolean;
      logs: AdminActivityLogRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/admin/activity-logs?page=${page}`),
};
