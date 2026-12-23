import { ApiClientError } from "./authApi";

export interface RecommendedFarmItem {
  farm: {
    _id: string;
    farmName: string;
    farmingType: string;
    farmImages: string[];
    cultivatedCrops: string[];
    landArea: number;
    landAreaUnit: string;
    location: {
      village: string;
      district: string;
      state: string;
    };
  };
  matchScore: number;
  matchReasons: string[];
  distanceKm?: number | null;
  coordinates?: { lat: number; lng: number } | null;
  averageRating: number;
  reviewCount: number;
  pricePerVisitor: number;
  availableSpots: number;
  hasOpenCapacity: boolean;
}

export interface BudgetLineItem {
  category: "accommodation" | "food" | "activities" | "transportation" | "additional";
  label: string;
  amount: number;
  source: "actual" | "estimated";
  note?: string;
}

export interface BudgetBreakdown {
  experienceCharges: number;
  accommodation: number;
  food: number;
  transportation: number;
  additionalActivities: number;
  totalEstimatedCost: number;
  totalBudget?: number;
  remainingBalance?: number;
  isWithinBudget?: boolean;
  costPerPerson?: number;
  dailyExpenseEstimate?: number;
  actualPricesTotal?: number;
  estimatedExpensesTotal?: number;
  lineItems?: BudgetLineItem[];
  missingPriceWarnings?: string[];
}

export interface BudgetInputs {
  totalBudget: number;
  destination?: string;
  startDate?: string;
  days: number;
  adults: number;
  children: number;
  rooms: number;
  transportationPreference: string;
  preferredAccommodation: string;
  preferredActivities?: string[];
}

export interface BudgetEvaluatedFarm {
  farm: RecommendedFarmItem["farm"];
  pricePerVisitor: number | null;
  hasActualPrice: boolean;
  averageRating?: number;
  reviewCount?: number;
  breakdown: BudgetBreakdown;
}

export interface BudgetOptimizationResult {
  totalBudget: number;
  withinBudgetFarms: BudgetEvaluatedFarm[];
  cheapestAlternatives: BudgetEvaluatedFarm[];
  optimizationSuggestions: Array<{
    type: string;
    title: string;
    savings: number;
    newTotalCost: number;
    fitsBudget: boolean;
    patch: Partial<BudgetInputs>;
  }>;
  aiAdvice: string;
}

export interface FarmBudgetComparisonResult {
  comparisons: BudgetEvaluatedFarm[];
  cheapestFarmId: string;
  cheapestFarmName: string;
  savingsVsMostExpensive: number;
}

export interface BookingAvailabilityDate {
  availabilityId: string;
  date: string;
  pricePerVisitor: number;
  openSlots: Array<{
    slotLabel: string;
    startTime: string;
    endTime: string;
    remainingSpots: number;
  }>;
}

export interface BookingQuote {
  farm: {
    _id: string;
    farmName: string;
    location?: { village?: string; district?: string; state?: string };
  };
  availabilityId: string;
  checkInDate: string;
  checkOutDate: string;
  timeSlot: string;
  remainingSpots: number;
  adults: number;
  children: number;
  totalGuests: number;
  rooms: number;
  selectedActivities: string[];
  pricing: {
    pricePerVisitor: number;
    accommodationCharges: number;
    activityCharges: number;
    additionalGuestCharges: number;
    taxesAndFees: number;
    totalAmount: number;
    accommodationNote?: string;
  };
}

export interface AiBookingContext {
  farmId: string;
  farmName: string;
  availableDates: BookingAvailabilityDate[];
  adults: number;
  children: number;
  rooms: number;
  checkInDate: string;
  timeSlot: string;
  quote: BookingQuote | null;
}

export interface SavedBudgetPlan {
  _id: string;
  title: string;
  farmId?:
    | string
    | null
    | {
        _id: string;
        farmName: string;
        location?: { village?: string; district?: string; state?: string };
      };
  inputs: BudgetInputs;
  breakdown: BudgetBreakdown;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  farmId?:
    | string
    | null
    | {
        _id: string;
        farmName: string;
        farmImages?: string[];
        location?: { village?: string; district?: string; state?: string };
      };
  farmName?: string;
  activities: string[];
  visitingOrder: string[];
  estimatedDuration: string;
  mealRecommendations: string;
  accommodationSuggestion: string;
  transportationCost: number;
  estimatedDayExpense: number;
}

export interface TripPreferences {
  destination: string;
  startingLocation: string;
  startDate: string;
  days: number;
  adults: number;
  children: number;
  rooms?: number;
  totalBudget: number;
  preferredAccommodation: string;
  transportationPreference?: string;
  interests: string[];
  travelPreferences: string;
}

export type AiChatLanguage = "auto" | "en" | "hi" | "hinglish";

export interface AiChatMessageItem {
  _id?: string;
  role: "user" | "assistant";
  text: string;
  suggestedQuestions?: string[];
  source?: "ai" | "rule-based";
  createdAt?: string;
  failed?: boolean;
}

export interface AiConversationSummary {
  _id: string;
  title: string;
  destination: string;
  messageCount: number;
  updatedAt: string;
  createdAt: string;
}

export interface AiConversationDetail {
  _id: string;
  title: string;
  context: {
    destination?: string;
    focusedFarmId?: string | null;
  };
  messages: AiChatMessageItem[];
}

export interface GeneratedItinerary {
  _id?: string;
  title: string;
  preferences: TripPreferences;
  days: ItineraryDay[];
  budgetBreakdown: BudgetBreakdown;
  aiSummary: string;
  generationSource: "ai" | "rule-based";
  recommendedFarms?: RecommendedFarmItem[];
  createdAt?: string;
  updatedAt?: string;
}

async function aiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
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

export const aiPlannerApi = {
  getRecommendations: (params?: {
    destination?: string;
    budget?: number;
    activities?: string;
    date?: string;
    travelers?: number;
    lat?: number;
    lng?: number;
    radius?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.destination) qs.set("destination", params.destination);
    if (params?.budget) qs.set("budget", String(params.budget));
    if (params?.activities) qs.set("activities", params.activities);
    if (params?.date) qs.set("date", params.date);
    if (params?.travelers) qs.set("travelers", String(params.travelers));
    if (params?.lat !== undefined) qs.set("lat", String(params.lat));
    if (params?.lng !== undefined) qs.set("lng", String(params.lng));
    if (params?.radius !== undefined) qs.set("radius", String(params.radius));
    const q = qs.toString();
    return aiFetch<{
      success: boolean;
      recommendations: RecommendedFarmItem[];
    }>(`/api/ai/recommendations${q ? `?${q}` : ""}`);
  },

  getNearbyFarms: (params: {
    lat?: number;
    lng?: number;
    radius?: number;
    destination?: string;
    activities?: string;
    budget?: number;
    travelers?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.lat !== undefined) qs.set("lat", String(params.lat));
    if (params.lng !== undefined) qs.set("lng", String(params.lng));
    if (params.radius !== undefined) qs.set("radius", String(params.radius));
    if (params.destination) qs.set("destination", params.destination);
    if (params.activities) qs.set("activities", params.activities);
    if (params.budget) qs.set("budget", String(params.budget));
    if (params.travelers) qs.set("travelers", String(params.travelers));
    return aiFetch<{ success: boolean; farms: RecommendedFarmItem[] }>(
      `/api/ai/nearby-farms?${qs.toString()}`
    );
  },

  estimateBudget: (payload: {
    days: number;
    adults: number;
    children: number;
    rooms?: number;
    totalBudget?: number;
    preferredAccommodation: string;
    transportationPreference?: string;
    preferredActivities?: string[];
    farmId?: string;
    farmPricePerVisitor?: number;
  }) =>
    aiFetch<{ success: boolean; budgetBreakdown: BudgetBreakdown }>(
      "/api/ai/budget",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  optimizeBudget: (payload: BudgetInputs) =>
    aiFetch<{ success: boolean; optimization: BudgetOptimizationResult }>(
      "/api/ai/budget/optimize",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  compareFarmBudgets: (
    payload: BudgetInputs & { farmIds: string[] }
  ) =>
    aiFetch<{ success: boolean; comparison: FarmBudgetComparisonResult }>(
      "/api/ai/budget/compare",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  saveBudgetPlan: (
    payload: BudgetInputs & { title?: string; farmId?: string | null; notes?: string }
  ) =>
    aiFetch<{
      success: boolean;
      message: string;
      budgetPlan: SavedBudgetPlan;
    }>("/api/ai/budget/plans", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyBudgetPlans: () =>
    aiFetch<{ success: boolean; budgetPlans: SavedBudgetPlan[] }>(
      "/api/ai/budget/plans"
    ),

  getBudgetPlanById: (id: string) =>
    aiFetch<{ success: boolean; budgetPlan: SavedBudgetPlan }>(
      `/api/ai/budget/plans/${id}`
    ),

  updateBudgetPlan: (
    id: string,
    payload: Partial<BudgetInputs> & { title?: string; farmId?: string | null; notes?: string }
  ) =>
    aiFetch<{
      success: boolean;
      message: string;
      budgetPlan: SavedBudgetPlan;
    }>(`/api/ai/budget/plans/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteBudgetPlan: (id: string) =>
    aiFetch<{ success: boolean; message: string }>(
      `/api/ai/budget/plans/${id}`,
      { method: "DELETE" }
    ),

  getBookingAvailability: (farmId: string, guests = 1) =>
    aiFetch<{
      success: boolean;
      farm: { _id: string; farmName: string };
      availableDates: BookingAvailabilityDate[];
    }>(`/api/ai/booking/availability/${farmId}?guests=${guests}`),

  getBookingQuote: (payload: {
    farmId: string;
    checkInDate: string;
    checkOutDate?: string;
    timeSlot?: string;
    adults: number;
    children: number;
    rooms?: number;
    selectedActivities?: string[];
  }) =>
    aiFetch<{ success: boolean; quote: BookingQuote }>(
      "/api/ai/booking/quote",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  confirmBooking: (payload: {
    confirm: true;
    farmId: string;
    checkInDate: string;
    checkOutDate?: string;
    timeSlot: string;
    adults: number;
    children: number;
    rooms?: number;
    selectedActivities?: string[];
    specialRequests?: string;
    idempotencyKey?: string;
  }) =>
    aiFetch<{
      success: boolean;
      message: string;
      booking: {
        _id: string;
        bookingCode: string;
        bookingDate: string;
        timeSlot: string;
        visitors: number;
        totalAmount: number;
        status: string;
        farm?: { _id: string; farmName: string };
      };
      duplicatePrevented?: boolean;
    }>("/api/ai/booking/confirm", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  cancelBooking: (payload: {
    bookingId?: string;
    bookingCode?: string;
    cancellationReason?: string;
  }) =>
    aiFetch<{
      success: boolean;
      message: string;
      booking: { _id: string; bookingCode: string; status: string };
    }>("/api/ai/booking/cancel", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateItinerary: (payload: TripPreferences) =>
    aiFetch<{ success: boolean; itinerary: GeneratedItinerary }>(
      "/api/ai/trip-planner/generate",
      { method: "POST", body: JSON.stringify(payload) }
    ),

  chat: (
    message: string,
    conversationId?: string | null,
    location?: { lat?: number | null; lng?: number | null; radius?: number },
    preferredLanguage?: AiChatLanguage
  ) =>
    aiFetch<{
      success: boolean;
      reply: string;
      suggestedQuestions: string[];
      source: "ai" | "rule-based";
      detectedLanguage?: "en" | "hi" | "hinglish";
      bookingContext?: AiBookingContext | null;
      conversationId: string | null;
    }>("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        ...(conversationId ? { conversationId } : {}),
        ...(preferredLanguage ? { preferredLanguage } : {}),
        ...(location?.lat !== undefined && location.lat !== null
          ? { lat: location.lat, lng: location.lng, radius: location.radius }
          : {}),
      }),
    }),

  listConversations: () =>
    aiFetch<{ success: boolean; conversations: AiConversationSummary[] }>(
      "/api/ai/conversations"
    ),

  createConversation: (title = "New RuralRoots Chat") =>
    aiFetch<{ success: boolean; conversation: AiConversationDetail }>(
      "/api/ai/conversations",
      { method: "POST", body: JSON.stringify({ title }) }
    ),

  getConversation: (id: string) =>
    aiFetch<{ success: boolean; conversation: AiConversationDetail }>(
      `/api/ai/conversations/${id}`
    ),

  clearConversation: (id: string) =>
    aiFetch<{ success: boolean; conversation: AiConversationDetail }>(
      `/api/ai/conversations/${id}/clear`,
      { method: "PATCH" }
    ),

  deleteConversation: (id: string) =>
    aiFetch<{ success: boolean; message: string }>(
      `/api/ai/conversations/${id}`,
      { method: "DELETE" }
    ),

  saveItinerary: (payload: GeneratedItinerary) =>
    aiFetch<{
      success: boolean;
      message: string;
      itinerary: GeneratedItinerary;
    }>("/api/ai/itineraries", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyItineraries: () =>
    aiFetch<{ success: boolean; itineraries: GeneratedItinerary[] }>(
      "/api/ai/itineraries"
    ),

  getItineraryById: (id: string) =>
    aiFetch<{ success: boolean; itinerary: GeneratedItinerary }>(
      `/api/ai/itineraries/${id}`
    ),

  updateItinerary: (
    id: string,
    payload: {
      title?: string;
      preferences?: Partial<TripPreferences>;
      regenerate?: boolean;
    }
  ) =>
    aiFetch<{
      success: boolean;
      message: string;
      itinerary: GeneratedItinerary;
    }>(`/api/ai/itineraries/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteItinerary: (id: string) =>
    aiFetch<{ success: boolean; message: string }>(
      `/api/ai/itineraries/${id}`,
      { method: "DELETE" }
    ),
};
