"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MailCheck,
  KeyRound,
  ArrowRight,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { SupportHelpBox } from "@/components/auth/SupportHelpBox";
import { useAuth } from "@/context/AuthContext";
import {
  ApiClientError,
  authApi,
  getDashboardPathForRole,
} from "@/lib/api/authApi";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState(
    searchParams.get("email") || user?.email || ""
  );
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !/^\d{6}$/.test(otp.trim())) {
      setError("Please enter your email and the 6-digit OTP code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.verifyEmail({
        email: email.trim(),
        otp: otp.trim(),
      });
      setUser(res.user);
      toast({
        title: "Email Verified!",
        description: "Redirecting to your RuralRoots dashboard.",
      });
      router.push(getDashboardPathForRole(res.user.role));
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "OTP verification failed.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    if (!email.trim()) {
      setError("Enter your email address to resend the OTP.");
      return;
    }
    setResending(true);
    try {
      await authApi.resendOtp({ email: email.trim() });
      toast({
        title: "OTP Sent",
        description: "A fresh 6-digit verification code has been issued.",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Could not resend OTP.";
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-md">
      <div className="rounded-3xl bg-white p-7 sm:p-9 border border-[#1B4332]/10 shadow-[0_18px_45px_-18px_rgba(27,67,50,0.18)] space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
            Verify Your Email
          </h1>
          <p className="text-sm text-[#1F2937]/70">
            Enter the 6-digit OTP code sent to your email address.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Email Address
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              6-Digit OTP Code
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
              <Input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                placeholder="123456"
                className="pl-10 tracking-[0.25em] font-mono text-center"
                disabled={submitting}
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Verify Email</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#1B4332]/10">
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332] hover:underline cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{resending ? "Sending..." : "Resend OTP"}</span>
          </button>

          <Link
            href="/login"
            className="text-[#1F2937]/70 hover:text-[#1B4332] hover:underline"
          >
            Back to Sign In
          </Link>
        </div>

        <SupportHelpBox />
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="pt-32 pb-24 text-center text-sm">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}

