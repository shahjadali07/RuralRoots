import {
  LayoutDashboard,
  UserCheck,
  Sprout,
  PlusCircle,
  Wheat,
  PackagePlus,
  ShoppingBasket,
  Package,
  CalendarDays,
  CalendarCheck,
  Star,
  BedDouble,
  Palette,
  ClipboardCheck,
} from "lucide-react";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";

export const FARMER_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: "Farmer Dashboard",
    href: "/farmer/dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Farmer Profile",
    href: "/farmer/profile",
    icon: UserCheck,
  },
  {
    label: "My Farms",
    href: "/farmer/farms",
    icon: Sprout,
    exact: true,
  },
  {
    label: "Register Farm",
    href: "/farmer/farms/add",
    icon: PlusCircle,
  },
  {
    label: "My Applications",
    href: "/farmer/applications",
    icon: ClipboardCheck,
  },
  {
    label: "Manage Stays",
    href: "/farmer/stays",
    icon: BedDouble,
  },
  {
    label: "Manage Artisan Business",
    href: "/farmer/artisan-businesses",
    icon: Palette,
  },
  {
    label: "My Products",
    href: "/farmer/products",
    icon: ShoppingBasket,
    exact: true,
  },
  {
    label: "Add Product",
    href: "/farmer/products/add",
    icon: PackagePlus,
  },
  {
    label: "Orders",
    href: "/farmer/orders",
    icon: Package,
  },
  {
    label: "Availability",
    href: "/farmer/availability",
    icon: CalendarDays,
  },
  {
    label: "Farm Bookings",
    href: "/farmer/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Guest Reviews",
    href: "/farmer/reviews",
    icon: Star,
  },
  {
    label: "Crop Listings",
    href: "/farmer/crops",
    icon: Wheat,
    exact: true,
  },
  {
    label: "Add Crop Listing",
    href: "/farmer/crops/add",
    icon: PackagePlus,
  },
];
