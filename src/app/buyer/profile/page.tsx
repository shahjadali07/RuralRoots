"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  Loader2,
  ArrowRight,
  Lock,
  Building2,
  MapPin,
  User,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { ImageUploadField } from "@/components/farmer/ImageUploadField";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { BUYER_TYPES, BuyerType, buyerApi } from "@/lib/api/buyerApi";

function BuyerProfileContent() {
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileCompletion, setProfileCompletion] = useState(0);

  const [existingImage, setExistingImage] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);

  // Personal
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Business
  const [buyerType, setBuyerType] = useState<BuyerType>("Individual Consumer");
  const [businessName, setBusinessName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [businessRegistrationNumber, setBusinessRegistrationNumber] =
    useState("");

  // Delivery Address
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [cityOrVillage, setCityOrVillage] = useState("");
  const [completeAddress, setCompleteAddress] = useState("");
  const [pincode, setPincode] = useState("");

  // Change password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    buyerApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        setName(res.user.name || "");
        setPhone(res.user.phone || "");
        setEmail(res.user.email || "");
        if (res.user.profileImage) {
          setExistingImage([res.user.profileImage]);
        }
        const bp = res.buyerProfile;
        setBuyerType(bp.buyerType || "Individual Consumer");
        setBusinessName(bp.businessName || "");
        setGstNumber(bp.gstNumber || "");
        setBusinessRegistrationNumber(bp.businessRegistrationNumber || "");
        setState(bp.address?.state || "");
        setDistrict(bp.address?.district || "");
        setCityOrVillage(bp.address?.cityOrVillage || "");
        setCompleteAddress(bp.address?.completeAddress || "");
        setPincode(bp.address?.pincode || "");
        setProfileCompletion(bp.profileCompletion || 0);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load buyer profile",
          description:
            err instanceof Error ? err.message : "Please try again shortly.",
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

  const validateProfile = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2)
      next.name = "Full name must be at least 2 characters";
    if (phone.trim().length < 7)
      next.phone = "Please enter a valid mobile number";
    if (state.trim().length < 2) next.state = "State is required";
    if (district.trim().length < 2) next.district = "District is required";
    if (cityOrVillage.trim().length < 2)
      next.cityOrVillage = "City or village is required";
    if (completeAddress.trim().length < 5)
      next.completeAddress = "Complete delivery address is required";
    if (!/^\d{6}$/.test(pincode.trim()))
      next.pincode = "PIN code must be a 6-digit number";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfile()) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("phone", phone.trim());
      formData.append("buyerType", buyerType);
      formData.append("businessName", businessName.trim());
      formData.append("gstNumber", gstNumber.trim());
      formData.append(
        "businessRegistrationNumber",
        businessRegistrationNumber.trim()
      );
      formData.append("state", state.trim());
      formData.append("district", district.trim());
      formData.append("cityOrVillage", cityOrVillage.trim());
      formData.append("completeAddress", completeAddress.trim());
      formData.append("pincode", pincode.trim());
      if (files[0]) {
        formData.append("profileImage", files[0]);
      }

      const res = await buyerApi.updateProfile(formData);
      setUser(res.user);
      setProfileCompletion(res.buyerProfile.profileCompletion);
      if (res.user.profileImage) {
        setExistingImage([res.user.profileImage]);
        setFiles([]);
      }
      toast({
        title: "Buyer profile saved",
        description: `Your profile is ${res.buyerProfile.profileCompletion}% complete.`,
        variant: "success",
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.errors) {
        setErrors(err.errors);
      }
      toast({
        title: "Failed to save profile",
        description:
          err instanceof Error ? err.message : "Please review your inputs.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!currentPassword) next.currentPassword = "Current password is required";
    if (newPassword.length < 8)
      next.newPassword = "New password must be at least 8 characters";
    if (newPassword !== confirmNewPassword)
      next.confirmPassword = "Passwords do not match";
    setPwErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingPassword(true);
    try {
      const res = await buyerApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPwErrors({});
      toast({
        title: "Password updated",
        description: res.message || "Your password has been changed.",
        variant: "success",
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.errors) {
        setPwErrors(err.errors);
      }
      toast({
        title: "Password change failed",
        description:
          err instanceof Error ? err.message : "Please check current password.",
        variant: "error",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle="Buyer Profile & Settings"
      headerSubtitle="Manage your personal details, business credentials, delivery address, and security."
      headerBadge={`Profile: ${profileCompletion}% Complete`}
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/buyer/dashboard">
            Back to Dashboard <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6 max-w-4xl">
          {/* Profile completion banner */}
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-[#1B4332]">
                Profile Completion
              </span>
              <span className="text-sm font-bold text-[#1B4332]">
                {profileCompletion}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#EFECE3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#52B788] transition-all duration-300"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">
              Complete your buyer type and delivery address so farmers can quote
              accurate shipping and wholesale pricing.
            </p>
          </div>

          {/* Main Profile Form */}
          <form
            onSubmit={handleProfileSubmit}
            className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-6"
          >
            {/* Personal Details */}
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332] mb-4">
                <User className="h-4 w-4 text-[#52B788]" />
                Personal Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Meera Nair"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 11223"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Email Address (Verified Account)
                  </label>
                  <Input value={email || user?.email || ""} disabled />
                </div>

                <div className="sm:col-span-2">
                  <ImageUploadField
                    label="Profile Photograph (Optional)"
                    helperText="Upload a clear photo (JPEG, PNG or WebP up to 5 MB)"
                    multiple={false}
                    maxFiles={1}
                    files={files}
                    existingUrls={existingImage}
                    onChange={setFiles}
                  />
                </div>
              </div>
            </div>

            <hr className="border-[#E6DFD1]" />

            {/* Business Information */}
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332] mb-4">
                <Building2 className="h-4 w-4 text-[#52B788]" />
                Buyer & Business Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Buyer Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={buyerType}
                    onChange={(e) => setBuyerType(e.target.value as BuyerType)}
                    className="w-full h-10 rounded-lg border border-[#D8D0C0] bg-white px-3 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
                  >
                    {BUYER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Business Name (Optional)
                  </label>
                  <Input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Malabar Kitchens"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    GST Number (Optional)
                  </label>
                  <Input
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    placeholder="e.g. 29ABCDE1234F1Z5"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Business Registration No. (Optional)
                  </label>
                  <Input
                    value={businessRegistrationNumber}
                    onChange={(e) =>
                      setBusinessRegistrationNumber(e.target.value)
                    }
                    placeholder="e.g. REG-KA-2026-09"
                  />
                </div>
              </div>
            </div>

            <hr className="border-[#E6DFD1]" />

            {/* Delivery Address */}
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332] mb-4">
                <MapPin className="h-4 w-4 text-[#52B788]" />
                Delivery Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    State <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. Karnataka"
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-red-600">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    District <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Bengaluru Urban"
                  />
                  {errors.district && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.district}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    City / Village <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={cityOrVillage}
                    onChange={(e) => setCityOrVillage(e.target.value)}
                    placeholder="e.g. Bengaluru"
                  />
                  {errors.cityOrVillage && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.cityOrVillage}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    PIN Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 560038"
                    maxLength={6}
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.pincode}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Complete Address <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={completeAddress}
                    onChange={(e) => setCompleteAddress(e.target.value)}
                    placeholder="House/Shop no., Street, Landmark"
                  />
                  {errors.completeAddress && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.completeAddress}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving} className="min-w-[160px]">
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Profile
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Change Password Card */}
          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4"
          >
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332]">
              <Lock className="h-4 w-4 text-[#52B788]" />
              Change Password
            </h2>
            <p className="text-xs text-[#6B7280]">
              Update your account password securely using your current password.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  Current Password
                </label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                />
                {pwErrors.currentPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {pwErrors.currentPassword}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  New Password
                </label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars"
                />
                {pwErrors.newPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {pwErrors.newPassword}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  Confirm New Password
                </label>
                <Input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
                {(pwErrors.confirmPassword || pwErrors.confirmNewPassword) && (
                  <p className="mt-1 text-xs text-red-600">
                    {pwErrors.confirmPassword || pwErrors.confirmNewPassword}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="outline"
                disabled={savingPassword}
              >
                {savingPassword ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Password"
                )}
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export default function BuyerProfilePage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerProfileContent />
    </ProtectedRoute>
  );
}
