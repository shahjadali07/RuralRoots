"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { SupportHelpBox } from "@/components/auth/SupportHelpBox";
import { ApiClientError, authApi } from "@/lib/api/authApi";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setSent(true);
      toast({
        title: "Reset Instructions Sent",
        description: "Check your email for the password reset link.",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Unable to process request.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-md">
      <div className="rounded-3xl bg-white p-7 sm:p-9 border border-[#1B4332]/10 shadow-[0_18px_45px_-18px_rgba(27,67,50,0.18)] space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
            <Mail className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
            Forgot Password
          </h1>
          <p className="text-sm text-[#1F2937]/70">
            Enter your registered email and we&apos;ll send a reset link.
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#D8F3DC]/50 border border-[#52B788]/40 p-5 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-[#1B4332] mx-auto" />
              <p className="text-sm font-semibold text-[#1B4332]">
                Reset instructions issued for {email}
              </p>
              <p className="text-xs text-[#1F2937]/75">
                If an account exists with this email, please check your inbox
                (and spam folder) for password reset instructions.
              </p>
            </div>

            <SupportHelpBox />

            <Button asChild variant="outline" className="w-full">
              <Link href="/login">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Sign In</span>
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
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
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

