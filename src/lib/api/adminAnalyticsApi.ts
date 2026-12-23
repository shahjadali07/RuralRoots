import { ApiClientError } from "./authApi";

export type AnalyticsRange = "7d" | "30d" | "90d" | "12m" | "custom";

export interface AnalyticsQuery {
  range?: string;
  from?: string;
  to?: string;
}

export interface BiOverview {
  totalUsers: number;
  totalTourists: number;
  totalFarmers: number;
  totalFarms: number;
  verifiedFarms: number;
  pendingFarms: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  pendingBookings: number;
}

export interface BiBookings {
  dailyTrends: Array<{
    period: string;
    total: number;
    confirmed: number;
    cancelled: number;
  }>;
  weeklyTrends: Array<{
    period: string;
    total: number;
    confirmed: number;
    cancelled: number;
  }>;
  monthlyTrends: Array<{
    period: string;
    total: number;
    confirmed: number;
    cancelled: number;
  }>;
  statusDistribution: Array<{ name: string; value: number }>;
  growthPercentage: number;
  totalInRange: number;
}

export interface BiRevenue {
  isDemo: boolean;
  label: string;
  disclaimer: string;
  totalSimulatedPaid: number;
  totalRefundedAmount: number;
  netSimulatedRevenue: number;
  averageBookingValue: number;
  successfulCount: number;
  failedCount: number;
  refundedCount: number;
  monthlyTrends: Array<{
    month: string;
    grossRevenue: number;
    refunded: number;
    netRevenue: number;
    transactions: number;
  }>;
}

export interface BiUsers {
  totalTourists: number;
  newRegistrations: number;
  activeTourists: number;
  repeatTourists: number;
  registrationGrowth: Array<{
    date: string;
    tourists: number;
    farmers: number;
  }>;
}

export interface BiFarmers {
  totalFarmers: number;
  verifiedFarmers: number;
  pendingFarmerVerification: number;
  totalActiveFarms: number;
  averagePlatformRating: number;
  totalReviews: number;
  topFarmers: Array<{
    farmerId: string;
    fullName: string;
    district: string;
    state: string;
    totalBookings: number;
    confirmedBookings: number;
    simulatedValue: number;
  }>;
}

export interface BiDestinations {
  mostBookedDestinations: Array<{
    destination: string;
    state: string;
    bookings: number;
    simulatedRevenue: number;
  }>;
  mostSearchedDestinations: Array<{
    destination: string;
    searches: number;
  }>;
  popularActivities: Array<{
    activity: string;
    farmsCount: number;
  }>;
}

export interface BiTopFarms {
  topFarms: Array<{
    farmId: string;
    farmName: string;
    district: string;
    state: string;
    bookings: number;
    confirmedBookings: number;
    simulatedRevenue: number;
    averageRating: number;
  }>;
  highestRatedFarms: Array<{
    farmId: string;
    farmName: string;
    district: string;
    averageRating: number;
    reviewCount: number;
  }>;
}

export interface BiActivityItem {
  id: string;
  category: string;
  title: string;
  description: string;
  timestamp: string;
}

function toQs(q: AnalyticsQuery) {
  const qs = new URLSearchParams();
  if (q.from || q.to) {
    if (q.from) qs.set("from", q.from);
    if (q.to) qs.set("to", q.to);
  } else if (q.range) {
    qs.set("range", q.range);
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

async function biFetch<T>(path: string): Promise<T> {
  const res = await fetch(path, { credentials: "include" });
  const data = await res.json().catch(() => null);
  if (!data || !res.ok || !data.success) {
    throw new ApiClientError(
      data?.message || `Analytics request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export const adminAnalyticsApi = {
  getOverview: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; overview: BiOverview }>(
      `/api/admin/analytics/overview${toQs(q)}`
    ),
  getBookings: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; bookings: BiBookings }>(
      `/api/admin/analytics/bookings${toQs(q)}`
    ),
  getRevenue: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; revenue: BiRevenue }>(
      `/api/admin/analytics/revenue${toQs(q)}`
    ),
  getUsers: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; users: BiUsers }>(
      `/api/admin/analytics/users${toQs(q)}`
    ),
  getFarmers: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; farmers: BiFarmers }>(
      `/api/admin/analytics/farmers${toQs(q)}`
    ),
  getDestinations: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; destinations: BiDestinations }>(
      `/api/admin/analytics/destinations${toQs(q)}`
    ),
  getTopFarms: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; topFarms: BiTopFarms }>(
      `/api/admin/analytics/top-farms${toQs(q)}`
    ),
  getActivities: (q: AnalyticsQuery) =>
    biFetch<{ success: boolean; activities: BiActivityItem[] }>(
      `/api/admin/analytics/activities${toQs(q)}`
    ),
};
