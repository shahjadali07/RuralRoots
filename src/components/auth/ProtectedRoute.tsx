"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  BackendUserRole,
  getDashboardPathForRole,
} from "@/lib/api/authApi";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Button } from "@/components/ui/button";

interface ProtectedRouteProps {
  allowedRoles?: BackendUserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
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

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const ownDashboard = getDashboardPathForRole(user.role);
    return (
      <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-lg">
        <div className="rounded-3xl bg-white p-8 border border-red-200 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1B4332]">
            403 — Access Restricted
          </h1>
          <p className="text-sm text-[#1F2937]/75 leading-relaxed">
            You are signed in as{" "}
            <span className="font-semibold capitalize">
              {user.role.replace("_", " ")}
            </span>
            . This dashboard is restricted to authorized roles only.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href={ownDashboard}>
                <span>Go to My Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profile">View Profile</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

