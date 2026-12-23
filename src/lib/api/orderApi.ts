import { ApiClientError } from "./authApi";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Ready for Dispatch"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "Cash on Delivery" | "Online Payment" | "UPI";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Dispatch",
  "Shipped",
  "Delivered",
];

export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Ready for Dispatch", "Cancelled"],
  "Ready for Dispatch": ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

export interface CartItemRecord {
  _id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  isAvailable: boolean;
  unavailableReason: string | null;
  product: {
    _id: string;
    productName: string;
    category: string;
    price: number;
    unit: string;
    availableQuantity: number;
    minimumOrderQuantity: number;
    images: string[];
    availabilityStatus: string;
    organicStatus?: string;
    farm?: {
      _id: string;
      farmName: string;
      location?: {
        village?: string;
        district?: string;
        state?: string;
      };
    } | null;
    farmer?: {
      _id: string;
      fullName: string;
      village?: string;
      district?: string;
      state?: string;
    } | null;
  };
}

export interface CartRecord {
  _id: string;
  buyerId: string;
  items: CartItemRecord[];
  itemCount: number;
  hasUnavailableItems: boolean;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
}

export interface OrderItemSnapshot {
  productId: string;
  farmerId: string;
  farmId: string;
  productName: string;
  unit: string;
  image: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface FarmerFulfillmentRecord {
  _id: string;
  farmerId:
    | string
    | {
        _id: string;
        fullName: string;
        mobileNumber?: string;
        village?: string;
        district?: string;
        state?: string;
      };
  farmId:
    | string
    | {
        _id: string;
        farmName: string;
        location?: {
          village?: string;
          district?: string;
          state?: string;
        };
      };
  items: OrderItemSnapshot[];
  subtotal: number;
  status: OrderStatus;
  shipmentDetails?: {
    carrier?: string;
    trackingNumber?: string;
    estimatedDeliveryDate?: string | null;
    notes?: string;
  };
  updatedAt: string;
}

export interface OrderDeliveryAddress {
  buyerName: string;
  mobileNumber: string;
  completeAddress: string;
  state: string;
  district: string;
  pincode: string;
  instructions?: string;
}

export interface OrderRecord {
  _id: string;
  orderId: string;
  buyerId: string;
  items: OrderItemSnapshot[];
  farmerFulfillments: FarmerFulfillmentRecord[];
  deliveryAddress: OrderDeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderTrackingEvent {
  _id: string;
  orderId: string;
  farmerId?: string | null;
  status: OrderStatus;
  description: string;
  updatedBy: string;
  updatedAt: string;
}

export interface OrderTrackingResponse {
  orderId: string;
  _id: string;
  placedAt: string;
  currentStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  deliveryAddress: OrderDeliveryAddress;
  farmerFulfillments: FarmerFulfillmentRecord[];
  timeline: OrderTrackingEvent[];
}

export interface FarmerOrderRecord {
  _id: string;
  orderId: string;
  createdAt: string;
  buyer: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
  deliveryAddress: OrderDeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  parentOrderStatus: OrderStatus;
  fulfillment: FarmerFulfillmentRecord;
}

export interface FarmerOrderStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSales: number;
}

async function orderFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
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

export const orderApi = {
  // Cart
  getCart: () => orderFetch<{ success: boolean; cart: CartRecord }>("/api/cart"),

  addToCart: (productId: string, quantity = 1) =>
    orderFetch<{ success: boolean; message: string; cart: CartRecord }>(
      "/api/cart",
      {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
      }
    ),

  updateCartItem: (itemId: string, quantity: number) =>
    orderFetch<{ success: boolean; message: string; cart: CartRecord }>(
      `/api/cart/${itemId}`,
      {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      }
    ),

  removeCartItem: (itemId: string) =>
    orderFetch<{ success: boolean; message: string; cart: CartRecord }>(
      `/api/cart/${itemId}`,
      {
        method: "DELETE",
      }
    ),

  // Buyer Orders
  placeOrder: (payload: {
    buyerName: string;
    mobileNumber: string;
    completeAddress: string;
    state: string;
    district: string;
    pincode: string;
    instructions?: string;
    paymentMethod: PaymentMethod;
    idempotencyKey?: string;
  }) =>
    orderFetch<{ success: boolean; message: string; order: OrderRecord }>(
      "/api/orders",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  getMyOrders: () =>
    orderFetch<{ success: boolean; orders: OrderRecord[] }>("/api/orders"),

  getOrderById: (orderId: string) =>
    orderFetch<{
      success: boolean;
      order: OrderRecord;
      tracking: OrderTrackingEvent[];
    }>(`/api/orders/${encodeURIComponent(orderId)}`),

  cancelOrder: (orderId: string) =>
    orderFetch<{ success: boolean; message: string; order: OrderRecord }>(
      `/api/orders/${encodeURIComponent(orderId)}/cancel`,
      { method: "PATCH" }
    ),

  getOrderTracking: (orderId: string) =>
    orderFetch<{ success: boolean; tracking: OrderTrackingResponse }>(
      `/api/orders/${encodeURIComponent(orderId)}/tracking`
    ),

  // Farmer Orders
  getFarmerOrders: () =>
    orderFetch<{
      success: boolean;
      orders: FarmerOrderRecord[];
      stats: FarmerOrderStats;
    }>("/api/farmer/orders"),

  getFarmerOrderById: (orderId: string) =>
    orderFetch<{
      success: boolean;
      order: FarmerOrderRecord;
      tracking: OrderTrackingEvent[];
    }>(`/api/farmer/orders/${encodeURIComponent(orderId)}`),

  updateFarmerOrderStatus: (
    orderId: string,
    payload: {
      status: OrderStatus;
      description?: string;
      carrier?: string;
      trackingNumber?: string;
      estimatedDeliveryDate?: string;
      shipmentNotes?: string;
    }
  ) =>
    orderFetch<{
      success: boolean;
      message: string;
      order: {
        _id: string;
        orderId: string;
        parentOrderStatus: OrderStatus;
        paymentStatus: PaymentStatus;
        fulfillment: FarmerFulfillmentRecord;
      };
    }>(`/api/farmer/orders/${encodeURIComponent(orderId)}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
