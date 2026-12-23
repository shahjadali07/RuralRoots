const { z } = require("zod");
const env = require("../config/env");
const ai = require("../config/gemini");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");
const { FarmReview } = require("../models/FarmReview");
const { Booking } = require("../models/Booking");
const { AiConversation } = require("../models/AiConversation");
const {
  getFarmAvailableDates,
  calculateBookingQuote,
  cancelUserBookingById,
} = require("./bookingService");
const ApiError = require("../utils/ApiError");

const geminiChatResponseSchema = z.object({
  reply: z.string().min(2).max(2000),
  suggestedQuestions: z.array(z.string().min(2).max(120)).min(1).max(4).optional(),
});

const ACCOMMODATION_RATES = {
  "Day Visit Only": 0,
  "Eco Tent": 1800,
  "Farm Cottage": 3200,
  "Heritage Homestead": 3800,
  Any: 2600,
};

const TRANSPORT_RATES_PER_DAY = {
  "Public Transit": 350,
  "Shared Cab": 900,
  "Private Cab": 1800,
  "Self Drive": 1200,
};

const geminiDaySchema = z.object({
  dayNumber: z.number().int().min(1),
  title: z.string().min(2).max(160),
  farmId: z.string().nullable().optional(),
  activities: z.array(z.string()).min(1).max(6),
  visitingOrder: z.array(z.string()).min(1).max(6),
  estimatedDuration: z.string().min(2).max(80),
  mealRecommendations: z.string().min(2).max(300),
  accommodationSuggestion: z.string().min(2).max(200),
});

const geminiItineraryResponseSchema = z.object({
  title: z.string().min(3).max(140),
  aiSummary: z.string().min(10).max(800),
  days: z.array(geminiDaySchema).min(1),
});

function calculateTripBudget({
  days = 2,
  adults = 2,
  children = 0,
  rooms,
  totalBudget = 0,
  preferredAccommodation = "Farm Cottage",
  transportationPreference = "Shared Cab",
  preferredActivities = [],
  farmPricePerVisitor = 600,
  hasActualFarmPrice,
} = {}) {
  const numDays = Math.min(30, Math.max(1, Number(days) || 1));
  const numAdults = Math.min(50, Math.max(1, Number(adults) || 1));
  const numChildren = Math.min(50, Math.max(0, Number(children) || 0));
  const numRooms = Math.min(
    25,
    Math.max(1, Number(rooms) || Math.ceil(numAdults / 2))
  );
  const numBudget = Math.max(0, Number(totalBudget) || 0);
  const effectiveGuests = numAdults + numChildren * 0.6;
  const totalGuests = numAdults + numChildren;

  const missingPriceWarnings = [];

  const priceIsProvided =
    farmPricePerVisitor !== null &&
    farmPricePerVisitor !== undefined &&
    Number.isFinite(Number(farmPricePerVisitor)) &&
    Number(farmPricePerVisitor) >= 0;
  const actualFarmPriceUsed =
    typeof hasActualFarmPrice === "boolean"
      ? hasActualFarmPrice && priceIsProvided
      : priceIsProvided;

  const unitVisitPrice = priceIsProvided ? Number(farmPricePerVisitor) : 600;
  if (!actualFarmPriceUsed) {
    missingPriceWarnings.push(
      "Farm visit price is not configured in MongoDB availability; using estimated ₹600/visitor."
    );
  }

  const accKey = ACCOMMODATION_RATES[preferredAccommodation] !== undefined
    ? preferredAccommodation
    : "Farm Cottage";
  const nightlyRate = ACCOMMODATION_RATES[accKey];
  const nights = accKey === "Day Visit Only" ? 0 : Math.max(1, numDays - 1);

  if (accKey !== "Day Visit Only") {
    missingPriceWarnings.push(
      `Overnight accommodation tariffs are not stored on farm profiles; using estimated ${accKey} rate (₹${nightlyRate}/room/night).`
    );
  }

  const transportKey =
    TRANSPORT_RATES_PER_DAY[transportationPreference] !== undefined
      ? transportationPreference
      : "Shared Cab";
  const dailyTransportRate = TRANSPORT_RATES_PER_DAY[transportKey];

  const actCount = Array.isArray(preferredActivities)
    ? preferredActivities.filter(Boolean).length
    : String(preferredActivities || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean).length;

  // 1. Farm activity charges (actual MongoDB Availability.pricePerVisitor when available)
  const experienceCharges = Math.round(
    unitVisitPrice * effectiveGuests * numDays
  );
  // 2. Accommodation expenses
  const accommodation = Math.round(nightlyRate * numRooms * nights);
  // 3. Food expenses
  const food = Math.round(650 * effectiveGuests * numDays);
  // 4. Transportation expenses
  const transportation = Math.round(dailyTransportRate * numDays);
  // 5. Additional expenses (local crafts, guide tips, extra activities)
  const additionalActivities = Math.round(
    (450 + Math.max(0, actCount - 1) * 200) * effectiveGuests
  );

  const lineItems = [
    {
      category: "activities",
      label: `Farm visit & core activities (₹${unitVisitPrice}/visitor × ${numDays}d)`,
      amount: experienceCharges,
      source: actualFarmPriceUsed ? "actual" : "estimated",
      note: actualFarmPriceUsed
        ? "Actual price from farm availability calendar"
        : "Estimated fallback rate (availability price missing)",
    },
    {
      category: "accommodation",
      label:
        accKey === "Day Visit Only"
          ? "Day visit only (no overnight stay)"
          : `${accKey} (${numRooms} room${numRooms > 1 ? "s" : ""} × ${nights} night${nights > 1 ? "s" : ""})`,
      amount: accommodation,
      source: accKey === "Day Visit Only" ? "actual" : "estimated",
      note:
        accKey === "Day Visit Only"
          ? "No overnight accommodation selected"
          : `Estimated ₹${nightlyRate}/room/night`,
    },
    {
      category: "food",
      label: `Rural meals & farm-to-table dining (${numDays}d)`,
      amount: food,
      source: "estimated",
      note: "Estimated ₹650/guest/day",
    },
    {
      category: "transportation",
      label: `${transportKey} local travel (${numDays}d)`,
      amount: transportation,
      source: "estimated",
      note: `Estimated ₹${dailyTransportRate}/day`,
    },
    {
      category: "additional",
      label: "Additional farm workshops & miscellaneous",
      amount: additionalActivities,
      source: "estimated",
      note:
        actCount > 1
          ? `Includes ${actCount} selected activity preferences`
          : "Local crafts & contingency buffer",
    },
  ];

  const totalEstimatedCost =
    experienceCharges +
    accommodation +
    food +
    transportation +
    additionalActivities;

  const actualPricesTotal = lineItems
    .filter((i) => i.source === "actual")
    .reduce((sum, i) => sum + i.amount, 0);
  const estimatedExpensesTotal = lineItems
    .filter((i) => i.source === "estimated")
    .reduce((sum, i) => sum + i.amount, 0);

  const remainingBalance = numBudget > 0 ? numBudget - totalEstimatedCost : 0;
  const isWithinBudget = numBudget > 0 ? totalEstimatedCost <= numBudget : true;
  const costPerPerson = Math.round(totalEstimatedCost / totalGuests);
  const dailyExpenseEstimate = Math.round(totalEstimatedCost / numDays);

  return {
    experienceCharges,
    accommodation,
    food,
    transportation,
    additionalActivities,
    totalEstimatedCost,
    totalBudget: numBudget,
    remainingBalance,
    isWithinBudget,
    costPerPerson,
    dailyExpenseEstimate,
    actualPricesTotal,
    estimatedExpensesTotal,
    lineItems,
    missingPriceWarnings,
  };
}

const REGION_CENTERS = [
  { match: "varanasi", coords: [82.9739, 25.3176] },
  { match: "banaras", coords: [82.9739, 25.3176] },
  { match: "bhadohi", coords: [82.5705, 25.3921] },
  { match: "kodagu", coords: [75.7382, 12.4244] },
  { match: "coorg", coords: [75.7382, 12.4244] },
  { match: "wayanad", coords: [76.132, 11.6854] },
  { match: "kullu", coords: [77.1095, 31.9579] },
  { match: "himachal", coords: [77.1734, 31.1048] },
  { match: "ratnagiri", coords: [73.312, 16.9902] },
  { match: "konkan", coords: [73.312, 16.9902] },
  { match: "nilgiri", coords: [76.7959, 11.353] },
  { match: "coonoor", coords: [76.7959, 11.353] },
  { match: "udaipur", coords: [73.7125, 24.5854] },
  { match: "bundi", coords: [75.637, 25.4305] },
  { match: "rajasthan", coords: [73.7125, 24.5854] },
  { match: "birbhum", coords: [87.6855, 23.6777] },
  { match: "alappuzha", coords: [76.3388, 9.4981] },
];

function resolveDestinationCoordinates(destination = "") {
  const lower = String(destination || "").trim().toLowerCase();
  if (!lower) return null;
  const hit = REGION_CENTERS.find((r) => lower.includes(r.match));
  return hit ? { lng: hit.coords[0], lat: hit.coords[1] } : null;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

async function findNearbyFarms({
  lat,
  lng,
  radiusKm = 50,
  destination = "",
  activities = "",
  budget = 0,
  date = "",
  travelers = 1,
}) {
  let centerLat = lat !== undefined && lat !== "" ? Number(lat) : null;
  let centerLng = lng !== undefined && lng !== "" ? Number(lng) : null;

  if (
    (centerLat === null || centerLng === null) &&
    String(destination || "").trim()
  ) {
    const resolved = resolveDestinationCoordinates(destination);
    if (resolved) {
      centerLat = resolved.lat;
      centerLng = resolved.lng;
    }
  }

  const radius = Math.min(500, Math.max(1, Number(radiusKm) || 50));

  let farms = [];
  const distanceByFarm = new Map();

  if (
    centerLat !== null &&
    centerLng !== null &&
    Number.isFinite(centerLat) &&
    Number.isFinite(centerLng)
  ) {
    if (centerLat < -90 || centerLat > 90 || centerLng < -180 || centerLng > 180) {
      throw new ApiError(400, "Invalid latitude or longitude coordinates.");
    }

    const geoResults = await Farm.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [centerLng, centerLat] },
          distanceField: "distanceMeters",
          maxDistance: radius * 1000,
          spherical: true,
          query: { verificationStatus: "Approved" },
        },
      },
      { $limit: 40 },
    ]);

    farms = geoResults;
    for (const f of geoResults) {
      distanceByFarm.set(
        f._id.toString(),
        Number(((f.distanceMeters || 0) / 1000).toFixed(1))
      );
    }
  } else {
    farms = await Farm.find({ verificationStatus: "Approved" })
      .populate("farmerId", "fullName village district state")
      .lean();
  }

  if (farms.length === 0) return [];

  const farmIds = farms.map((f) => f._id);
  const [reviewsAgg, availRecords] = await Promise.all([
    FarmReview.aggregate([
      { $match: { farmId: { $in: farmIds } } },
      {
        $group: {
          _id: "$farmId",
          avgRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
    Availability.find({
      farm: { $in: farmIds },
      isAvailable: true,
      ...(date ? { date: String(date) } : {}),
    }).lean(),
  ]);

  const reviewMap = new Map(
    reviewsAgg.map((r) => [
      r._id.toString(),
      { avgRating: Number(r.avgRating.toFixed(2)), reviewCount: r.reviewCount },
    ])
  );

  const availByFarm = new Map();
  for (const a of availRecords) {
    const k = a.farm.toString();
    if (!availByFarm.has(k)) availByFarm.set(k, []);
    availByFarm.get(k).push(a);
  }

  const actList = Array.isArray(activities)
    ? activities.map((a) => String(a).trim().toLowerCase()).filter(Boolean)
    : String(activities || "")
        .split(",")
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean);
  const guestCount = Math.max(1, Number(travelers) || 1);
  const maxBudget = Number(budget) || 0;

  const results = farms
    .map((farm) => {
      const coords = farm.location?.coordinates?.coordinates;
      const farmLat = Array.isArray(coords) && coords.length === 2 ? coords[1] : null;
      const farmLng = Array.isArray(coords) && coords.length === 2 ? coords[0] : null;

      let distanceKm = distanceByFarm.get(farm._id.toString()) ?? null;
      if (
        distanceKm === null &&
        centerLat !== null &&
        centerLng !== null &&
        farmLat !== null &&
        farmLng !== null
      ) {
        distanceKm = haversineKm(centerLat, centerLng, farmLat, farmLng);
      }

      const rev = reviewMap.get(farm._id.toString()) || {
        avgRating: 0,
        reviewCount: 0,
      };
      const farmAvails = availByFarm.get(farm._id.toString()) || [];
      let openSpots = 0;
      let lowestPrice = 600;
      let hasOpenCapacity = false;

      if (farmAvails.length > 0) {
        lowestPrice = Math.min(...farmAvails.map((a) => a.pricePerVisitor || 600));
        for (const a of farmAvails) {
          for (const slot of a.timeSlots || []) {
            if (slot.isSlotAvailable) {
              const rem = (slot.maxCapacity || 0) - (slot.bookedVisitors || 0);
              if (rem > openSpots) openSpots = rem;
              if (rem >= guestCount) hasOpenCapacity = true;
            }
          }
        }
      }

      let score = 40;
      if (distanceKm !== null) {
        score += Math.max(0, Math.round(35 - (distanceKm / radius) * 35));
      }
      if (hasOpenCapacity) score += 15;
      if (rev.reviewCount > 0) score += Math.round((rev.avgRating / 5) * 10);

      const farmTags = [
        ...(farm.cultivatedCrops || []),
        farm.farmingType || "",
        farm.description || "",
      ]
        .join(" ")
        .toLowerCase();

      if (actList.length > 0 && !actList.some((a) => farmTags.includes(a))) {
        return null;
      }
      if (maxBudget > 0 && lowestPrice * guestCount > maxBudget) {
        return null;
      }

      return {
        farm,
        distanceKm,
        coordinates:
          farmLat !== null && farmLng !== null
            ? { lat: farmLat, lng: farmLng }
            : null,
        matchScore: Math.min(100, score),
        matchReasons: [
          ...(distanceKm !== null ? [`${distanceKm} km away`] : []),
          ...(hasOpenCapacity ? [`Available for ${guestCount} guest(s)`] : []),
          ...(rev.reviewCount > 0 ? [`Rated ${rev.avgRating}★`] : []),
        ],
        averageRating: rev.avgRating,
        reviewCount: rev.reviewCount,
        pricePerVisitor: lowestPrice,
        availableSpots: openSpots,
        hasOpenCapacity,
      };
    })
    .filter(Boolean);

  results.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null) {
      return a.distanceKm - b.distanceKm;
    }
    return b.matchScore - a.matchScore;
  });

  return results;
}

async function scoreAndRecommendFarms({
  destination = "",
  budget = 0,
  activities = [],
  date = "",
  travelers = 1,
  lat,
  lng,
  radius = 50,
}) {
  if (lat !== undefined && lng !== undefined && lat !== "" && lng !== "") {
    return findNearbyFarms({
      lat,
      lng,
      radiusKm: radius,
      destination,
      activities,
      budget,
      date,
      travelers,
    });
  }
  const farms = await Farm.find({ verificationStatus: "Approved" })
    .populate("farmerId", "fullName village district state")
    .lean();

  if (farms.length === 0) return [];

  const farmIds = farms.map((f) => f._id);

  const [reviewsAgg, availRecords] = await Promise.all([
    FarmReview.aggregate([
      { $match: { farmId: { $in: farmIds } } },
      {
        $group: {
          _id: "$farmId",
          avgRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
    Availability.find({
      farm: { $in: farmIds },
      isAvailable: true,
      ...(date ? { date: String(date) } : {}),
    }).lean(),
  ]);

  const reviewMap = new Map(
    reviewsAgg.map((r) => [
      r._id.toString(),
      { avgRating: Number(r.avgRating.toFixed(2)), reviewCount: r.reviewCount },
    ])
  );

  const availByFarm = new Map();
  for (const a of availRecords) {
    const k = a.farm.toString();
    if (!availByFarm.has(k)) availByFarm.set(k, []);
    availByFarm.get(k).push(a);
  }

  const destLower = String(destination || "").trim().toLowerCase();
  const actList = Array.isArray(activities)
    ? activities.map((a) => String(a).trim().toLowerCase()).filter(Boolean)
    : String(activities || "")
        .split(",")
        .map((a) => a.trim().toLowerCase())
        .filter(Boolean);
  const guestCount = Math.max(1, Number(travelers) || 1);
  const maxBudget = Number(budget) || 0;

  const scored = farms.map((farm) => {
    let score = 20;
    const matchReasons = [];

    const locText =
      `${farm.farmName} ${farm.location?.village || ""} ${farm.location?.district || ""} ${farm.location?.state || ""}`.toLowerCase();

    if (destLower && locText.includes(destLower)) {
      score += 35;
      matchReasons.push(`Matches destination "${destination}"`);
    }

    const farmTags = [
      ...(farm.cultivatedCrops || []),
      farm.farmingType || "",
      farm.description || "",
      farm.farmingPractices?.organicPractices || "",
    ]
      .join(" ")
      .toLowerCase();

    let activityHits = 0;
    for (const act of actList) {
      if (farmTags.includes(act)) {
        activityHits += 1;
      }
    }
    if (activityHits > 0) {
      score += Math.min(25, activityHits * 12);
      matchReasons.push("Matches your preferred activities & crops");
    }

    const rev = reviewMap.get(farm._id.toString()) || {
      avgRating: 0,
      reviewCount: 0,
    };
    if (rev.reviewCount > 0) {
      score += Math.round((rev.avgRating / 5) * 15);
      matchReasons.push(`Rated ${rev.avgRating}★ (${rev.reviewCount} reviews)`);
    }

    const farmAvails = availByFarm.get(farm._id.toString()) || [];
    let openSpots = 0;
    let lowestPrice = 600;
    let hasOpenCapacity = false;

    if (farmAvails.length > 0) {
      lowestPrice = Math.min(...farmAvails.map((a) => a.pricePerVisitor || 600));
      for (const a of farmAvails) {
        for (const slot of a.timeSlots || []) {
          if (slot.isSlotAvailable) {
            const rem = (slot.maxCapacity || 0) - (slot.bookedVisitors || 0);
            if (rem > openSpots) openSpots = rem;
            if (rem >= guestCount) hasOpenCapacity = true;
          }
        }
      }
    }

    if (hasOpenCapacity) {
      score += 20;
      matchReasons.push(`Available for ${guestCount} guest(s)`);
    }

    if (maxBudget > 0 && lowestPrice * guestCount <= maxBudget) {
      score += 10;
      matchReasons.push("Fits within your budget");
    }

    const coords = farm.location?.coordinates?.coordinates;
    return {
      farm,
      distanceKm: null,
      coordinates:
        Array.isArray(coords) && coords.length === 2
          ? { lat: coords[1], lng: coords[0] }
          : null,
      matchScore: Math.min(100, score),
      matchReasons,
      averageRating: rev.avgRating,
      reviewCount: rev.reviewCount,
      pricePerVisitor: lowestPrice,
      availableSpots: openSpots,
      hasOpenCapacity,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored;
}

async function generateWithGeminiSDK(prompt, expectJson = false) {
  if (!process.env.GEMINI_API_KEY || env.nodeEnv === "test") {
    return null;
  }

  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      contents: prompt,
      ...(expectJson
        ? {
            config: {
              responseMimeType: "application/json",
            },
          }
        : {}),
    });
    const text = response?.text?.trim();
    return text || null;
  } catch (err) {
    console.error("Gemini AI error (falling back safely):", err.message);
    return null;
  }
}

function buildGroundedFallbackDays({
  numDays,
  recommended,
  preferences,
  perDayTransport,
  perDayExpense,
}) {
  const days = [];
  for (let d = 1; d <= numDays; d += 1) {
    const pick =
      recommended.length > 0
        ? recommended[(d - 1) % recommended.length]
        : null;
    const farmName =
      pick?.farm?.farmName || `${preferences.destination} Village Homestead`;
    const crops =
      pick?.farm?.cultivatedCrops?.join(", ") || "Seasonal Organic Produce";
    const interests =
      preferences.interests && preferences.interests.length > 0
        ? preferences.interests
        : ["Organic Farm Walk", "Village Hearth Lunch", "Nature Trail"];

    days.push({
      dayNumber: d,
      title:
        d === 1
          ? `Arrival in ${preferences.destination} & ${farmName}`
          : d === numDays
            ? `Morning Harvest & Departure from ${preferences.destination}`
            : `Deep Countryside Immersion at ${farmName}`,
      farmId: pick?.farm?._id || null,
      farmName,
      activities: [
        `Guided walk through ${crops} beds`,
        ...interests.slice(0, 2),
      ],
      visitingOrder: [
        `08:30 AM — Morning welcome & farm breakfast at ${farmName}`,
        `10:30 AM — Hands-on ${interests[0] || "farming session"}`,
        `01:00 PM — Farm-to-table rural lunch`,
        `04:00 PM — Sunset village trail & craft interaction`,
      ],
      estimatedDuration: "Full Day (6–8 hours)",
      mealRecommendations:
        "Fresh farm-to-table breakfast, woodfire seasonal thali lunch, and herbal evening infusion.",
      accommodationSuggestion: `${preferences.preferredAccommodation || "Farm Cottage"} at ${farmName}`,
      transportationCost: perDayTransport,
      estimatedDayExpense: perDayExpense,
    });
  }
  return days;
}

async function generateTripItinerary(preferences) {
  const numDays = Math.min(14, Math.max(1, Number(preferences.days) || 2));
  const adults = Math.max(1, Number(preferences.adults) || 2);
  const children = Math.max(0, Number(preferences.children) || 0);
  const totalTravelers = adults + children;

  const recommended = await scoreAndRecommendFarms({
    destination: preferences.destination,
    budget: preferences.totalBudget,
    activities: preferences.interests || [],
    date: preferences.startDate || "",
    travelers: totalTravelers,
  });

  const avgPrice =
    recommended.length > 0 ? recommended[0].pricePerVisitor : null;
  const budgetBreakdown = calculateTripBudget({
    days: numDays,
    adults,
    children,
    rooms: preferences.rooms,
    totalBudget: preferences.totalBudget,
    preferredAccommodation: preferences.preferredAccommodation,
    transportationPreference: preferences.transportationPreference,
    preferredActivities: preferences.interests,
    farmPricePerVisitor: avgPrice,
    hasActualFarmPrice: recommended.length > 0,
  });

  const perDayTransport = Math.round(budgetBreakdown.transportation / numDays);
  const perDayExpense = Math.round(
    budgetBreakdown.totalEstimatedCost / numDays
  );

  // Grounded context from MongoDB only
  const farmContext = recommended.slice(0, 6).map((r) => ({
    farmId: r.farm._id.toString(),
    farmName: r.farm.farmName,
    location: `${r.farm.location?.village || ""}, ${r.farm.location?.district || ""}, ${r.farm.location?.state || ""}`,
    farmingType: r.farm.farmingType,
    cultivatedCrops: r.farm.cultivatedCrops || [],
    pricePerVisitorInr: r.pricePerVisitor,
    availableSpots: r.availableSpots,
    averageRating: r.averageRating,
  }));

  const realFarmById = new Map(farmContext.map((f) => [f.farmId, f]));

  let days = buildGroundedFallbackDays({
    numDays,
    recommended,
    preferences,
    perDayTransport,
    perDayExpense,
  });
  let title = `${numDays}-Day ${preferences.destination} RuralRoots Escape`;
  let aiSummary = `Personalized ${numDays}-day rural itinerary for ${preferences.destination} crafted for ${adults} adult(s)${children > 0 ? ` and ${children} child(ren)` : ""}. Total estimated cost: ₹${budgetBreakdown.totalEstimatedCost}.`;
  let generationSource = "rule-based";

  if (farmContext.length > 0) {
    const prompt = `You are the RuralRoots Travel Planner AI.
Create a ${numDays}-day rural agri-tourism itinerary in JSON format ONLY matching:
{
  "title": "string",
  "aiSummary": "string (2-3 sentences)",
  "days": [
    {
      "dayNumber": number,
      "title": "string",
      "farmId": "string (MUST be one of the provided farmId values, or null)",
      "activities": ["string"],
      "visitingOrder": ["string"],
      "estimatedDuration": "string",
      "mealRecommendations": "string",
      "accommodationSuggestion": "string"
    }
  ]
}

STRICT RULES:
- Use ONLY the real MongoDB farms provided below. NEVER invent farm names, prices, or availability.
- Destination: ${preferences.destination}
- Starting Location: ${preferences.startingLocation || "India"}
- Travelers: ${adults} adults, ${children} children
- Target Budget: ₹${preferences.totalBudget}
- Preferred Accommodation: ${preferences.preferredAccommodation}
- Interests: ${(preferences.interests || []).join(", ") || "Organic Farming, Village Culture"}
- Travel Preferences: ${preferences.travelPreferences || "Balanced rural experience"}

REAL VERIFIED FARMS FROM MONGODB:
${JSON.stringify(farmContext, null, 2)}`;

    const rawJson = await generateWithGeminiSDK(prompt, true);
    if (rawJson) {
      try {
        const cleaned = rawJson
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/```$/i, "")
          .trim();
        const parsed = geminiItineraryResponseSchema.safeParse(
          JSON.parse(cleaned)
        );
        if (parsed.success) {
          title = parsed.data.title;
          aiSummary = parsed.data.aiSummary;
          generationSource = "ai";

          // Anti-hallucination validation: only allow real MongoDB farmIds & backend-calculated costs
          days = parsed.data.days.slice(0, numDays).map((d, idx) => {
            const validFarm =
              d.farmId && realFarmById.has(d.farmId)
                ? realFarmById.get(d.farmId)
                : farmContext[idx % farmContext.length] || null;
            return {
              dayNumber: d.dayNumber || idx + 1,
              title: d.title,
              farmId: validFarm ? validFarm.farmId : null,
              farmName: validFarm ? validFarm.farmName : `${preferences.destination} Farmstay`,
              activities: d.activities,
              visitingOrder: d.visitingOrder,
              estimatedDuration: d.estimatedDuration,
              mealRecommendations: d.mealRecommendations,
              accommodationSuggestion: d.accommodationSuggestion,
              transportationCost: perDayTransport,
              estimatedDayExpense: perDayExpense,
            };
          });
        }
      } catch (err) {
        console.error("Invalid Gemini JSON itinerary:", err.message);
      }
    }
  }

  return {
    title,
    preferences,
    days,
    budgetBreakdown,
    aiSummary,
    generationSource,
    recommendedFarms: recommended.slice(0, 4),
  };
}

async function optimizeTripBudget({
  totalBudget,
  destination = "",
  days = 2,
  adults = 2,
  children = 0,
  rooms,
  transportationPreference = "Shared Cab",
  preferredAccommodation = "Farm Cottage",
  preferredActivities = [],
}) {
  const numBudget = Math.max(100, Number(totalBudget) || 5000);
  const numDays = Math.min(30, Math.max(1, Number(days) || 2));
  const numAdults = Math.min(50, Math.max(1, Number(adults) || 2));
  const numChildren = Math.min(50, Math.max(0, Number(children) || 0));
  const numRooms = Math.min(
    25,
    Math.max(1, Number(rooms) || Math.ceil(numAdults / 2))
  );

  const recommended = await scoreAndRecommendFarms({
    destination,
    activities: preferredActivities,
    travelers: numAdults + numChildren,
  });

  const farmIds = recommended.map((r) => r.farm._id);
  const availRecords = farmIds.length
    ? await Availability.find({ farm: { $in: farmIds }, isAvailable: true })
        .select("farm pricePerVisitor")
        .lean()
    : [];
  const lowestActualPrice = new Map();
  for (const a of availRecords) {
    const k = a.farm.toString();
    if (!lowestActualPrice.has(k) || a.pricePerVisitor < lowestActualPrice.get(k)) {
      lowestActualPrice.set(k, a.pricePerVisitor);
    }
  }

  const evaluatedFarms = recommended.map((item) => {
    const idStr = item.farm._id.toString();
    const hasActual = lowestActualPrice.has(idStr);
    const actualPrice = hasActual ? lowestActualPrice.get(idStr) : null;
    const breakdown = calculateTripBudget({
      days: numDays,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation,
      transportationPreference,
      preferredActivities,
      farmPricePerVisitor: actualPrice,
      hasActualFarmPrice: hasActual,
    });
    return {
      farm: item.farm,
      pricePerVisitor: actualPrice,
      hasActualPrice: hasActual,
      averageRating: item.averageRating,
      reviewCount: item.reviewCount,
      breakdown,
    };
  });

  evaluatedFarms.sort(
    (a, b) => a.breakdown.totalEstimatedCost - b.breakdown.totalEstimatedCost
  );

  const withinBudgetFarms = evaluatedFarms.filter(
    (f) => f.breakdown.isWithinBudget
  );
  const cheapestAlternatives = evaluatedFarms.slice(0, 4);

  const baselineBreakdown =
    evaluatedFarms[0]?.breakdown ||
    calculateTripBudget({
      days: numDays,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation,
      transportationPreference,
      preferredActivities,
      farmPricePerVisitor: null,
      hasActualFarmPrice: false,
    });

  const optimizationSuggestions = [];

  if (preferredAccommodation !== "Eco Tent" && preferredAccommodation !== "Day Visit Only") {
    const ecoOption = calculateTripBudget({
      days: numDays,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation: "Eco Tent",
      transportationPreference,
      preferredActivities,
      farmPricePerVisitor: evaluatedFarms[0]?.pricePerVisitor ?? null,
      hasActualFarmPrice: evaluatedFarms[0]?.hasActualPrice ?? false,
    });
    const savings =
      baselineBreakdown.totalEstimatedCost - ecoOption.totalEstimatedCost;
    if (savings > 0) {
      optimizationSuggestions.push({
        type: "accommodation",
        title: "Switch to Eco Tent accommodation",
        savings,
        newTotalCost: ecoOption.totalEstimatedCost,
        fitsBudget: ecoOption.isWithinBudget,
        patch: { preferredAccommodation: "Eco Tent" },
      });
    }
  }

  if (preferredAccommodation !== "Day Visit Only") {
    const dayVisitOption = calculateTripBudget({
      days: 1,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation: "Day Visit Only",
      transportationPreference,
      preferredActivities,
      farmPricePerVisitor: evaluatedFarms[0]?.pricePerVisitor ?? null,
      hasActualFarmPrice: evaluatedFarms[0]?.hasActualPrice ?? false,
    });
    const savings =
      baselineBreakdown.totalEstimatedCost - dayVisitOption.totalEstimatedCost;
    if (savings > 0) {
      optimizationSuggestions.push({
        type: "day-visit",
        title: "Convert to a 1-day farm visit (no overnight stay)",
        savings,
        newTotalCost: dayVisitOption.totalEstimatedCost,
        fitsBudget: dayVisitOption.isWithinBudget,
        patch: { days: 1, preferredAccommodation: "Day Visit Only" },
      });
    }
  }

  if (numDays > 1) {
    const shorterOption = calculateTripBudget({
      days: numDays - 1,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation,
      transportationPreference,
      preferredActivities,
      farmPricePerVisitor: evaluatedFarms[0]?.pricePerVisitor ?? null,
      hasActualFarmPrice: evaluatedFarms[0]?.hasActualPrice ?? false,
    });
    const savings =
      baselineBreakdown.totalEstimatedCost - shorterOption.totalEstimatedCost;
    if (savings > 0) {
      optimizationSuggestions.push({
        type: "duration",
        title: `Adjust duration from ${numDays} days to ${numDays - 1} day${numDays - 1 > 1 ? "s" : ""}`,
        savings,
        newTotalCost: shorterOption.totalEstimatedCost,
        fitsBudget: shorterOption.isWithinBudget,
        patch: { days: numDays - 1 },
      });
    }
  }

  if (transportationPreference !== "Public Transit") {
    const transitOption = calculateTripBudget({
      days: numDays,
      adults: numAdults,
      children: numChildren,
      rooms: numRooms,
      totalBudget: numBudget,
      preferredAccommodation,
      transportationPreference: "Public Transit",
      preferredActivities,
      farmPricePerVisitor: evaluatedFarms[0]?.pricePerVisitor ?? null,
      hasActualFarmPrice: evaluatedFarms[0]?.hasActualPrice ?? false,
    });
    const savings =
      baselineBreakdown.totalEstimatedCost - transitOption.totalEstimatedCost;
    if (savings > 0) {
      optimizationSuggestions.push({
        type: "transportation",
        title: "Use Public Transit instead of cab/self-drive",
        savings,
        newTotalCost: transitOption.totalEstimatedCost,
        fitsBudget: transitOption.isWithinBudget,
        patch: { transportationPreference: "Public Transit" },
      });
    }
  }

  let aiAdvice =
    withinBudgetFarms.length > 0
      ? `Found ${withinBudgetFarms.length} verified farm(s) fitting your ₹${numBudget.toLocaleString("en-IN")} budget. ${withinBudgetFarms[0].farm.farmName} is the most economical at ₹${withinBudgetFarms[0].breakdown.totalEstimatedCost.toLocaleString("en-IN")}.`
      : `Current trip estimate (₹${baselineBreakdown.totalEstimatedCost.toLocaleString("en-IN")}) exceeds your ₹${numBudget.toLocaleString("en-IN")} budget. Apply one of the cost-saving adjustments below to bring expenses within budget.`;

  const prompt = `You are RuralRoots Smart Budget Advisor. Summarize these deterministic budget results in 2 concise sentences without changing or inventing any numbers:
Budget: ₹${numBudget}
Farms within budget: ${withinBudgetFarms.length}
Lowest farm trip cost: ₹${baselineBreakdown.totalEstimatedCost} (${evaluatedFarms[0]?.farm?.farmName || "No matching farm"})
Top savings option: ${optimizationSuggestions[0]?.title || "None"} (saves ₹${optimizationSuggestions[0]?.savings || 0})`;

  const rawAdvice = await generateWithGeminiSDK(prompt, false);
  if (rawAdvice && rawAdvice.trim().length >= 10) {
    aiAdvice = rawAdvice.trim().slice(0, 500);
  }

  return {
    totalBudget: numBudget,
    withinBudgetFarms,
    cheapestAlternatives,
    optimizationSuggestions,
    aiAdvice,
  };
}

async function compareFarmBudgets({
  farmIds = [],
  days = 2,
  adults = 2,
  children = 0,
  rooms,
  totalBudget = 0,
  transportationPreference = "Shared Cab",
  preferredAccommodation = "Farm Cottage",
  preferredActivities = [],
}) {
  if (!Array.isArray(farmIds) || farmIds.length < 2 || farmIds.length > 4) {
    throw new ApiError(400, "Provide between 2 and 4 farm IDs to compare.");
  }

  const farms = await Farm.find({
    _id: { $in: farmIds },
    verificationStatus: "Approved",
  })
    .select("farmName location farmingType cultivatedCrops farmImages")
    .lean();

  if (farms.length < 2) {
    throw new ApiError(
      404,
      "At least 2 approved farms are required for cost comparison."
    );
  }

  const availRecords = await Availability.find({
    farm: { $in: farms.map((f) => f._id) },
    isAvailable: true,
  })
    .select("farm pricePerVisitor")
    .lean();

  const priceMap = new Map();
  for (const a of availRecords) {
    const k = a.farm.toString();
    if (!priceMap.has(k) || a.pricePerVisitor < priceMap.get(k)) {
      priceMap.set(k, a.pricePerVisitor);
    }
  }

  const comparisons = farms
    .map((farm) => {
      const hasActual = priceMap.has(farm._id.toString());
      const actualPrice = hasActual ? priceMap.get(farm._id.toString()) : null;
      const breakdown = calculateTripBudget({
        days,
        adults,
        children,
        rooms,
        totalBudget,
        preferredAccommodation,
        transportationPreference,
        preferredActivities,
        farmPricePerVisitor: actualPrice,
        hasActualFarmPrice: hasActual,
      });
      return {
        farm,
        pricePerVisitor: actualPrice,
        hasActualPrice: hasActual,
        breakdown,
      };
    })
    .sort(
      (a, b) => a.breakdown.totalEstimatedCost - b.breakdown.totalEstimatedCost
    );

  const cheapest = comparisons[0];
  const mostExpensive = comparisons[comparisons.length - 1];

  return {
    comparisons,
    cheapestFarmId: cheapest.farm._id,
    cheapestFarmName: cheapest.farm.farmName,
    savingsVsMostExpensive:
      mostExpensive.breakdown.totalEstimatedCost -
      cheapest.breakdown.totalEstimatedCost,
  };
}

const HINGLISH_KEYWORDS = new Set([
  "kya",
  "hai",
  "hain",
  "mujhe",
  "chahiye",
  "kahan",
  "kitna",
  "kitne",
  "sasta",
  "saste",
  "gaav",
  "gaon",
  "khet",
  "batao",
  "bataiye",
  "dikhao",
  "dikhaiye",
  "karna",
  "karein",
  "kaise",
  "kaun",
  "kaunsa",
  "kaunsi",
  "sabse",
  "paas",
  "nazdeek",
  "mera",
  "meri",
  "mere",
  "aaj",
  "kal",
  "yatra",
  "bhi",
  "nahi",
  "haan",
  "accha",
  "achha",
  "bahut",
  "bohot",
  "kam",
  "mein",
  "me",
  "usme",
  "wahan",
  "yahan",
  "ke",
  "andar",
  "bata",
]);

function detectMessageLanguage(message = "") {
  const text = String(message || "").trim();
  if (/[\u0900-\u097F]/.test(text)) {
    return "hi";
  }
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  let hits = 0;
  for (const t of tokens) {
    if (HINGLISH_KEYWORDS.has(t)) hits += 1;
  }
  if (hits >= 2 || (hits === 1 && tokens.length <= 5)) {
    return "hinglish";
  }
  return "en";
}

function resolveChatLanguage(message, preferredLanguage, prevLanguage) {
  if (
    preferredLanguage &&
    ["en", "hi", "hinglish"].includes(preferredLanguage)
  ) {
    return preferredLanguage;
  }
  const detected = detectMessageLanguage(message);
  if (
    detected === "en" &&
    prevLanguage &&
    ["hi", "hinglish"].includes(prevLanguage) &&
    String(message || "").trim().split(/\s+/).length <= 2
  ) {
    return prevLanguage;
  }
  return detected;
}

function pickLang(lang, { en, hi, hinglish }) {
  if (lang === "hi") return hi;
  if (lang === "hinglish") return hinglish;
  return en;
}

function extractDestinationFromMessage(message, farms) {
  const lower = String(message || "").toLowerCase();
  const candidates = new Set();
  for (const f of farms) {
    if (f.location?.district) candidates.add(f.location.district);
    if (f.location?.state) candidates.add(f.location.state);
    if (f.location?.village) candidates.add(f.location.village);
  }
  for (const loc of candidates) {
    if (loc && loc.length > 2 && lower.includes(loc.toLowerCase())) {
      return loc;
    }
  }
  // Also recognize common aliases & Hindi names
  if (
    lower.includes("banaras") ||
    lower.includes("वाराणसी") ||
    lower.includes("बनारस")
  ) {
    return "Varanasi";
  }
  if (lower.includes("कोडगु") || lower.includes("कूर्ग")) {
    return "Kodagu";
  }
  return "";
}

function buildDynamicSuggestions({
  destination,
  focusedFarm,
  hasFarms,
  language = "en",
}) {
  if (language === "hi") {
    if (focusedFarm) {
      return [
        `${focusedFarm.farmName} में क्या गतिविधियां उपलब्ध हैं?`,
        `${focusedFarm.farmName} में ठहरने की क्या व्यवस्था है?`,
        `${focusedFarm.farmName} बुक करना है`,
      ];
    }
    if (hasFarms && destination) {
      return [
        "सबसे सस्ता फार्म कौन सा है?",
        "परिवार के लिए कौन सा सबसे अच्छा है?",
        `${destination} में 2 दिन की यात्रा प्लान करें`,
      ];
    }
    return [
      "वाराणसी में ऑर्गेनिक फार्म सुझाएं",
      "5000 रुपये के अंदर ट्रिप प्लान करें",
      "मेरी बुकिंग दिखाएं",
    ];
  }

  if (language === "hinglish") {
    if (focusedFarm) {
      return [
        `${focusedFarm.farmName} me kya activities hain?`,
        `${focusedFarm.farmName} me stay aur room details kya hain?`,
        `${focusedFarm.farmName} book karna hai`,
      ];
    }
    if (hasFarms && destination) {
      return [
        "Sabse sasta farm kaunsa hai?",
        "Family ke liye kaunsa best hai?",
        `${destination} me 2 din ka trip plan karo`,
      ];
    }
    return [
      "Varanasi me organic farms batao",
      "5000 ke andar trip plan karo",
      "Meri bookings dikhao",
    ];
  }

  const suggestions = [];
  if (focusedFarm) {
    suggestions.push(`What activities are available at ${focusedFarm.farmName}?`);
    suggestions.push(`What about accommodation at ${focusedFarm.farmName}?`);
    suggestions.push(
      `Plan a 2-day trip to ${destination || focusedFarm.location?.district || "this farm"}`
    );
  } else if (hasFarms && destination) {
    suggestions.push("Which one is cheapest?");
    suggestions.push("Which is best for families?");
    suggestions.push(`Plan a two-day trip in ${destination}`);
  } else {
    suggestions.push("Suggest organic farms in Varanasi");
    suggestions.push("Recommend coffee farms in Kodagu");
    suggestions.push("What is the average budget for a 3-day trip?");
  }
  return suggestions.slice(0, 3);
}

async function generateChatResponse({
  message,
  userId,
  conversationId,
  lat,
  lng,
  radius,
  preferredLanguage = "auto",
}) {
  let conversation = null;
  if (userId && conversationId) {
    conversation = await AiConversation.findById(conversationId);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.");
    }
    if (conversation.userId.toString() !== userId.toString()) {
      throw new ApiError(
        403,
        "You are not authorized to access this conversation."
      );
    }
  } else if (userId) {
    conversation = new AiConversation({
      userId,
      title: String(message).trim().slice(0, 60) || "New RuralRoots Chat",
      context: {
        destination: "",
        budget: null,
        days: null,
        activities: [],
        referencedFarmIds: [],
        focusedFarmId: null,
      },
      messages: [],
    });
  }

  const farms = await Farm.find({ verificationStatus: "Approved" })
    .select("farmName location farmingType cultivatedCrops description farmingPractices")
    .lean();

  const farmIds = farms.map((f) => f._id);
  const [avails, reviewsAgg] = await Promise.all([
    farmIds.length
      ? Availability.find({ farm: { $in: farmIds }, isAvailable: true })
          .select("farm pricePerVisitor date timeSlots")
          .lean()
      : [],
    farmIds.length
      ? FarmReview.aggregate([
          { $match: { farmId: { $in: farmIds } } },
          {
            $group: {
              _id: "$farmId",
              avgRating: { $avg: "$rating" },
              reviewCount: { $sum: 1 },
            },
          },
        ])
      : [],
  ]);

  const priceMap = new Map();
  for (const a of avails) {
    const k = a.farm.toString();
    if (!priceMap.has(k) || a.pricePerVisitor < priceMap.get(k)) {
      priceMap.set(k, a.pricePerVisitor);
    }
  }
  const ratingMap = new Map(
    reviewsAgg.map((r) => [
      r._id.toString(),
      { avgRating: Number(r.avgRating.toFixed(2)), reviewCount: r.reviewCount },
    ])
  );

  const userBookings = userId
    ? await Booking.find({ customer: userId })
        .populate("farm", "farmName")
        .sort({ createdAt: -1 })
        .limit(3)
        .lean()
    : [];

  const q = String(message || "").toLowerCase();
  const prevCtx = conversation?.context || {
    destination: "",
    preferredLanguage: "auto",
    userLat: null,
    userLng: null,
    referencedFarmIds: [],
    focusedFarmId: null,
  };

  const activeLanguage = resolveChatLanguage(
    message,
    preferredLanguage,
    prevCtx.preferredLanguage
  );

  let activeLat =
    lat !== undefined && lat !== "" && Number.isFinite(Number(lat))
      ? Number(lat)
      : prevCtx.userLat ?? null;
  let activeLng =
    lng !== undefined && lng !== "" && Number.isFinite(Number(lng))
      ? Number(lng)
      : prevCtx.userLng ?? null;

  // Detect "within X km" radius in message
  const radiusMatch = q.match(/within\s+(\d+)\s*km/i);
  const activeRadius = radiusMatch
    ? Math.min(500, Math.max(1, Number(radiusMatch[1])))
    : Number(radius) || 50;

  // Detect destination change or retain remembered destination
  const detectedDestination = extractDestinationFromMessage(message, farms);
  let activeDestination = prevCtx.destination || "";
  let referencedFarms = [];
  let focusedFarm = null;
  const distanceMap = new Map();

  if (detectedDestination) {
    if (
      activeDestination &&
      activeDestination.toLowerCase() !== detectedDestination.toLowerCase()
    ) {
      // Destination changed -> reset previous farm focus
      focusedFarm = null;
    }
    activeDestination = detectedDestination;
  }

  const asksNearMe =
    q.includes("near me") ||
    q.includes("nearby") ||
    q.includes("closest") ||
    q.includes("paas") ||
    q.includes("nazdeek") ||
    q.includes("पास") ||
    q.includes("नजदीक") ||
    Boolean(radiusMatch);

  if (asksNearMe && ((activeLat !== null && activeLng !== null) || activeDestination)) {
    const nearby = await findNearbyFarms({
      lat: activeLat,
      lng: activeLng,
      radiusKm: activeRadius,
      destination: detectedDestination || activeDestination,
    });
    referencedFarms = nearby.map((n) => n.farm);
    for (const n of nearby) {
      if (n.distanceKm !== null) {
        distanceMap.set(n.farm._id.toString(), n.distanceKm);
      }
    }
    if (q.includes("closest") && referencedFarms.length > 0) {
      focusedFarm = referencedFarms[0];
    }
  }

  // Retrieve matching verified farms for activeDestination (or fallback to previously referenced farms)
  if (referencedFarms.length === 0 && activeDestination) {
    const destLower = activeDestination.toLowerCase();
    referencedFarms = farms.filter((f) => {
      const loc =
        `${f.farmName} ${f.location?.village || ""} ${f.location?.district || ""} ${f.location?.state || ""}`.toLowerCase();
      return (
        loc.includes(destLower) ||
        (destLower === "varanasi" && loc.includes("banaras"))
      );
    });
  }

  if (
    referencedFarms.length === 0 &&
    Array.isArray(prevCtx.referencedFarmIds) &&
    prevCtx.referencedFarmIds.length > 0
  ) {
    const refIdSet = new Set(prevCtx.referencedFarmIds.map((id) => id.toString()));
    referencedFarms = farms.filter((f) => refIdSet.has(f._id.toString()));
  }

  if (referencedFarms.length === 0) {
    referencedFarms = farms.slice(0, 5);
  }

  if (!detectedDestination && prevCtx.focusedFarmId) {
    focusedFarm =
      farms.find((f) => f._id.toString() === prevCtx.focusedFarmId.toString()) ||
      null;
  }

  // Resolve comparative / pronoun intent
  const asksCheapest =
    q.includes("cheapest") ||
    q.includes("affordable") ||
    q.includes("lowest price") ||
    q.includes("least expensive") ||
    q.includes("sasta") ||
    q.includes("saste") ||
    q.includes("सस्ता") ||
    q.includes("किफायती");
  const asksActivities =
    q.includes("activit") ||
    q.includes("what can") ||
    q.includes("things to do") ||
    q.includes("experience") ||
    q.includes("गतिविधि") ||
    q.includes("क्या कर");
  const asksAccommodation =
    q.includes("accommodat") ||
    q.includes("stay") ||
    q.includes("room") ||
    q.includes("cottage") ||
    q.includes("ठहरने") ||
    q.includes("कमरा");
  const asksFamily =
    q.includes("family") ||
    q.includes("families") ||
    q.includes("kids") ||
    q.includes("परिवार");

  // Detect budget, days, and guest count from message or remembered context
  const budgetMatch = q.match(/(?:within|under|budget(?:\s+of)?|₹|rs\.?)\s*([\d,]{3,7})/i);
  const extractedBudget = budgetMatch
    ? Number(budgetMatch[1].replace(/,/g, ""))
    : prevCtx.budget ?? null;
  const daysMatch = q.match(/(\d+|two|three|four|five)\s*[- ]?days?/i);
  const wordNumMap = { two: 2, three: 3, four: 4, five: 5 };
  const extractedDays = daysMatch
    ? wordNumMap[daysMatch[1].toLowerCase()] || Number(daysMatch[1]) || 2
    : prevCtx.days || 2;
  const familyFour = q.includes("family of four") || q.includes("4 people") || q.includes("four people");
  const extractedAdults = familyFour ? 2 : 2;
  const extractedChildren = familyFour ? 2 : 0;

  const asksBudgetOpt =
    Boolean(budgetMatch) ||
    q.includes("reduce") ||
    q.includes("cheaper") ||
    q.includes("compare") ||
    q.includes("total expense") ||
    (q.includes("budget") && (q.includes("plan") || q.includes("trip") || q.includes("within")));

  if (asksCheapest && referencedFarms.length > 0) {
    const withPrices = referencedFarms
      .filter((f) => priceMap.has(f._id.toString()))
      .sort(
        (a, b) =>
          priceMap.get(a._id.toString()) - priceMap.get(b._id.toString())
      );
    if (withPrices.length > 0) {
      focusedFarm = withPrices[0];
    } else {
      focusedFarm = referencedFarms[0];
    }
  } else if (!focusedFarm && (asksActivities || asksAccommodation) && referencedFarms.length > 0) {
    focusedFarm = referencedFarms[0];
  }

  const farmContext = referencedFarms.slice(0, 6).map((f) => {
    const rev = ratingMap.get(f._id.toString());
    const actualPrice = priceMap.get(f._id.toString()) ?? null;
    const detBudget = calculateTripBudget({
      days: extractedDays,
      adults: extractedAdults,
      children: extractedChildren,
      totalBudget: extractedBudget || 0,
      preferredAccommodation:
        extractedBudget && extractedBudget <= 5000 ? "Day Visit Only" : "Eco Tent",
      transportationPreference:
        extractedBudget && extractedBudget <= 5000 ? "Public Transit" : "Shared Cab",
      farmPricePerVisitor: actualPrice,
      hasActualFarmPrice: actualPrice !== null,
    });
    return {
      farmId: f._id.toString(),
      farmName: f.farmName,
      location: `${f.location?.village || ""}, ${f.location?.district}, ${f.location?.state}`,
      farmingType: f.farmingType,
      cropsAndActivities: f.cultivatedCrops || [],
      organicPractices: f.farmingPractices?.organicPractices || "",
      description: f.description || "",
      pricePerVisitorInr: actualPrice,
      deterministicTripEstimateInr: detBudget.totalEstimatedCost,
      deterministicCostPerPersonInr: detBudget.costPerPerson,
      withinUserBudget: extractedBudget ? detBudget.isWithinBudget : null,
      distanceKm: distanceMap.get(f._id.toString()) ?? null,
      averageRating: rev ? rev.avgRating : null,
      reviewCount: rev ? rev.reviewCount : 0,
    };
  });

  // Limit history sent to Gemini (last 8 messages)
  const recentHistory = (conversation?.messages || [])
    .slice(-8)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
    .join("\n");

  const languageLabel =
    activeLanguage === "hi"
      ? "Hindi (Devanagari script)"
      : activeLanguage === "hinglish"
      ? "natural Hinglish (Hindi words in Roman script mixed with English)"
      : "English";

  const prompt = `You are the RuralRoots Multilingual Context-Aware AI Travel Assistant.
Respond in JSON ONLY matching:
{
  "reply": "string (concise 2-4 sentences in ${languageLabel})",
  "suggestedQuestions": ["2 to 3 short contextual follow-up questions in ${languageLabel}"]
}

STRICT RULES:
- ALWAYS respond in ${languageLabel}.
- Keep official farm names, booking codes (BK-...), prices (₹...), and dates (YYYY-MM-DD) exact and untranslated.
- Use ONLY the real MongoDB farm facts and deterministic backend budget totals below. NEVER invent or recalculate farm prices.
- Clearly distinguish actual MongoDB farm visit prices from estimated travel expenses (accommodation, meals, transport).
- Resolve pronouns ("it", "there", "that farm", "usme", "wahan", "वहां") using Focused Farm and Conversation History.
- If accommodation or price is not listed in the MongoDB record, clearly state that it is not listed on the farm profile.

Active Destination: ${activeDestination || "Not specified yet"}
Active Budget: ${extractedBudget ? `₹${extractedBudget}` : "Not specified"}
Requested Duration: ${extractedDays} day(s), Travelers: ${extractedAdults} adult(s), ${extractedChildren} child(ren)
Focused Farm: ${focusedFarm ? focusedFarm.farmName : "None"}
Verified MongoDB Farms: ${JSON.stringify(farmContext)}
User's Recent Bookings: ${JSON.stringify(userBookings.map((b) => ({ code: b.bookingCode, farm: b.farm?.farmName, date: b.bookingDate, status: b.status })))}
Conversation History:
${recentHistory || "(Start of conversation)"}
Current User Question: "${message}"`;

  let reply = "";
  let source = "rule-based";
  let bookingContext = null;
  let suggestedQuestions = buildDynamicSuggestions({
    destination: activeDestination,
    focusedFarm,
    hasFarms: referencedFarms.length > 0,
    language: activeLanguage,
  });

  // Conversational Booking Intent & Draft Memory
  const prevBookingDraft = prevCtx.bookingDraft || {
    farmId: null,
    checkInDate: "",
    checkOutDate: "",
    timeSlot: "",
    adults: 2,
    children: 0,
    rooms: 1,
    selectedActivities: [],
    specialRequests: "",
  };

  // Match explicit farm name in message if any
  const namedFarm = farms.find((f) =>
    q.includes(String(f.farmName || "").toLowerCase())
  );
  if (namedFarm) {
    focusedFarm = namedFarm;
  }

  const bookingFarmId =
    namedFarm?._id ||
    (q.includes("book") || q.includes("available date") || q.includes("total price")
      ? focusedFarm?._id || prevBookingDraft.farmId || referencedFarms[0]?._id
      : prevBookingDraft.farmId);

  const bookingFarmDoc = bookingFarmId
    ? farms.find((f) => f._id.toString() === bookingFarmId.toString()) || null
    : null;

  const peopleMatch = q.match(
    /(?:for\s+)?(\d+|one|two|three|four|five|six)\s+(?:people|guests|adults|persons|visitors)/i
  );
  const peopleWordMap = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  const parsedAdults = peopleMatch
    ? peopleWordMap[peopleMatch[1].toLowerCase()] ||
      Number(peopleMatch[1]) ||
      prevBookingDraft.adults
    : prevBookingDraft.adults || 2;

  const ymdMatch = q.match(/(\d{4}-\d{2}-\d{2})/);
  const parsedCheckInDate = ymdMatch
    ? ymdMatch[1]
    : prevBookingDraft.checkInDate || "";

  const nextBookingDraft = {
    farmId: bookingFarmDoc ? bookingFarmDoc._id : prevBookingDraft.farmId || null,
    checkInDate: parsedCheckInDate,
    checkOutDate: prevBookingDraft.checkOutDate || parsedCheckInDate,
    timeSlot: prevBookingDraft.timeSlot || "",
    adults: parsedAdults,
    children: prevBookingDraft.children || 0,
    rooms: prevBookingDraft.rooms || 1,
    selectedActivities: prevBookingDraft.selectedActivities || [],
    specialRequests: prevBookingDraft.specialRequests || "",
  };

  const wantsShowBookings =
    q.includes("show my booking") ||
    q.includes("my bookings") ||
    q.includes("my reservations");
  const wantsCancelBooking =
    q.includes("cancel my reservation") ||
    q.includes("cancel booking") ||
    /cancel\s+bk-[a-z0-9-]+/i.test(q);
  const asksAvailableDates =
    q.includes("available date") ||
    q.includes("available slot") ||
    q.includes("check availability") ||
    (q.includes("availability") && (q.includes("weekend") || q.includes("date") || Boolean(nextBookingDraft.farmId)));
  const asksTotalBookingPrice =
    q.includes("total price") ||
    q.includes("booking price") ||
    (q.includes("price") && Boolean(nextBookingDraft.farmId));
  const wantsToBook =
    q.includes("want to book") ||
    q.includes("book this") ||
    q.includes("book it") ||
    q.includes("reserve this");

  if (wantsShowBookings) {
    if (!userId) {
      reply = "Please sign in as a tourist to view your bookings.";
    } else {
      const myBookings = await Booking.find({ customer: userId })
        .populate("farm", "farmName")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();
      if (myBookings.length === 0) {
        reply = "You don't have any farm bookings yet. Ask me to recommend a farm or click 'Book Now' to get started!";
      } else {
        const list = myBookings
          .map(
            (b) =>
              `${b.bookingCode}: ${b.farm?.farmName || "Farm"} on ${b.bookingDate} (${b.timeSlot}) — ${b.status} (₹${b.totalAmount})`
          )
          .join("; ");
        reply = `Here are your recent bookings: ${list}.`;
      }
      suggestedQuestions = [
        "Cancel my reservation",
        "Recommend organic farms in Varanasi",
      ];
    }
  } else if (wantsCancelBooking) {
    if (!userId) {
      reply = "Please sign in as a tourist to cancel a reservation.";
    } else {
      const codeMatch = message.match(/(BK-[A-Z0-9-]+)/i);
      let targetBooking = null;
      if (codeMatch) {
        targetBooking = await Booking.findOne({
          customer: userId,
          bookingCode: codeMatch[1].toUpperCase(),
        }).lean();
      } else {
        const activeBookings = await Booking.find({
          customer: userId,
          status: { $in: ["pending", "confirmed"] },
        })
          .sort({ createdAt: -1 })
          .limit(2)
          .lean();
        if (activeBookings.length === 1) {
          targetBooking = activeBookings[0];
        } else if (activeBookings.length > 1) {
          reply = `You have multiple active reservations (${activeBookings.map((b) => b.bookingCode).join(", ")}). Please specify which booking code you want to cancel.`;
        }
      }

      if (!reply && !targetBooking) {
        reply = "No active reservation was found to cancel.";
      } else if (!reply && targetBooking) {
        const cancelled = await cancelUserBookingById({
          user: { _id: userId, name: "Tourist" },
          bookingIdOrCode: targetBooking._id.toString(),
          cancellationReason: "Cancelled via AI Travel Assistant",
        });
        reply = `Reservation ${cancelled.bookingCode} for ${cancelled.bookingDate} has been cancelled and your slot capacity has been released.`;
      }
    }
  } else if (
    (wantsToBook || asksAvailableDates || asksTotalBookingPrice) &&
    bookingFarmDoc
  ) {
    const totalGuests = nextBookingDraft.adults + nextBookingDraft.children;
    const availData = await getFarmAvailableDates(
      bookingFarmDoc._id.toString(),
      totalGuests
    );

    if (availData.availableDates.length === 0) {
      reply = `${bookingFarmDoc.farmName} currently has no open availability slots for ${totalGuests} guest(s). Try reducing guest count or exploring another verified farm.`;
      bookingContext = {
        farmId: bookingFarmDoc._id.toString(),
        farmName: bookingFarmDoc.farmName,
        availableDates: [],
        adults: nextBookingDraft.adults,
        children: nextBookingDraft.children,
        rooms: nextBookingDraft.rooms,
        checkInDate: "",
        timeSlot: "",
        quote: null,
      };
    } else {
      const chosenDateObj =
        availData.availableDates.find(
          (d) => d.date === nextBookingDraft.checkInDate
        ) || availData.availableDates[0];
      const chosenSlot =
        chosenDateObj.openSlots.find(
          (s) => s.slotLabel === nextBookingDraft.timeSlot
        ) || chosenDateObj.openSlots[0];

      nextBookingDraft.checkInDate = chosenDateObj.date;
      nextBookingDraft.checkOutDate = chosenDateObj.date;
      nextBookingDraft.timeSlot = chosenSlot.slotLabel;

      let quote = null;
      try {
        quote = await calculateBookingQuote({
          customerId: userId || null,
          farmId: bookingFarmDoc._id.toString(),
          checkInDate: chosenDateObj.date,
          checkOutDate: chosenDateObj.date,
          timeSlot: chosenSlot.slotLabel,
          adults: nextBookingDraft.adults,
          children: nextBookingDraft.children,
          rooms: nextBookingDraft.rooms,
        });
      } catch {
        quote = null;
      }

      bookingContext = {
        farmId: bookingFarmDoc._id.toString(),
        farmName: bookingFarmDoc.farmName,
        availableDates: availData.availableDates,
        adults: nextBookingDraft.adults,
        children: nextBookingDraft.children,
        rooms: nextBookingDraft.rooms,
        checkInDate: chosenDateObj.date,
        timeSlot: chosenSlot.slotLabel,
        quote,
      };

      const dateSummary = availData.availableDates
        .slice(0, 3)
        .map(
          (d) =>
            `${d.date} (${d.openSlots.map((s) => `${s.slotLabel}: ${s.remainingSpots} spots`).join(", ")}) at ₹${d.pricePerVisitor}/visitor`
        )
        .join("; ");

      if (asksAvailableDates) {
        reply = `Available dates for ${bookingFarmDoc.farmName} (${totalGuests} guest(s)): ${dateSummary}.`;
      } else if (asksTotalBookingPrice && quote) {
        reply = `For ${bookingFarmDoc.farmName} on ${quote.checkInDate} (${quote.timeSlot}) for ${quote.totalGuests} guest(s): Activity charges ₹${quote.pricing.activityCharges + quote.pricing.additionalGuestCharges}, Taxes & fees (5%) ₹${quote.pricing.taxesAndFees}, Total ₹${quote.pricing.totalAmount}. Review the summary card below and click Confirm Booking when ready.`;
      } else if (quote) {
        reply = `I've prepared a booking summary for ${bookingFarmDoc.farmName} on ${quote.checkInDate} (${quote.timeSlot}) for ${quote.totalGuests} guest(s) — Total: ₹${quote.pricing.totalAmount} (including 5% taxes/fees). Please review the booking card below and click Confirm Booking to finalize.`;
      } else {
        reply = `Available dates for ${bookingFarmDoc.farmName}: ${dateSummary}. Select your preferred date and guests in the booking card below.`;
      }

      suggestedQuestions = [
        "Show available dates",
        "Book it for 3 people",
        "What is the total price?",
      ];
    }
  }

  const rawAi = !reply ? await generateWithGeminiSDK(prompt, true) : null;
  if (rawAi) {
    try {
      const cleaned = rawAi
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();
      const parsed = geminiChatResponseSchema.safeParse(JSON.parse(cleaned));
      if (parsed.success) {
        reply = parsed.data.reply;
        source = "ai";
        if (parsed.data.suggestedQuestions?.length) {
          suggestedQuestions = parsed.data.suggestedQuestions.slice(0, 3);
        }
      }
    } catch {
      // Fall back cleanly to rule-based response
    }
  }

  if (!reply) {
    if (q.includes("booking") && userBookings.length > 0) {
      const latest = userBookings[0];
      const fName = latest.farm?.farmName || "your chosen farm";
      reply = pickLang(activeLanguage, {
        en: `Your latest booking (${latest.bookingCode}) at ${fName} for ${latest.bookingDate} is currently "${latest.status}".`,
        hi: `आपकी नवीनतम बुकिंग (${latest.bookingCode}) ${fName} में ${latest.bookingDate} के लिए अभी "${latest.status}" है।`,
        hinglish: `Aapki latest booking (${latest.bookingCode}) ${fName} me ${latest.bookingDate} ke liye abhi "${latest.status}" hai.`,
      });
    } else if (asksCheapest && referencedFarms.length > 0) {
      const priced = referencedFarms
        .filter((f) => priceMap.has(f._id.toString()))
        .sort(
          (a, b) =>
            priceMap.get(a._id.toString()) - priceMap.get(b._id.toString())
        );
      if (priced.length > 0) {
        const best = priced[0];
        const minPrice = priceMap.get(best._id.toString());
        reply = pickLang(activeLanguage, {
          en: `The most affordable verified option${activeDestination ? ` in ${activeDestination}` : ""} is ${best.farmName} (${best.location?.district}, ${best.location?.state}) at ₹${minPrice}/visitor.`,
          hi: `${activeDestination ? `${activeDestination} में ` : ""}सबसे किफायती सत्यापित फार्म ${best.farmName} (${best.location?.district}, ${best.location?.state}) है, जिसका शुल्क ₹${minPrice}/विज़िटर है।`,
          hinglish: `${activeDestination ? `${activeDestination} me ` : ""}sabse sasta verified farm ${best.farmName} (${best.location?.district}, ${best.location?.state}) hai — ₹${minPrice}/visitor.`,
        });
      } else {
        reply = pickLang(activeLanguage, {
          en: `Visit pricing has not been configured yet for ${referencedFarms[0].farmName}. Please check the farm profile for updates.`,
          hi: `${referencedFarms[0].farmName} के लिए विज़िट मूल्य अभी सेट नहीं किया गया है।`,
          hinglish: `${referencedFarms[0].farmName} ke liye abhi visit price set nahi hua hai.`,
        });
      }
    } else if (asksActivities && focusedFarm) {
      const crops = (focusedFarm.cultivatedCrops || []).join(", ");
      const prac = focusedFarm.farmingPractices?.organicPractices;
      reply = pickLang(activeLanguage, {
        en: `${focusedFarm.farmName} offers ${focusedFarm.farmingType} farm experiences featuring ${crops || "seasonal crops"}${prac ? ` (${prac})` : ""}.`,
        hi: `${focusedFarm.farmName} में ${focusedFarm.farmingType} खेती के अनुभव और ${crops || "मौसमी फसलें"} उपलब्ध हैं${prac ? ` (${prac})` : ""}।`,
        hinglish: `${focusedFarm.farmName} me ${focusedFarm.farmingType} farming experience aur ${crops || "seasonal crops"} available hain${prac ? ` (${prac})` : ""}.`,
      });
    } else if (asksBudgetOpt && farmContext.length > 0) {
      if (q.includes("reduce") && q.includes("accommodat")) {
        const standard = calculateTripBudget({
          days: extractedDays,
          adults: extractedAdults,
          children: extractedChildren,
          preferredAccommodation: "Farm Cottage",
          farmPricePerVisitor: farmContext[0].pricePerVisitorInr,
          hasActualFarmPrice: farmContext[0].pricePerVisitorInr !== null,
        });
        const eco = calculateTripBudget({
          days: extractedDays,
          adults: extractedAdults,
          children: extractedChildren,
          preferredAccommodation: "Eco Tent",
          farmPricePerVisitor: farmContext[0].pricePerVisitorInr,
          hasActualFarmPrice: farmContext[0].pricePerVisitorInr !== null,
        });
        const dayOnly = calculateTripBudget({
          days: 1,
          adults: extractedAdults,
          children: extractedChildren,
          preferredAccommodation: "Day Visit Only",
          farmPricePerVisitor: farmContext[0].pricePerVisitorInr,
          hasActualFarmPrice: farmContext[0].pricePerVisitorInr !== null,
        });
        reply = `Yes! Switching from a Farm Cottage (₹${standard.accommodation} est.) to an Eco Tent (₹${eco.accommodation} est.) saves ₹${standard.accommodation - eco.accommodation}, or choosing a 1-day visit drops total estimated expenses to ₹${dayOnly.totalEstimatedCost}.`;
      } else if (q.includes("compare") && farmContext.length >= 2) {
        const sorted = [...farmContext].sort(
          (a, b) => a.deterministicTripEstimateInr - b.deterministicTripEstimateInr
        );
        reply = `Comparing ${sorted[0].farmName} (₹${sorted[0].deterministicTripEstimateInr} total est., ${sorted[0].pricePerVisitorInr ? `₹${sorted[0].pricePerVisitorInr}/visitor actual` : "visit price estimated"}) vs ${sorted[1].farmName} (₹${sorted[1].deterministicTripEstimateInr} total est.): ${sorted[0].farmName} saves ₹${sorted[1].deterministicTripEstimateInr - sorted[0].deterministicTripEstimateInr}.`;
      } else {
        const sorted = [...farmContext].sort(
          (a, b) => a.deterministicTripEstimateInr - b.deterministicTripEstimateInr
        );
        const top = sorted[0];
        reply = `${top.farmName} (${top.location}) has an estimated ${extractedDays}-day trip cost of ₹${top.deterministicTripEstimateInr} (₹${top.deterministicCostPerPersonInr}/person)${extractedBudget ? (top.withinUserBudget ? `, fitting within your ₹${extractedBudget} budget` : `, which is above your ₹${extractedBudget} budget — consider a Day Visit Only or Eco Tent in /trip-planner`) : ""}.`;
      }
    } else if (asksAccommodation && focusedFarm) {
      const desc = focusedFarm.description || "";
      if (
        /stay|cottage|room|homestay|tent|accommodation/i.test(desc)
      ) {
        reply = `For ${focusedFarm.farmName}: ${desc}`;
      } else {
        reply = `${focusedFarm.farmName} does not have overnight accommodation details listed on its farm profile yet — it is currently configured for day farm visits.`;
      }
    } else if (asksFamily && referencedFarms.length > 0) {
      const names = referencedFarms
        .slice(0, 3)
        .map((f) => `${f.farmName} (${(f.cultivatedCrops || []).slice(0, 2).join(", ")})`)
        .join("; ");
      reply = `Great family-friendly verified farms${activeDestination ? ` in ${activeDestination}` : ""} include: ${names}.`;
    } else if (asksNearMe && referencedFarms.length > 0) {
      const list = referencedFarms
        .slice(0, 3)
        .map((f) => {
          const d = distanceMap.get(f._id.toString());
          const p = priceMap.get(f._id.toString());
          return `${f.farmName}${d !== undefined ? ` (${d} km away)` : ""}${p ? ` — ₹${p}/visitor` : ""}`;
        })
        .join(", ");
      reply = `Here are the closest verified farms${activeDestination ? ` near ${activeDestination}` : " to your location"} within ${activeRadius} km: ${list}.`;
    } else if (asksNearMe && activeLat === null && !activeDestination) {
      reply =
        "Please click 'Use My Location' or specify a destination (like 'within 20 km of Varanasi') so I can find the closest verified farms.";
    } else if (detectedDestination && referencedFarms.length > 0) {
      const list = referencedFarms
        .slice(0, 3)
        .map((f) => {
          const p = priceMap.get(f._id.toString());
          return `${f.farmName}${p ? ` (₹${p}/visitor)` : ""}`;
        })
        .join(", ");
      reply = pickLang(activeLanguage, {
        en: `Here are the verified farms available in ${activeDestination}: ${list}.`,
        hi: `${activeDestination} में उपलब्ध सत्यापित फार्म: ${list}।`,
        hinglish: `${activeDestination} me ye verified farms available hain: ${list}.`,
      });
    } else if (q.includes("budget") || q.includes("cost") || q.includes("price") || q.includes("बजट")) {
      reply = pickLang(activeLanguage, {
        en: "Farm visit charges come directly from each farmer's availability calendar, while accommodation, meals, and transport are estimated in /trip-planner.",
        hi: "फार्म विज़िट शुल्क सीधे किसान के उपलब्धता कैलेंडर से लिए जाते हैं, जबकि ठहरने, भोजन और यात्रा का अनुमान /trip-planner में मिलता है।",
        hinglish: "Farm visit charges direct farmer ke availability calendar se aate hain, aur stay, khana aur travel estimate /trip-planner me milta hai.",
      });
    } else {
      reply =
        referencedFarms.length > 0
          ? pickLang(activeLanguage, {
              en: `RuralRoots features ${referencedFarms
                .slice(0, 3)
                .map((f) => `${f.farmName} (${f.location?.state})`)
                .join(", ")}. Ask me about pricing, activities, or accommodation!`,
              hi: `RuralRoots पर ये सत्यापित फार्म उपलब्ध हैं: ${referencedFarms
                .slice(0, 3)
                .map((f) => `${f.farmName} (${f.location?.state})`)
                .join(", ")}। आप मूल्य, गतिविधियों या बुकिंग के बारे में पूछ सकते हैं!`,
              hinglish: `RuralRoots par ye verified farms available hain: ${referencedFarms
                .slice(0, 3)
                .map((f) => `${f.farmName} (${f.location?.state})`)
                .join(", ")}. Aap price, activities ya booking ke baare me pooch sakte hain!`,
            })
          : pickLang(activeLanguage, {
              en: "Welcome to RuralRoots! Tell me your destination, budget, or preferred activities to find verified farms.",
              hi: "RuralRoots में आपका स्वागत है! सत्यापित फार्म खोजने के लिए अपना गंतव्य, बजट या पसंदीदा गतिविधियां बताएं।",
              hinglish: "RuralRoots me aapka swagat hai! Verified farms dhoondhne ke liye apna destination, budget ya activities batayein.",
            });
    }
  }

  if (conversation) {
    conversation.context = {
      destination: activeDestination,
      preferredLanguage:
        preferredLanguage && ["en", "hi", "hinglish"].includes(preferredLanguage)
          ? preferredLanguage
          : activeLanguage,
      userLat: activeLat,
      userLng: activeLng,
      budget: extractedBudget,
      days: extractedDays,
      activities: prevCtx.activities || [],
      referencedFarmIds: referencedFarms.slice(0, 6).map((f) => f._id),
      focusedFarmId: focusedFarm ? focusedFarm._id : null,
      bookingDraft: nextBookingDraft,
    };
    if (conversation.messages.length === 0) {
      conversation.title =
        activeDestination
          ? `${activeDestination} Farm Trip Chat`
          : String(message).trim().slice(0, 60);
    }
    conversation.messages.push(
      { role: "user", text: String(message).trim() },
      {
        role: "assistant",
        text: reply,
        suggestedQuestions,
        source,
      }
    );
    await conversation.save();
  }

  return {
    reply,
    suggestedQuestions,
    source,
    detectedLanguage: activeLanguage,
    bookingContext,
    conversationId: conversation?._id || null,
    context: conversation?.context || {
      destination: activeDestination,
      focusedFarmId: focusedFarm?._id || null,
      bookingDraft: nextBookingDraft,
    },
  };
}

module.exports = {
  calculateTripBudget,
  optimizeTripBudget,
  compareFarmBudgets,
  scoreAndRecommendFarms,
  findNearbyFarms,
  generateTripItinerary,
  generateChatResponse,
  geminiItineraryResponseSchema,
  geminiChatResponseSchema,
};
