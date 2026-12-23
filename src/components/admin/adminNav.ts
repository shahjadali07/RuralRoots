import {
  LayoutDashboard,
  ShieldCheck,
  Users,
  Sprout,
  Wheat,
  CalendarCheck,
  CreditCard,
  BarChart3,
  ClipboardList,
} from "lucide-react";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";

export const ADMIN_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: "Overview",
    href: "/dashboard/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Farm & Business Verification",
    href: "/admin/applications",
    icon: ShieldCheck,
  },
  {
    label: "Farmer KYC",
    href: "/admin/farmers",
    icon: Sprout,
  },
  {
    label: "All Tourists",
    href: "/admin/tourists",
    icon: Users,
  },
  {
    label: "Crop Approvals",
    href: "/admin/crops",
    icon: Wheat,
  },
  {
    label: "Bookings",
    href: "/admin/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Simulated Payments",
    href: "/admin/payments",
    icon: CreditCard,
  },
  {
    label: "Reports & Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
  },
  {
    label: "Activity Logs",
    href: "/admin/logs",
    icon: ClipboardList,
  },
];
