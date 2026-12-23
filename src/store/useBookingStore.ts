"use client";

import { create } from "zustand";
import {
  AuthUser,
  BookingDraft,
  BookingStatus,
  DashboardBooking,
  FarmReview,
  FarmStay,
  SearchFilters,
  UserRole,
} from "@/types";
import { FARM_STAYS } from "@/data/mockData";
import {
  DEMO_USERS,
  INITIAL_HOST_BOOKINGS,
  INITIAL_TOURIST_BOOKINGS,
  INITIAL_TOURIST_REVIEWS,
} from "@/data/dashboardData";

export interface DemoPaymentItem {
  id: string;
  paymentReference: string;
  bookingCode: string;
  farmTitle: string;
  amount: number;
  paymentMethod: string;
  status: "SUCCESS" | "REFUNDED";
  createdAt: string;
  refundReference?: string;
}

interface BookingState {
  searchFilters: SearchFilters;
  savedFarmIds: string[];
  bookingDraft: BookingDraft | null;
  confirmedBookings: (BookingDraft & { confirmationCode: string; createdAt: string })[];
  demoPayments: DemoPaymentItem[];

  // Auth & Dashboard State
  currentUser: AuthUser | null;
  touristBookings: DashboardBooking[];
  touristReviews: FarmReview[];
  hostBookings: DashboardBooking[];
  hostFarms: FarmStay[];

  setSearchFilters: (filters: Partial<SearchFilters>) => void;
  resetSearchFilters: () => void;
  toggleSavedFarm: (farmId: string) => void;
  setBookingDraft: (draft: BookingDraft | null) => void;
  confirmBooking: (draft: BookingDraft) => string;
  addDemoPayment: (item: Omit<DemoPaymentItem, "id" | "status" | "createdAt">) => void;
  refundDemoPayment: (id: string) => void;

  loginUser: (role: UserRole, overrides?: Partial<AuthUser>) => void;
  logoutUser: () => void;
  updateUserProfile: (updates: Partial<AuthUser>) => void;
  cancelTouristBooking: (bookingId: string) => void;
  addTouristReview: (review: Omit<FarmReview, "_id">) => void;
  updateHostBookingStatus: (bookingId: string, status: BookingStatus) => void;
  addHostFarm: (farm: Omit<FarmStay, "_id" | "slug" | "rating" | "reviewCount" | "host">) => void;
}

const defaultFilters: SearchFilters = {
  location: "",
  checkIn: "",
  checkOut: "",
  guests: 2,
};

export const useBookingStore = create<BookingState>((set, get) => ({
  searchFilters: defaultFilters,
  savedFarmIds: ["farm-1", "farm-3"],
  bookingDraft: null,
  confirmedBookings: [],
  demoPayments: [],

  currentUser: DEMO_USERS.tourist,
  touristBookings: INITIAL_TOURIST_BOOKINGS,
  touristReviews: INITIAL_TOURIST_REVIEWS,
  hostBookings: INITIAL_HOST_BOOKINGS,
  hostFarms: FARM_STAYS.slice(0, 2),

  setSearchFilters: (filters) =>
    set((state) => ({
      searchFilters: { ...state.searchFilters, ...filters },
    })),
  resetSearchFilters: () => set({ searchFilters: defaultFilters }),
  toggleSavedFarm: (farmId) =>
    set((state) => {
      const exists = state.savedFarmIds.includes(farmId);
      return {
        savedFarmIds: exists
          ? state.savedFarmIds.filter((id) => id !== farmId)
          : [...state.savedFarmIds, farmId],
      };
    }),
  setBookingDraft: (draft) => set({ bookingDraft: draft }),
  confirmBooking: (draft) => {
    const code = `RR-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const farm = FARM_STAYS.find((f) => f._id === draft.farmId);
    const user = get().currentUser ?? DEMO_USERS.tourist;
    const newBooking: DashboardBooking = {
      id: `tb-${Date.now()}`,
      confirmationCode: code,
      farmId: draft.farmId,
      farmTitle: draft.farmTitle,
      farmLocation: farm?.location ?? "Rural India",
      farmImage: farm?.image ?? "/images/farm-coorg.jpg",
      guestName: user.name,
      guestEmail: user.email,
      checkIn: draft.checkIn || "2027-02-14",
      checkOut: draft.checkOut || "2027-02-17",
      nights: 3,
      guests: draft.guests,
      totalAmount: draft.pricePerNight * 3,
      status: "upcoming",
      experiences: draft.selectedExperienceIds,
    };

    set((state) => ({
      bookingDraft: null,
      confirmedBookings: [
        {
          ...draft,
          confirmationCode: code,
          createdAt: new Date().toISOString(),
        },
        ...state.confirmedBookings,
      ],
      touristBookings: [newBooking, ...state.touristBookings],
    }));
    return code;
  },

  loginUser: (role, overrides) => {
    const base = DEMO_USERS[role];
    const name = overrides?.name?.trim() || base.name;
    const initials = name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    set({
      currentUser: {
        ...base,
        ...overrides,
        name,
        role,
        avatarInitials: initials || base.avatarInitials,
      },
    });
  },
  logoutUser: () => set({ currentUser: null }),
  updateUserProfile: (updates) =>
    set((state) => ({
      currentUser: state.currentUser ? { ...state.currentUser, ...updates } : null,
    })),
  cancelTouristBooking: (bookingId) =>
    set((state) => ({
      touristBookings: state.touristBookings.map((b) =>
        b.id === bookingId ? { ...b, status: "cancelled" } : b
      ),
    })),
  addDemoPayment: (item) =>
    set((state) => ({
      demoPayments: [
        {
          ...item,
          id: `dpay-${Date.now()}`,
          status: "SUCCESS",
          createdAt: new Date().toISOString(),
        },
        ...state.demoPayments,
      ],
    })),
  refundDemoPayment: (id) =>
    set((state) => {
      const target = state.demoPayments.find((p) => p.id === id);
      const refundRef = `RFND-DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      return {
        demoPayments: state.demoPayments.map((p) =>
          p.id === id
            ? { ...p, status: "REFUNDED", refundReference: refundRef }
            : p
        ),
        touristBookings: target
          ? state.touristBookings.map((b) =>
              b.confirmationCode === target.bookingCode
                ? { ...b, status: "cancelled" }
                : b
            )
          : state.touristBookings,
      };
    }),
  addTouristReview: (review) =>
    set((state) => ({
      touristReviews: [
        { ...review, _id: `trev-${Date.now()}` },
        ...state.touristReviews,
      ],
    })),
  updateHostBookingStatus: (bookingId, status) =>
    set((state) => ({
      hostBookings: state.hostBookings.map((b) =>
        b.id === bookingId ? { ...b, status } : b
      ),
    })),
  addHostFarm: (farmInput) =>
    set((state) => {
      const slug = farmInput.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const newFarm: FarmStay = {
        ...farmInput,
        _id: `farm-host-${Date.now()}`,
        slug,
        rating: 5.0,
        reviewCount: 1,
        host: {
          _id: "host-1",
          name: state.currentUser?.name ?? DEMO_USERS.farmer.name,
          village: farmInput.location,
          yearsHosting: 6,
          bio: state.currentUser?.bio ?? DEMO_USERS.farmer.bio ?? "",
          languages: ["English", "Hindi", "Kannada"],
          verified: true,
        },
      };
      return {
        hostFarms: [newFarm, ...state.hostFarms],
      };
    }),
}));
