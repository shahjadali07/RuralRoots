"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Save,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ImageUploadField } from "@/components/farmer/ImageUploadField";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { farmerApi } from "@/lib/api/farmerApi";

function FarmerProfileContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [existingImage, setExistingImage] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [docType, setDocType] = useState("Aadhaar / Farm Land Extract");
  const [docFiles, setDocFiles] = useState<FileList | null>(null);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  useEffect(() => {
    let active = true;
    farmerApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        if (res.profile) {
          setHasProfile(true);
          setProfileCompleted(res.profile.profileCompleted);
          setFullName(res.profile.fullName);
          setMobileNumber(res.profile.mobileNumber);
          setEmail(res.profile.email || "");
          setState(res.profile.state);
          setDistrict(res.profile.district);
          setVillage(res.profile.village);
          setAddress(res.profile.address);
          setPincode(res.profile.pincode);
          if (res.profile.profileImage) {
            setExistingImage([res.profile.profileImage]);
          }
        } else {
          setFullName(res.accountDefaults.fullName || "");
          setMobileNumber(res.accountDefaults.mobileNumber || "");
          setEmail(res.accountDefaults.email || "");
        }
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Profile",
          description:
            err instanceof ApiClientError ? err.message : "Could not load profile.",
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

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = "Full name is required.";
    if (mobileNumber.trim().length < 7)
      next.mobileNumber = "Valid mobile number is required.";
    if (email.trim() && !email.includes("@"))
      next.email = "Enter a valid email address.";
    if (state.trim().length < 2) next.state = "State is required.";
    if (district.trim().length < 2) next.district = "District is required.";
    if (village.trim().length < 2) next.village = "Village is required.";
    if (address.trim().length < 5)
      next.address = "Complete address is required.";
    if (!/^\d{6}$/.test(pincode.trim()))
      next.pincode = "PIN code must be 6 digits.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append("fullName", fullName.trim());
    formData.append("mobileNumber", mobileNumber.trim());
    formData.append("email", email.trim());
    formData.append("state", state.trim());
    formData.append("district", district.trim());
    formData.append("village", village.trim());
    formData.append("address", address.trim());
    formData.append("pincode", pincode.trim());
    if (files[0]) {
      formData.append("profileImage", files[0]);
    }

    setSaving(true);
    try {
      const res = hasProfile
        ? await farmerApi.updateProfile(formData)
        : await farmerApi.createProfile(formData);
      setHasProfile(true);
      setProfileCompleted(res.profile.profileCompleted);
      if (res.profile.profileImage) {
        setExistingImage([res.profile.profileImage]);
        setFiles([]);
      }
      toast({
        title: hasProfile ? "Profile Updated" : "Profile Completed!",
        description: "You can now register farms and publish crop listings.",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Failed to save profile.";
      if (err instanceof ApiClientError && err.errors) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      toast({ title: "Save Failed", description: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Farmer Profile"
      headerTitle="Complete Your Farmer Profile"
      headerSubtitle="Your verified farmer details help buyers and admins trust your farm listings."
      headerActions={
        profileCompleted ? (
          <Button asChild size="sm">
            <Link href="/farmer/farms/add">
              <span>Register a Farm</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6 max-w-3xl">
          {/* Completion Status Banner */}
          <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {profileCompleted ? (
                <CheckCircle2 className="h-6 w-6 text-[#52B788] shrink-0" />
              ) : (
                <AlertCircle className="h-6 w-6 text-amber-600 shrink-0" />
              )}
              <div>
                <p className="font-semibold text-sm text-[#1B4332]">
                  {profileCompleted
                    ? "Farmer Profile Completed"
                    : "Profile Incomplete"}
                </p>
                <p className="text-xs text-[#1F2937]/70">
                  {profileCompleted
                    ? "Your profile is verified and ready for farm and crop registrations."
                    : "Fill in your village, district, state, address, and PIN code to unlock farm registration."}
                </p>
              </div>
            </div>

            <Badge
              className={
                profileCompleted
                  ? "bg-[#D8F3DC] text-[#1B4332]"
                  : "bg-amber-100 text-amber-800"
              }
            >
              {profileCompleted ? "Completed" : "Action Required"}
            </Badge>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-5"
          >
            <ImageUploadField
              label="Profile Picture (Optional)"
              multiple={false}
              files={files}
              existingUrls={existingImage}
              onChange={setFiles}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Full Name *
                </label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Raghavendra Gowda"
                  disabled={saving}
                />
                {errors.fullName && (
                  <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Mobile Number *
                </label>
                <Input
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="+91 94481 77654"
                  disabled={saving}
                />
                {errors.mobileNumber && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.mobileNumber}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Email Address (Optional)
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@village.in"
                  disabled={saving}
                />
                {errors.email && (
                  <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  PIN Code *
                </label>
                <Input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  maxLength={6}
                  placeholder="571201"
                  disabled={saving}
                />
                {errors.pincode && (
                  <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  State *
                </label>
                <Input
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Karnataka"
                  disabled={saving}
                />
                {errors.state && (
                  <p className="text-xs text-red-600 mt-1">{errors.state}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  District *
                </label>
                <Input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Kodagu"
                  disabled={saving}
                />
                {errors.district && (
                  <p className="text-xs text-red-600 mt-1">{errors.district}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Village *
                </label>
                <Input
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Madikeri"
                  disabled={saving}
                />
                {errors.village && (
                  <p className="text-xs text-red-600 mt-1">{errors.village}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Full Address *
                </label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Survey No, Landmark, Post Office..."
                  className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
                  disabled={saving}
                />
                {errors.address && (
                  <p className="text-xs text-red-600 mt-1">{errors.address}</p>
                )}
              </div>
            </div>

            <Button type="submit" size="lg" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>
                    {hasProfile ? "Update Farmer Profile" : "Save & Complete Profile"}
                  </span>
                </>
              )}
            </Button>
          </form>

          {hasProfile && (
            <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Identity &amp; Land Verification Documents
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  Upload your Aadhaar, Kisan Credit Card, or land extract (PDF,
                  JPEG, PNG, WebP) for admin verification. Documents are stored
                  privately.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Document Type
                  </label>
                  <Input
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    placeholder="e.g. Aadhaar / 7-12 Extract"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Select Document(s)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setDocFiles(e.target.files)}
                    className="block w-full text-xs text-[#4B5563] file:mr-3 file:rounded-lg file:border-0 file:bg-[#D8F3DC] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#1B4332]"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={uploadingDocs || !docFiles || docFiles.length === 0}
                onClick={async () => {
                  if (!docFiles || docFiles.length === 0) return;
                  setUploadingDocs(true);
                  try {
                    const fd = new FormData();
                    fd.append("docType", docType);
                    Array.from(docFiles).forEach((f) =>
                      fd.append("documents", f)
                    );
                    const res = await fetch("/api/farmers/documents", {
                      method: "POST",
                      credentials: "include",
                      body: fd,
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                      throw new Error(data?.message || "Upload failed");
                    }
                    setDocFiles(null);
                    toast({
                      title: "Documents Submitted",
                      description: data.message,
                      variant: "success",
                    });
                  } catch (err) {
                    toast({
                      title: "Upload failed",
                      description:
                        err instanceof Error ? err.message : "Error",
                      variant: "error",
                    });
                  } finally {
                    setUploadingDocs(false);
                  }
                }}
              >
                {uploadingDocs ? "Uploading..." : "Submit Verification Documents"}
              </Button>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerProfilePage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerProfileContent />
    </ProtectedRoute>
  );
}
