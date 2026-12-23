"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sprout,
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  Compass,
  Tractor,
  Truck,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ApiClientError, authApi } from "@/lib/api/authApi";
import { cn } from "@/lib/utils";

type PublicRole = "tourist" | "farmer" | "service_provider";

const ROLE_OPTIONS: {
  id: PublicRole;
  label: string;
  subtitle: string;
  icon: React.ElementType;
}[] = [
  {
    id: "tourist",
    label: "Tourist",
    subtitle: "Explore stays",
    icon: Compass,
  },
  {
    id: "farmer",
    label: "Farmer / Host",
    subtitle: "Host travelers",
    icon: Tractor,
  },
  {
    id: "service_provider",
    label: "Service Provider",
    subtitle: "Transport & guides",
    icon: Truck,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [role, setRole] = useState<PublicRole>("tourist");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Full name must be at least 2 characters.";
    if (!email.trim() || !email.includes("@"))
      next.email = "Enter a valid email address.";
    if (phone.trim().length < 7)
      next.phone = "Enter a valid phone number.";
    if (password.length < 8)
      next.password = "Password must be at least 8 characters.";
    if (password !== confirmPassword)
      next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        confirmPassword,
        role,
      });

      toast({
        title: "Account Created!",
        description: "Please verify your email with the 6-digit OTP.",
      });

      const params = new URLSearchParams({ email: res.user.email });
      router.push(`/verify-email?${params.toString()}`);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Registration failed. Please try again.";
      setServerError(message);
      if (err instanceof ApiClientError && err.errors) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      toast({
        title: "Registration Error",
        description: message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-16 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl">
      <div className="overflow-hidden rounded-[2rem] bg-white border border-[#1B4332]/10 shadow-[0_24px_60px_-20px_rgba(27,67,50,0.2)] grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* Left Visual Story Panel */}
        <div className="lg:col-span-5 relative bg-[#1B4332] text-white p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
          <Image
            src="/images/farm-himachal.jpg"
            alt="Himalayan apple orchard farmstay"
            fill
            priority
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B4332] via-[#1B4332]/70 to-[#1B4332]/40" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#D8F3DC] backdrop-blur-sm">
              <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
              <span>Join RuralRoots</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
              Discover Rural India. Support Local Farmers.
            </h2>
            <p className="text-sm text-[#D8F3DC]/85 leading-relaxed">
              Register as a Tourist, Farmer Host, or Service Provider with
              secure OTP verification and role-based dashboards.
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-8">
            {[
              "Verified family farms & eco-certified stays",
              "Direct community payouts with transparent pricing",
              "Role-protected dashboards & instant booking tools",
            ].map((point) => (
              <div
                key={point}
                className="flex items-start gap-2.5 text-xs text-[#D8F3DC]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#52B788] shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-lg w-full mx-auto space-y-5">
            <div className="space-y-1.5">
              <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
                Create Your Account
              </h1>
              <p className="text-sm text-[#1F2937]/70">
                Choose your account type to get started.
              </p>
            </div>

            {/* Role Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ROLE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer",
                      active
                        ? "border-[#1B4332] bg-[#D8F3DC]/50 text-[#1B4332] shadow-xs"
                        : "border-[#1B4332]/15 hover:bg-[#F8F5EC]"
                    )}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#1B4332] shadow-xs">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#1F2937]/65 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {serverError && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-600" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleRegister} noValidate className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Deshmukh"
                    className="pl-10"
                    disabled={submitting}
                  />
                </div>
                {errors.name && (
                  <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.in"
                      className="pl-10"
                      disabled={submitting}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98450 32109"
                      className="pl-10"
                      disabled={submitting}
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-xs text-red-600 mt-1">{errors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="pl-10"
                      disabled={submitting}
                    />
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="pl-10"
                      disabled={submitting}
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full mt-1"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-[#1F2937]/70">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#1B4332] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
