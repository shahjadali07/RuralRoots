"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DashboardSidebar,
  SidebarNavItem,
} from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { useAuth } from "@/context/AuthContext";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";

interface DashboardShellProps {
  portalTitle: string;
  portalSubtitle: string;
  navItems: SidebarNavItem[];
  headerTitle: string;
  headerSubtitle: string;
  headerBadge?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  portalTitle,
  portalSubtitle,
  navItems,
  headerTitle,
  headerSubtitle,
  headerBadge,
  headerActions,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && user && !user.isVerified) {
      router.replace(`/verify-email?email=${encodeURIComponent(user.email)}`);
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 w-full">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!user || !user.isVerified) {
    return null;
  }

  return (
    <div className="pt-24 pb-12 lg:pb-4 px-4 sm:px-6 lg:px-8 w-full">
      <div className="dashboard-layout flex flex-col lg:flex-row gap-6 items-stretch">
        <DashboardSidebar
          portalTitle={portalTitle}
          portalSubtitle={portalSubtitle}
          items={navItems}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="dashboard-main flex-1 w-full min-w-0 space-y-6 lg:pr-1.5 lg:pb-8">
          <DashboardHeader
            title={headerTitle}
            subtitle={headerSubtitle}
            badge={headerBadge}
            actions={headerActions}
            onOpenMobileSidebar={() => setMobileOpen(true)}
          />
          {children}
        </div>
      </div>
    </div>
  );
}
