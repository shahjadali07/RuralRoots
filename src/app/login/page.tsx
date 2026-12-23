"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sprout,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Compass,
  Tractor,
  Truck,
  Sparkles,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import {
  ApiClientError,
  authApi,
  getDashboardPathForRole,
} from "@/lib/api/authApi";

const ROLE_HIGHLIGHTS = [
  { icon: Compass, label: "Tourists", desc: "Book stays & workshops" },
  { icon: Tractor, label: "Farmers", desc: "Host village guests" },
  { icon: Truck, label: "Providers", desc: "Transport & guides" },
];

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes("@")) {
      next.email = "Please enter a valid email address.";
    }
    if (!password) {
      next.password = "Password is required.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
      });
      setUser(res.user);
      toast({
        title: `Welcome back, ${res.user.name.split(" ")[0]}!`,
        description: `Signed in as ${res.user.role.replace("_", " ")}.`,
      });
      router.push(getDashboardPathForRole(res.user.role));
    } catch (err) {
      if (
        err instanceof ApiClientError &&
        err.status === 403 &&
        err.errors?.code === "EMAIL_NOT_VERIFIED"
      ) {
        const targetEmail = err.errors.email || email.trim();
        toast({
          title: "Email Verification Required",
          description:
            "Please verify your email with the 6-digit OTP to continue.",
          variant: "error",
        });
        router.push(
          `/verify-email?email=${encodeURIComponent(targetEmail)}`
        );
        return;
      }

      const message =
        err instanceof ApiClientError
          ? err.message
          : "Unable to sign in. Please try again.";
      setServerError(message);
      toast({
        title: "Sign In Failed",
        description: message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl overflow-hidden">
      {/* Subtle Ambient Background Accents */}
      <div className="pointer-events-none absolute -top-10 -left-24 h-80 w-80 rounded-full bg-[#D8F3DC]/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-24 h-80 w-80 rounded-full bg-[#A47148]/15 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[2rem] bg-white border border-[#1B4332]/10 shadow-[0_28px_70px_-22px_rgba(27,67,50,0.24)] grid grid-cols-1 lg:grid-cols-12 min-h-[640px]"
      >
        {/* Left Visual Story Panel */}
        <div className="lg:col-span-5 relative bg-[#1B4332] text-white p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <Image
              src="/images/farm-coorg.jpg"
              alt="Misty coffee and cardamom farmstead in Coorg"
              fill
              priority
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover opacity-40"
            />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B4332] via-[#1B4332]/70 to-[#1B4332]/35" />

          <div className="relative z-10 space-y-5">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#D8F3DC] backdrop-blur-md border border-white/15"
            >
              <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
              <span>RuralRoots Portal</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.5 }}
              className="font-serif text-3xl sm:text-4xl font-bold leading-[1.15]"
            >
              Wake Up to Living Soil, Fresh Harvests & Village Warmth.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-sm text-[#D8F3DC]/85 leading-relaxed"
            >
              One unified sign-in for travelers, farming families, and local
              service partners across Rural India.
            </motion.p>

            {/* Role Pills */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              {ROLE_HIGHLIGHTS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.32 + idx * 0.08, duration: 0.4 }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-2.5 text-center space-y-1"
                  >
                    <Icon className="h-4 w-4 text-[#52B788] mx-auto" />
                    <p className="text-[11px] font-semibold text-white">
                      {item.label}
                    </p>
                    <p className="text-[10px] text-[#D8F3DC]/75 leading-tight">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.45 }}
            className="relative z-10 mt-8 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#52B788]">
              <ShieldCheck className="h-4 w-4" />
              <span>Protected by HTTP-Only JWT Sessions</span>
            </div>
            <p className="text-xs text-[#D8F3DC]/85 leading-relaxed">
              You are automatically routed to your authorized role dashboard
              after signing in.
            </p>
          </motion.div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-14 flex flex-col justify-center bg-gradient-to-br from-white via-white to-[#F8F5EC]/60">
          <div className="max-w-md w-full mx-auto space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.45 }}
              className="space-y-2"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D8F3DC]/70 px-3 py-1 text-[11px] font-semibold text-[#1B4332]">
                <Sparkles className="h-3.5 w-3.5 text-[#52B788]" />
                <span>Welcome back</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
                Sign In to RuralRoots
              </h1>
              <p className="text-sm text-[#1F2937]/70">
                Enter your registered email and password to continue your journey.
              </p>
            </motion.div>

            <AnimatePresence mode="wait">
              {serverError && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800"
                >
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-600" />
                  <span>{serverError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleLogin} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50 group-focus-within:text-[#1B4332] transition-colors" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.in"
                    className="pl-10 h-12 rounded-2xl bg-[#F8F5EC]/60 border-[#1B4332]/15 focus:bg-white transition-colors"
                    disabled={submitting}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#1B4332] hover:text-[#52B788] transition-colors"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50 group-focus-within:text-[#1B4332] transition-colors" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 pr-11 h-12 rounded-2xl bg-[#F8F5EC]/60 border-[#1B4332]/15 focus:bg-white transition-colors"
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1B4332]/50 hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600 mt-1">{errors.password}</p>
                )}
              </div>

              <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-12 rounded-2xl text-base shadow-md"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </motion.div>
            </form>

            <div className="pt-2 border-t border-[#1B4332]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#1F2937]/70">
              <span>New to RuralRoots?</span>
              <Link
                href="/register"
                className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:text-[#52B788] transition-colors"
              >
                <span>Create an account</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
