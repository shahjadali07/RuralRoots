import { ApiClientError } from "./authApi";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

export interface TimeSlotItem {
  _id?: string;
  slotLabel: string;
  startTime?: string;
  endTime?: string;
  maxCapacity: number;
  bookedVisitors: number;
  isSlotAvailable: boolean;
}

export interface AvailabilityRecord {
  _id: string;
  farm: string;
  farmer: string;
  date: string; // YYYY-MM-DD
  timeSlots: TimeSlotItem[];
  maximumCapacity: number;
  bookedVisitors: number;
  pricePerVisitor: number;
  isAvailable: boolean;
  blockReason?: string;
  isRecurring?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingRecord {
  _id: string;
  bookingCode: string;
  customer:
    | string
    | {
        _id: string;
        name: string;
        email: string;
        phone?: string;
      };
  farmer:
    | string
    | {
        _id: string;
        fullName: string;
        mobileNumber?: string;
        village?: string;
        district?: string;
        state?: string;
      };
  farm:
    | string
    | {
        _id: string;
        farmName: string;
        farmImages?: string[];
        location?: {
          village?: string;
          district?: string;
          state?: string;
        };
      };
  availability: string;
  bookingDate: string;
  timeSlot: string;
  visitors: number;
  pricePerVisitor: number;
  totalAmount: number;
  status: BookingStatus;
  notes?: string;
  cancellationReason?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FarmerBookingStats {
  pending: number;
  confirmed: number;
  rejected: number;
  cancelled: number;
  completed: number;
}

async function bookingFetch<T>(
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

export const bookingApi = {
  // Availability
  getFarmAvailability: (farmId: string, from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    const query = qs.toString();
    return bookingFetch<{
      success: boolean;
      availability: AvailabilityRecord[];
    }>(`/api/availability/${farmId}${query ? `?${query}` : ""}`);
  },

  upsertAvailability: (payload: {
    farmId: string;
    date: string;
    timeSlots: Array<{
      slotLabel: string;
      startTime?: string;
      endTime?: string;
      maxCapacity: number;
      isSlotAvailable?: boolean;
    }>;
    pricePerVisitor: number;
    isAvailable?: boolean;
    blockReason?: string;
    isRecurring?: boolean;
    recurringDays?: number;
  }) =>
    bookingFetch<{
      success: boolean;
      message: string;
      availability: AvailabilityRecord;
      records: AvailabilityRecord[];
    }>("/api/availability", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAvailability: (
    id: string,
    payload: {
      timeSlots?: Array<{
        slotLabel: string;
        startTime?: string;
        endTime?: string;
        maxCapacity: number;
        isSlotAvailable?: boolean;
      }>;
      pricePerVisitor?: number;
      isAvailable?: boolean;
      blockReason?: string;
    }
  ) =>
    bookingFetch<{
      success: boolean;
      message: string;
      availability: AvailabilityRecord;
    }>(`/api/availability/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteAvailability: (id: string) =>
    bookingFetch<{ success: boolean; message: string }>(
      `/api/availability/${id}`,
      { method: "DELETE" }
    ),

  // Bookings
  createBooking: (payload: {
    farmId: string;
    bookingDate: string;
    timeSlot: string;
    visitors: number;
    notes?: string;
  }) =>
    bookingFetch<{
      success: boolean;
      message: string;
      booking: BookingRecord;
    }>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyBookings: (status = "all") =>
    bookingFetch<{
      success: boolean;
      bookings: BookingRecord[];
      pagination: { total: number; page: number; pages: number };
    }>(`/api/bookings/my-bookings?status=${encodeURIComponent(status)}`),

  getBookingById: (id: string) =>
    bookingFetch<{
      success: boolean;
      booking: BookingRecord;
    }>(`/api/bookings/${id}`),

  getFarmerBookings: (status = "all") =>
    bookingFetch<{
      success: boolean;
      bookings: BookingRecord[];
      stats: FarmerBookingStats;
    }>(`/api/bookings/farmer?status=${encodeURIComponent(status)}`),

  updateBookingStatus: (
    id: string,
    payload: { status: BookingStatus; rejectionReason?: string }
  ) =>
    bookingFetch<{
      success: boolean;
      message: string;
      booking: BookingRecord;
    }>(`/api/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  cancelBooking: (id: string, cancellationReason = "") =>
    bookingFetch<{
      success: boolean;
      message: string;
      booking: BookingRecord;
    }>(`/api/bookings/${id}/cancel`, {
      method: "PATCH",
      body: JSON.stringify({ cancellationReason }),
    }),
};
