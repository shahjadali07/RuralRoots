"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { io } from "socket.io-client";
import {
  NotificationRecord,
  reviewNotificationApi,
} from "@/lib/api/reviewNotificationApi";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function NotificationBell({
  transparentHero = false,
}: {
  transparentHero?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    reviewNotificationApi
      .getNotifications("all")
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications.slice(0, 8));
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {});

    const socketUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5000";
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socket.on("notification:new", (incoming: NotificationRecord) => {
      if (!active) return;
      setNotifications((prev) => [incoming, ...prev].slice(0, 8));
      setUnreadCount((c) => c + 1);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  if (!user) return null;

  const handleMarkRead = async (id: string) => {
    try {
      const res = await reviewNotificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await reviewNotificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await reviewNotificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className={cn(
          "relative flex h-10 w-10 items-center justify-center rounded-full transition-colors",
          transparentHero
            ? "text-white hover:bg-white/15"
            : "text-[#1B4332] hover:bg-[#D8F3DC]/60"
        )}
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E6DFD1] bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F3EFE4] bg-[#FAF8F2]">
            <span className="text-sm font-semibold text-[#1B4332]">
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#52B788] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F3EFE4]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#6B7280]">
                No notifications yet.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={cn(
                    "p-3.5 flex items-start justify-between gap-2.5 text-xs",
                    !n.isRead && "bg-[#D8F3DC]/25"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#1B4332]">{n.title}</p>
                    <p className="text-[#4B5563] mt-0.5">{n.message}</p>
                    <p className="text-[10px] text-[#9CA3AF] mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n._id)}
                        title="Mark as read"
                        className="p-1 text-[#52B788] hover:bg-[#D8F3DC]/50 rounded"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(n._id)}
                      title="Delete"
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block text-center py-2.5 text-xs font-semibold text-[#1B4332] bg-[#FAF8F2] border-t border-[#F3EFE4] hover:bg-[#EFECE3]"
          >
            Open Notification Center →
          </Link>
        </div>
      )}
    </div>
  );
}
