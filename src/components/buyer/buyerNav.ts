import {
  LayoutDashboard,
  UserCheck,
  Sprout,
  ShoppingBasket,
  ShoppingCart,
  Package,
  CalendarCheck,
  CreditCard,
  Heart,
  SlidersHorizontal,
} from "lucide-react";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";

export const BUYER_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: "Buyer Dashboard",
    href: "/buyer/dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Shopping Cart",
    href: "/buyer/cart",
    icon: ShoppingCart,
  },
  {
    label: "My Orders",
    href: "/buyer/orders",
    icon: Package,
  },
  {
    label: "My Bookings",
    href: "/buyer/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Payment History",
    href: "/buyer/payments",
    icon: CreditCard,
  },
  {
    label: "Buyer Profile",
    href: "/buyer/profile",
    icon: UserCheck,
  },
  {
    label: "Explore Farms",
    href: "/farms",
    icon: Sprout,
  },
  {
    label: "Browse Products",
    href: "/products",
    icon: ShoppingBasket,
  },
  {
    label: "Favourite Farms",
    href: "/buyer/dashboard#favourites",
    icon: Heart,
  },
  {
    label: "Preferences",
    href: "/buyer/dashboard#preferences",
    icon: SlidersHorizontal,
  },
];
