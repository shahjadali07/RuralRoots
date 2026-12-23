"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Save,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import {
  ApiClientError,
  authApi,
  getDashboardPathForRole,
} from "@/lib/api/authApi";

function ProfileContent() {
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [location, setLocation] = useState(user?.location || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    authApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setName(res.user.name);
        setPhone(res.user.phone);
        setLocation(res.user.location || "");
        setBio(res.user.bio || "");
      })
      .catch(() => {
        // Handled by ProtectedRoute if session expired
      });
    return () => {
      active = false;
    };
  }, [setUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast({
        title: "Invalid Name",
        description: "Name must be at least 2 characters.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        location: location.trim(),
        bio: bio.trim(),
      });
      setUser(res.user);
      toast({
        title: "Profile Updated",
        description: "Your account details have been saved to MongoDB.",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Failed to update profile.";
      toast({
        title: "Update Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
            Account Profile
          </h1>
          <p className="text-sm text-[#1F2937]/70 mt-1">
            Manage your personal information and verification status.
          </p>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link href={getDashboardPathForRole(user.role)}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </Button>
      </div>

      {/* Status Card */}
      <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1B4332] text-[#D8F3DC] font-serif text-xl font-bold">
            {user.name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-lg text-[#1B4332]">{user.name}</p>
              <Badge variant="cream" className="capitalize">
                {user.role.replace("_", " ")}
              </Badge>
            </div>
            <p className="text-xs text-[#1F2937]/65 mt-0.5">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.isVerified ? (
            <Badge className="bg-[#D8F3DC] text-[#1B4332]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Email Verified
            </Badge>
          ) : (
            <Button asChild size="sm" variant="accent">
              <Link href={`/verify-email?email=${encodeURIComponent(user.email)}`}>
                <AlertCircle className="h-3.5 w-3.5" />
                Verify Email OTP
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-10"
                disabled={saving}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/40" />
              <Input
                value={user.email}
                disabled
                className="pl-10 opacity-70 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="pl-10"
                disabled={saving}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              City / Village
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Madikeri, Coorg"
                className="pl-10"
                disabled={saving}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
            About / Bio
          </label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell the RuralRoots community about yourself..."
            className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
            disabled={saving}
          />
        </div>

        <Button type="submit" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving Changes...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Save Profile</span>
            </>
          )}
        </Button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

