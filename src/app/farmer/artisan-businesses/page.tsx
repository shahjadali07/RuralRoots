"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Palette,
  PlusCircle,
  Edit3,
  Trash2,
  MapPin,
  Users,
  ShoppingBasket,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { EmptyState } from "@/components/common/EmptyState";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  artisanBusinessApi,
  ArtisanBusinessRecord,
} from "@/lib/api/artisanBusinessApi";
import { formatCurrency } from "@/lib/utils";

function ManageArtisanBusinessesContent() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [businesses, setBusinesses] = useState<ArtisanBusinessRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await artisanBusinessApi.getMyBusinesses();
      setBusinesses(res.businesses || []);
    } catch (err) {
      toast({
        title: "Could Not Load Businesses",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Failed to fetch artisan businesses.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    artisanBusinessApi
      .getMyBusinesses()
      .then((res) => {
        if (active) setBusinesses(res.businesses || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Businesses",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Failed to fetch artisan businesses.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleDelete = async (business: ArtisanBusinessRecord) => {
    if (
      !window.confirm(
        `Delete "${business.businessName}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(business._id);
    try {
      await artisanBusinessApi.remove(business._id);
      toast({
        title: "Business Deleted",
        description: `"${business.businessName}" has been removed.`,
      });
      await loadBusinesses();
    } catch (err) {
      toast({
        title: "Delete Failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not delete business.",
        variant: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer & Artisan Portal"
      portalSubtitle={user?.email || "Owner"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Artisan & Crafts"
      headerTitle="Manage Artisan Business"
      headerSubtitle="Register and manage your handloom weaving units, saree collections, and craft workshops."
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/farmer/products">
              <ShoppingBasket className="h-4 w-4" />
              <span>Manage Products</span>
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/farmer/artisan-businesses/add">
              <PlusCircle className="h-4 w-4" />
              <span>Register New Business</span>
            </Link>
          </Button>
        </div>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No Artisan & Handicraft businesses registered"
          description="Register your pottery, woodcraft, handloom, metal craft, or artisan workshop to reach buyers and tourists."
          actionLabel="Register Artisan Business"
          onAction={() => router.push("/farmer/artisan-businesses/add")}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {businesses.map((biz) => {
            const cover =
              biz.productImages?.[0] ||
              biz.workshopImages?.[0] ||
              biz.businessLogo;

            return (
              <article
                key={biz._id}
                className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-[#F8F5EC]">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={biz.businessName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                        <Palette className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <Badge
                        className={
                          biz.verificationStatus === "Approved"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : biz.verificationStatus === "Rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {biz.verificationStatus === "Approved" && (
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                        )}
                        {biz.verificationStatus === "Pending" && (
                          <Clock className="h-3 w-3 mr-1" />
                        )}
                        {biz.verificationStatus === "Rejected" && (
                          <AlertCircle className="h-3 w-3 mr-1" />
                        )}
                        {biz.verificationStatus}
                      </Badge>
                    </div>
                    {biz.businessLogo && (
                      <div className="absolute -bottom-5 left-5 h-12 w-12 rounded-2xl border-2 border-white bg-white shadow-md overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={biz.businessLogo}
                          alt={`${biz.businessName} logo`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div className="p-5 pt-7 space-y-3">
                    <div>
                      <h2 className="font-sans text-lg font-bold text-[#1B4332]">
                        {biz.businessName}
                      </h2>
                      <p className="text-xs text-[#A47148] font-medium">
                        Master Artisan: {biz.ownerName} · Est.{" "}
                        {biz.establishmentYear}
                      </p>
                    </div>

                    <p className="text-xs text-[#1F2937]/70 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
                      <span>
                        {biz.location.villageOrCity}, {biz.location.district},{" "}
                        {biz.location.state} - {biz.location.pincode}
                      </span>
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {biz.productCategories.slice(0, 4).map((cat) => (
                        <Badge key={cat} variant="cream">
                          {cat}
                        </Badge>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-[#F8F5EC] p-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-[#1B4332] font-semibold">
                        <Users className="h-3.5 w-3.5 text-[#52B788]" />
                        {biz.numberOfArtisans} Artisans
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {formatCurrency(biz.minPrice)} –{" "}
                        {formatCurrency(biz.maxPrice)}
                      </span>
                    </div>

                    {biz.verificationStatus === "Rejected" &&
                      biz.rejectionReason && (
                        <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                          <span className="font-semibold">Admin Feedback:</span>{" "}
                          {biz.rejectionReason}
                        </div>
                      )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#1B4332]/10 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link
                      href={`/farmer/artisan-businesses/add?edit=${biz._id}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>

                  <Button asChild size="sm" variant="outline">
                    <Link href="/farmer/products">
                      <ShoppingBasket className="h-3.5 w-3.5" />
                      <span>Products</span>
                    </Link>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={deletingId === biz._id}
                    onClick={() => handleDelete(biz)}
                    className="text-red-600 border-red-200 hover:bg-red-50 ml-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}

export default function ManageArtisanBusinessesPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <ManageArtisanBusinessesContent />
    </ProtectedRoute>
  );
}
