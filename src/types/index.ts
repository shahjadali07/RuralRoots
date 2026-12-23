export interface FarmHost {
  _id: string;
  name: string;
  village: string;
  yearsHosting: number;
  bio: string;
  languages: string[];
  verified: boolean;
}

export interface FarmStay {
  _id: string;
  slug: string;
  title: string;
  location: string;
  region: string;
  state: string;
  rating: number;
  reviewCount: number;
  pricePerNight: number;
  shortDescription: string;
  fullDescription: string;
  image: string;
  gallery: string[];
  maxGuests: number;
  bedrooms: number;
  farmType: string;
  highlights: string[];
  activities: string[];
  includedExperiences: string[];
  amenities: string[];
  sustainabilityBadge: string;
  host: FarmHost;
  featured?: boolean;
}

export interface RuralExperience {
  _id: string;
  slug: string;
  title: string;
  category: string;
  tagline: string;
  description: string;
  duration: string;
  pricePerPerson: number;
  seasonality: string;
  location: string;
  image: string;
  highlights: string[];
  included: string[];
  rating: number;
  participantsCount: string;
  featured?: boolean;
}

export interface Destination {
  _id: string;
  slug: string;
  name: string;
  state: string;
  tagline: string;
  description: string;
  farmCount: number;
  experienceCount: number;
  bestSeason: string;
  image: string;
  signatureProduce: string[];
}

export interface FarmReview {
  _id: string;
  farmId: string;
  guestName: string;
  guestOrigin: string;
  rating: number;
  visitDate: string;
  comment: string;
  stayHighlight: string;
}

export interface FarmLocationMeta {
  coordinates: string;
  elevation: string;
  nearestTown: string;
  nearestTransit: string;
  neighborhoodSummary: string;
}

export interface Testimonial {
  _id: string;
  guestName: string;
  guestOrigin: string;
  stayTitle: string;
  rating: number;
  quote: string;
  visitDate: string;
}

export interface SearchFilters {
  location: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

export interface BookingDraft {
  farmId: string;
  farmTitle: string;
  pricePerNight: number;
  checkIn: string;
  checkOut: string;
  guests: number;
  selectedExperienceIds: string[];
}

export type UserRole = "tourist" | "farmer" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  location: string;
  phone?: string;
  bio?: string;
  avatarInitials: string;
}

export type BookingStatus =
  | "upcoming"
  | "completed"
  | "pending"
  | "confirmed"
  | "declined"
  | "cancelled";

export interface DashboardBooking {
  id: string;
  confirmationCode: string;
  farmId: string;
  farmTitle: string;
  farmLocation: string;
  farmImage: string;
  guestName: string;
  guestEmail: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  status: BookingStatus;
  experiences: string[];
  specialRequest?: string;
}

export interface MonthlyRevenue {
  month: string;
  amount: number;
  bookings: number;
}

export interface FarmerActivity {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  type: "booking" | "payout" | "review" | "listing";
}

export interface AdminFarmerRequest {
  id: string;
  name: string;
  farmName: string;
  village: string;
  state: string;
  farmType: string;
  submittedAt: string;
  documentsVerified: boolean;
  status: "pending" | "approved" | "rejected";
}

export interface AdminFarmApproval {
  id: string;
  title: string;
  hostName: string;
  location: string;
  pricePerNight: number;
  farmType: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  location: string;
  joinedAt: string;
  bookingsCount: number;
  status: "active" | "suspended";
}
