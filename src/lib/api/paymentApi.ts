import { ApiClientError } from "./authApi";

export type DemoPaymentMethod =
  | "UPI"
  | "DEBIT_CARD"
  | "CREDIT_CARD"
  | "NET_BANKING";

export type DemoPaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export interface PaymentRecord {
  _id: string;
  userId: string | { _id: string; name: string; email?: string };
  bookingId:
    | string
    | {
        _id: string;
        bookingCode: string;
        bookingDate: string;
        checkOutDate?: string;
        timeSlot: string;
        visitors: number;
        status: string;
        paymentStatus?: string;
        totalAmount?: number;
      };
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        farmImages?: string[];
        location?: { village?: string; district?: string; state?: string };
      };
  paymentReference: string;
  receiptNumber?: string;
  amount: number;
  currency: string;
  paymentMethod: DemoPaymentMethod;
  status: DemoPaymentStatus;
  transactionType: "DEMO_PAYMENT" | "DEMO_REFUND";
  isDemo: boolean;
  failureReason?: string;
  paidAt?: string | null;
  refundedAt?: string | null;
  refundReference?: string;
  refundRequestStatus?: "NONE" | "REQUESTED" | "APPROVED" | "REJECTED";
  refundRequestReason?: string;
  refundDecisionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FarmerEarningsOverview {
  isDemo: boolean;
  disclaimer: string;
  totalConfirmedValue: number;
  paidBookingsCount: number;
  refundedAmount: number;
  refundedCount: number;
  records: PaymentRecord[];
}

async function paymentFetch<T>(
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

export const paymentApi = {
  createPayment: (payload: {
    bookingId: string;
    paymentMethod: DemoPaymentMethod;
  }) =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      message: string;
      payment: PaymentRecord;
    }>("/api/payments/create", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  processPayment: (
    paymentId: string,
    payload: {
      outcome: "SUCCESS" | "FAILED" | "CANCELLED";
      failureReason?: string;
    }
  ) =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      message: string;
      payment: PaymentRecord;
      booking: {
        _id: string;
        bookingCode: string;
        status: string;
        paymentStatus: string;
      };
    }>(`/api/payments/${paymentId}/process`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyPayments: () =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      payments: PaymentRecord[];
    }>("/api/payments/my-payments"),

  getPaymentById: (paymentId: string) =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      payment: PaymentRecord;
    }>(`/api/payments/${paymentId}`),

  refundPayment: (paymentId: string, reason = "") =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      message: string;
      payment: PaymentRecord;
    }>(`/api/payments/${paymentId}/refund`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  getFarmerEarnings: () =>
    paymentFetch<{
      success: boolean;
      earnings: FarmerEarningsOverview;
    }>("/api/payments/farmer-earnings"),

  requestRefund: (paymentId: string, reason = "") =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      message: string;
      payment: PaymentRecord;
    }>(`/api/payments/${paymentId}/request-refund`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  decideRefund: (
    paymentId: string,
    payload: { decision: "APPROVE" | "REJECT"; decisionReason?: string }
  ) =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      message: string;
      payment: PaymentRecord;
    }>(`/api/payments/${paymentId}/refund-decision`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getAdminAllPayments: (status = "ALL") =>
    paymentFetch<{
      success: boolean;
      isDemo: boolean;
      summary: {
        totalTransactions: number;
        successfulCount: number;
        failedCount: number;
        refundedCount: number;
        pendingCount: number;
        totalSimulatedAmount: number;
      };
      payments: PaymentRecord[];
    }>(`/api/payments/admin/all?status=${encodeURIComponent(status)}`),

  getReceiptUrl: (paymentId: string) => `/api/payments/${paymentId}/receipt`,
};
