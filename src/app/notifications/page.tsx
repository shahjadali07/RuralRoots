"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPathForRole } from "@/lib/api/authApi";
import { useToast } from "@/components/ui/toast";
import {
  NotificationRecord,
  reviewNotificationApi,
} from "@/lib/api/reviewNotificationApi";

function NotificationsCenterContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    reviewNotificationApi
      .getNotifications(filter)
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load notifications",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, toast]);

  const handleMarkRead = async (id: string) => {
    try {
      const res = await reviewNotificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(res.unreadCount);
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleMarkAll = async () => {
    try {
      await reviewNotificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast({ title: "All notifications marked as read", variant: "success" });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await reviewNotificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(res.unreadCount);
      toast({ title: "Notification deleted", variant: "info" });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const backHref = user ? getDashboardPathForRole(user.role) : "/";

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]/75 hover:text-[#1B4332] mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
              Notification Center
            </h1>
            <p className="text-sm text-[#6B7280]">
              Real-time alerts for bookings, reviews, and platform updates.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button type="button" size="sm" onClick={handleMarkAll}>
              <CheckCheck className="h-4 w-4 mr-1.5" />
              Mark All Read ({unreadCount})
            </Button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: "All" },
              { key: "unread", label: "Unread" },
              { key: "read", label: "Read" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium border ${
                filter === tab.key
                  ? "bg-[#1B4332] text-white border-[#1B4332]"
                  : "bg-white text-[#1F2937] border-[#D8D0C0]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You have no notifications matching this filter."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`rounded-2xl border p-4 sm:p-5 flex items-start justify-between gap-4 ${
                  n.isRead
                    ? "border-[#E6DFD1] bg-white"
                    : "border-[#52B788]/50 bg-[#D8F3DC]/25"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="cream" className="text-[10px] uppercase">
                      {n.type}
                    </Badge>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#52B788]" />
                    )}
                    <span className="text-xs text-[#6B7280]">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-[#1B4332]">
                    {n.title}
                  </h3>
                  <p className="text-xs text-[#4B5563]">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkRead(n._id)}
                      className="h-8 text-xs"
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Read
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(n._id)}
                    className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "farmer", "tourist", "service_provider"]}>
      <NotificationsCenterContent />
    </ProtectedRoute>
  );
}
