"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  Heart,
  LayoutDashboard,
  LogOut,
  User,
  ChevronDown,
  Sparkles,
  Compass,
  ShoppingCart,
  Bell,
} from "lucide-react";
import { AnimatedLogo } from "@/components/common/AnimatedLogo";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useBookingStore } from "@/store/useBookingStore";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPathForRole } from "@/lib/api/authApi";
import { useToast } from "@/components/ui/toast";

const PRIMARY_LINKS = [
  { label: "Explore", href: "/explore" },
  { label: "Farm Stays", href: "/farms" },
  { label: "Farm Market", href: "/explore-farms" },
  { label: "Artisan & Crafts", href: "/handloom-artisans" },
  { label: "Experiences", href: "/experiences" },
  { label: "Trip Planner", href: "/trip-planner" },
  { label: "Destinations", href: "/destinations" },
];

const MORE_LINKS = [
  { label: "Produce Marketplace", href: "/products" },
  { label: "AI Recommendations", href: "/recommendations" },
  { label: "Popular Farm Stays", href: "/popular-farm-stays" },
  { label: "About RuralRoots", href: "/about" },
];

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const moreRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const savedCount = useBookingStore((state) => state.savedFarmIds.length);
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const activeUser = mounted ? user : null;
  const activeSavedCount = mounted ? savedCount : 0;
  const dashboardHref = activeUser ? getDashboardPathForRole(activeUser.role) : "/login";

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    setAccountOpen(false);
    toast({
      title: "Signed Out",
      description: "Your session has been ended securely.",
      variant: "info",
    });
    router.push("/login");
  };

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (
        accountRef.current &&
        !accountRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const transparentHero = isHome && !scrolled && !mobileOpen;

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "RR";

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-40 transition-all duration-300",
        transparentHero
          ? "bg-gradient-to-b from-[#0F291E]/75 via-[#1B4332]/35 to-transparent py-4"
          : "bg-[#F8F5EC]/92 backdrop-blur-xl border-b border-[#1B4332]/10 shadow-[0_4px_24px_-12px_rgba(27,67,50,0.12)] py-2.5"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo */}
        <AnimatedLogo variant="navbar" transparentHero={transparentHero} />

        {/* Center: Clean Borderless Editorial Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {PRIMARY_LINKS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-2 text-[13.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0.5 after:h-[2px] after:rounded-full after:transition-transform after:duration-200 after:origin-center",
                  transparentHero
                    ? active
                      ? "text-white font-semibold after:bg-[#52B788] after:scale-x-100"
                      : "text-white/85 hover:text-white after:bg-white/70 after:scale-x-0 hover:after:scale-x-100"
                    : active
                      ? "text-[#1B4332] font-semibold after:bg-[#1B4332] after:scale-x-100"
                      : "text-[#1F2937]/75 hover:text-[#1B4332] after:bg-[#52B788] after:scale-x-0 hover:after:scale-x-100"
                )}
              >
                {item.label}
              </Link>
            );
          })}

          {/* More Dropdown */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 py-2 text-[13.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-200",
                transparentHero
                  ? "text-white/85 hover:text-white"
                  : moreOpen
                    ? "text-[#1B4332] font-semibold"
                    : "text-[#1F2937]/75 hover:text-[#1B4332]"
              )}
            >
              <span>More</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  moreOpen && "rotate-180"
                )}
              />
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-2.5 w-52 rounded-2xl border border-[#E6DFD1] bg-white p-1.5 shadow-xl z-50">
                {MORE_LINKS.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "block rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                      pathname.startsWith(m.href)
                        ? "bg-[#D8F3DC]/60 text-[#1B4332] font-semibold"
                        : "text-[#1F2937] hover:bg-[#FAF8F2]"
                    )}
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Actions & Account Menu */}
        <div className="hidden lg:flex items-center gap-2">
          <Link
            href="/farms?saved=true"
            title="Saved Farm Stays"
            aria-label="Saved Farm Stays"
            className={cn(
              "relative flex h-9.5 w-9.5 items-center justify-center rounded-full transition-colors",
              transparentHero
                ? "text-white hover:bg-white/15"
                : "text-[#1B4332] hover:bg-[#D8F3DC]/60"
            )}
          >
            <Heart className="h-4.5 w-4.5" />
            {activeSavedCount > 0 && (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#52B788] px-1 text-[10px] font-bold text-white">
                {activeSavedCount}
              </span>
            )}
          </Link>

          {activeUser ? (
            <>
              <NotificationBell transparentHero={transparentHero} />

              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-label="Account menu"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full pl-3 pr-1.5 py-1 border transition-all",
                    transparentHero
                      ? "bg-white/15 border-white/25 text-white hover:bg-white/25 backdrop-blur-md"
                      : "bg-white border-[#D8D0C0] text-[#1B4332] hover:shadow-sm"
                  )}
                >
                  <Menu className="h-4 w-4" />
                  <span className="text-xs font-semibold max-w-[90px] truncate">
                    {activeUser.name.split(" ")[0]}
                  </span>
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold",
                      transparentHero
                        ? "bg-[#52B788] text-white"
                        : "bg-[#1B4332] text-white"
                    )}
                  >
                    {initials}
                  </span>
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-[#E6DFD1] bg-white p-2 shadow-xl z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-[#F3EFE4]">
                      <p className="text-xs font-bold text-[#1B4332] truncate">
                        {activeUser.name}
                      </p>
                      <p className="text-[11px] text-[#6B7280] truncate">
                        {activeUser.email}
                      </p>
                      <span className="inline-block mt-1 rounded-full bg-[#D8F3DC] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#1B4332]">
                        {activeUser.role.replace("_", " ")}
                      </span>
                    </div>

                    <Link
                      href={dashboardHref}
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F2]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#52B788]" />
                      Dashboard
                    </Link>

                    {activeUser.role === "tourist" && (
                      <>
                        <Link
                          href="/my-trips"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F2]"
                        >
                          <Compass className="h-4 w-4 text-[#52B788]" />
                          My Saved Trips
                        </Link>
                        <Link
                          href="/buyer/cart"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F2]"
                        >
                          <ShoppingCart className="h-4 w-4 text-[#52B788]" />
                          Shopping Cart
                        </Link>
                      </>
                    )}

                    <Link
                      href="/notifications"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F2]"
                    >
                      <Bell className="h-4 w-4 text-[#52B788]" />
                      Notifications
                    </Link>

                    <Link
                      href="/profile"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F2]"
                    >
                      <User className="h-4 w-4 text-[#52B788]" />
                      Account Profile
                    </Link>

                    <div className="pt-1 border-t border-[#F3EFE4]">
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={cn(
                  "px-4 py-2 rounded-full text-[13px] font-semibold transition-colors",
                  transparentHero
                    ? "text-white hover:bg-white/15"
                    : "text-[#1B4332] hover:bg-[#D8F3DC]/50"
                )}
              >
                Log in
              </Link>

              <Button
                asChild
                variant={transparentHero ? "accent" : "default"}
                size="sm"
                className={cn(
                  "rounded-full px-5 h-9 text-[13px] font-semibold shadow-xs",
                  transparentHero &&
                    "bg-[#52B788] hover:bg-[#419d72] text-white"
                )}
              >
                <Link href="/register">Get Started</Link>
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="lg:hidden flex items-center gap-2">
          {activeUser && <NotificationBell transparentHero={transparentHero} />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
              transparentHero
                ? "bg-white/15 text-white border border-white/25"
                : "bg-white text-[#1B4332] border border-[#1B4332]/15"
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1B4332]/10 bg-[#F8F5EC] px-4 py-5 shadow-lg max-h-[80vh] overflow-y-auto">
          <nav className="flex flex-col gap-1">
            {[...PRIMARY_LINKS, ...MORE_LINKS].map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors",
                    active
                      ? "bg-[#D8F3DC] text-[#1B4332] font-semibold"
                      : "text-[#1F2937] hover:bg-white"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 pt-4 border-t border-[#1B4332]/10 flex flex-col gap-2">
            {user ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="w-full justify-center"
                >
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                  >
                    My Dashboard
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="w-full justify-center"
                >
                  <Link href="/profile" onClick={() => setMobileOpen(false)}>
                    Account Profile
                  </Link>
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full justify-center"
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="w-full justify-center"
                >
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    Log in
                  </Link>
                </Button>
                <Button asChild className="w-full justify-center">
                  <Link href="/register" onClick={() => setMobileOpen(false)}>
                    <Sparkles className="h-4 w-4 mr-1.5" />
                    Get Started
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
