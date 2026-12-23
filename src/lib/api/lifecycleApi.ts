import { ApiClientError } from "./authApi";

export type LifecycleStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLATION_REQUESTED"
  | "UNDER_REVIEW"
  | "CANCELLED"
  | "EXPIRED";

export interface CancellationPolicyQuote {
  isDemoPolicy: boolean;
  daysUntilCheckIn: number;
  refundPercentage: number;
  paidAmount: number;
  refundAmount: number;
  tierLabel: string;
  rulesSummary: string[];
}

export interface ModificationQuote {
  bookingId: string;
  bookingCode: string;
  requestedCheckInDate: string;
  requestedCheckOutDate: string;
  requestedVisitors: number;
  timeSlot: string;
  pricePerVisitor: number;
  oldTotalAmount: number;
  newTotalAmount: number;
  priceDifference: number;
}

export interface LifecycleBookingRecord {
  _id: string;
  bookingCode: string;
  bookingDate: string;
  checkOutDate?: string;
  timeSlot: string;
  visitors: number;
  totalAmount: number;
  status: string;
  lifecycleStatus?: LifecycleStatus;
  paymentStatus?: string;
  customer?: { _id: string; name: string; email?: string; phone?: string };
  farmer?: { _id: string; fullName?: string };
  farm?: { _id: string; farmName: string; location?: { district?: string; state?: string } };
  cancellationRequest?: {
    requestedByRole?: "tourist" | "farmer" | null;
    reason?: string;
    comments?: string;
    requestedAt?: string;
    status?: "NONE" | "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
    estimatedRefundPercentage?: number;
    estimatedRefundAmount?: number;
    adminDecisionReason?: string;
    decidedAt?: string;
  };
  modificationRequest?: {
    status?: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
    requestedCheckInDate?: string;
    requestedCheckOutDate?: string;
    requestedVisitors?: number;
    priceDifference?: number;
    newTotalAmount?: number;
    reason?: string;
    decisionReason?: string;
  };
  payment?: {
    _id: string;
    paymentReference: string;
    amount: number;
    status: string;
    refundAmount?: number;
    refundPercentage?: number;
    refundStatus?: string;
    refundReference?: string;
  } | null;
  refundCalculation?: CancellationPolicyQuote;
}

async function lifecycleFetch<T>(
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

export const lifecycleApi = {
  getCancellationQuote: (bookingId: string) =>
    lifecycleFetch<{
      success: boolean;
      quote: {
        bookingId: string;
        bookingCode: string;
        lifecycleStatus: LifecycleStatus;
        hasPaidPayment: boolean;
        policy: CancellationPolicyQuote;
      };
    }>(`/api/bookings/${bookingId}/cancellation-quote`),

  requestTouristCancellation: (
    bookingId: string,
    payload: { reason: string; comments?: string }
  ) =>
    lifecycleFetch<{
      success: boolean;
      message: string;
      booking: LifecycleBookingRecord;
      policy: CancellationPolicyQuote;
    }>(`/api/bookings/${bookingId}/request-cancellation`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  requestFarmerCancellation: (
    bookingId: string,
    payload: { reason: string; comments?: string }
  ) =>
    lifecycleFetch<{
      success: boolean;
      message: string;
      booking: LifecycleBookingRecord;
    }>(`/api/bookings/${bookingId}/farmer-cancellation`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  quoteModification: (
    bookingId: string,
    payload: {
      requestedCheckInDate: string;
      requestedCheckOutDate?: string;
      requestedVisitors: number;
    }
  ) =>
    lifecycleFetch<{ success: boolean; quote: ModificationQuote }>(
      `/api/bookings/${bookingId}/modification-quote`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  requestModification: (
    bookingId: string,
    payload: {
      requestedCheckInDate: string;
      requestedCheckOutDate?: string;
      requestedVisitors: number;
      reason?: string;
      confirm: true;
    }
  ) =>
    lifecycleFetch<{
      success: boolean;
      message: string;
      booking: LifecycleBookingRecord;
      quote: ModificationQuote;
    }>(`/api/bookings/${bookingId}/request-modification`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  decideModification: (
    bookingId: string,
    payload: { decision: "APPROVE" | "REJECT"; decisionReason?: string }
  ) =>
    lifecycleFetch<{
      success: boolean;
      message: string;
      booking: LifecycleBookingRecord;
    }>(`/api/bookings/${bookingId}/modification-decision`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getCancellationHistory: () =>
    lifecycleFetch<{
      success: boolean;
      history: LifecycleBookingRecord[];
    }>("/api/bookings/cancellations/history"),

  listAdminCancellations: (params?: {
    status?: string;
    from?: string;
    to?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    const q = qs.toString();
    return lifecycleFetch<{
      success: boolean;
      requests: LifecycleBookingRecord[];
    }>(`/api/admin/cancellations${q ? `?${q}` : ""}`);
  },

  decideAdminCancellation: (
    bookingId: string,
    payload: {
      decision: "UNDER_REVIEW" | "APPROVE" | "REJECT";
      adminDecisionReason?: string;
    }
  ) =>
    lifecycleFetch<{
      success: boolean;
      message: string;
      booking: LifecycleBookingRecord;
    }>(`/api/admin/cancellations/${bookingId}/decision`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
