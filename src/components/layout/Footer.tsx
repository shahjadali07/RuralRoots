"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mail,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { AnimatedLogo } from "@/components/common/AnimatedLogo";

export function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const isDashboardRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/farmer") ||
    pathname.startsWith("/buyer") ||
    pathname.startsWith("/host/");

  if (isDashboardRoute) {
    return null;
  }

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="bg-[#1B4332] text-[#F8F5EC]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 pb-12 border-b border-white/15">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-4 space-y-5">
            <AnimatedLogo variant="footer" />
            <p className="text-sm leading-relaxed text-[#D8F3DC]/85 max-w-sm">
              Connecting mindful travelers with India&apos;s farming families,
              heritage villages, and regenerative countryside stays. Travel slowly,
              eat locally, and uplift rural communities.
            </p>

            {/* Newsletter */}
            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D8F3DC] mb-2.5">
                Seasonal Harvest Letters
              </p>
              {subscribed ? (
                <div className="flex items-center gap-2 rounded-2xl bg-[#52B788]/20 border border-[#52B788]/40 px-4 py-3 text-sm text-[#D8F3DC]">
                  <CheckCircle2 className="h-4 w-4 text-[#52B788] shrink-0" />
                  <span>Thank you! Seasonal village stories will arrive soon.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your email address"
                      className="h-11 w-full rounded-full bg-white/10 border border-white/20 pl-10 pr-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#52B788]"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#52B788] text-[#1B4332] hover:bg-[#67c799] transition-colors cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h4 className="font-serif text-base font-semibold text-white mb-4">
                Explore
              </h4>
              <ul className="space-y-3 text-sm text-[#D8F3DC]/80">
                <li>
                  <Link href="/farms" className="hover:text-white transition-colors">
                    Explore Farm Stays
                  </Link>
                </li>
                <li>
                  <Link href="/experiences" className="hover:text-white transition-colors">
                    Rural Experiences
                  </Link>
                </li>
                <li>
                  <Link href="/destinations" className="hover:text-white transition-colors">
                    Featured Destinations
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-white transition-colors">
                    Our Sustainability Ethos
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-serif text-base font-semibold text-white mb-4">
                Village Activities
              </h4>
              <ul className="space-y-3 text-sm text-[#D8F3DC]/80">
                <li>
                  <Link
                    href="/experiences?category=Farming+Experiences"
                    className="hover:text-white transition-colors"
                  >
                    Organic Farming
                  </Link>
                </li>
                <li>
                  <Link
                    href="/experiences?category=Traditional+Food"
                    className="hover:text-white transition-colors"
                  >
                    Village Cooking
                  </Link>
                </li>
                <li>
                  <Link
                    href="/experiences?category=Cultural+Experiences"
                    className="hover:text-white transition-colors"
                  >
                    Pottery Workshops
                  </Link>
                </li>
                <li>
                  <Link
                    href="/experiences?category=Nature+and+Wildlife"
                    className="hover:text-white transition-colors"
                  >
                    Guided Nature Walks
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h4 className="font-serif text-base font-semibold text-white mb-4">
                Farmers & Support
              </h4>
              <ul className="space-y-3 text-sm text-[#D8F3DC]/80">
                <li>
                  <Link href="/dashboard" className="hover:text-white transition-colors">
                    Tourist Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/host/dashboard" className="hover:text-white transition-colors">
                    Farmer Host Portal
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-white transition-colors">
                    Admin Console
                  </Link>
                </li>
                <li>
                  <Link href="/host" className="hover:text-white transition-colors">
                    Become a Host
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-white transition-colors">
                    Create Account
                  </Link>
                </li>
                <li className="flex items-start gap-2 pt-1 text-xs text-[#D8F3DC]/70">
                  <MapPin className="h-4 w-4 shrink-0 text-[#52B788] mt-0.5" />
                  <span>Indiranagar, Bengaluru · Supporting 60+ Villages</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D8F3DC]/70">
          <p>© 2026 RuralRoots Agri-Tourism. Crafted for slow, regenerative travel.</p>
          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#D8F3DC] hover:bg-[#52B788] hover:text-[#1B4332] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#D8F3DC] hover:bg-[#52B788] hover:text-[#1B4332] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#D8F3DC] hover:bg-[#52B788] hover:text-[#1B4332] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                <path d="m10 15 5-3-5-3v6Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
