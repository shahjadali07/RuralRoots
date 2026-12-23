import {
  LayoutDashboard,
  Sprout,
  PlusCircle,
  CalendarCheck,
  Wallet,
  UserCog,
} from "lucide-react";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";

export function getHostNavItems(pendingBookingsCount: number): SidebarNavItem[] {
  return [
    {
      label: "Host Overview",
      href: "/host/dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "My Farm Listings",
      href: "/host/farms",
      icon: Sprout,
      exact: true,
    },
    {
      label: "Add New Farm",
      href: "/host/farms/new",
      icon: PlusCircle,
    },
    {
      label: "Booking Requests",
      href: "/host/bookings",
      icon: CalendarCheck,
      badge: pendingBookingsCount,
    },
    {
      label: "Earnings & Payouts",
      href: "/host/earnings",
      icon: Wallet,
    },
    {
      label: "Host Profile",
      href: "/host/profile",
      icon: UserCog,
    },
  ];
}
