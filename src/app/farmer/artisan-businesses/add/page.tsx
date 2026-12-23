"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ArtisanBusinessForm } from "@/components/farmer/ArtisanBusinessForm";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

function AddArtisanBusinessContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { user } = useAuth();

  return (
    <DashboardShell
      portalTitle="Farmer & Artisan Portal"
      portalSubtitle={user?.email || "Owner"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge={editId ? "Edit Business" : "Artisan Registration"}
      headerTitle={
        editId
          ? "Update Artisan & Handicraft Business"
          : "Register Artisan & Handicraft Business"
      }
      headerSubtitle="Share your weaving heritage, product catalog, workshop details, and showcase images for admin verification."
      headerActions={
        <Button asChild size="sm" variant="outline">
          <Link href="/farmer/artisan-businesses">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Businesses</span>
          </Link>
        </Button>
      }
    >
      <ArtisanBusinessForm editId={editId} />
    </DashboardShell>
  );
}

export default function AddArtisanBusinessPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <Suspense
        fallback={
          <div className="pt-28 text-center text-sm">Loading form...</div>
        }
      >
        <AddArtisanBusinessContent />
      </Suspense>
    </ProtectedRoute>
  );
}
