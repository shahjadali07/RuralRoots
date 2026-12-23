import React from "react";
import { Bell, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { DashboardNotification } from "@/lib/api/dashboardApi";

export function NotificationsPanel({
  notifications,
}: {
  notifications: DashboardNotification[];
}) {
  return (
    <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-[#1B4332] flex items-center gap-2 text-base">
          <Bell className="h-4 w-4 text-[#52B788]" />
          Notifications
        </h3>
        <span className="text-xs font-medium text-[#6B7280]">
          {notifications.length} update{notifications.length === 1 ? "" : "s"}
        </span>
      </div>

      {notifications.length === 0 ? (
        <p className="text-xs text-[#6B7280] py-3">
          You are all caught up. No new notifications.
        </p>
      ) : (
        <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {notifications.map((n) => {
            const Icon =
              n.type === "success"
                ? CheckCircle2
                : n.type === "warning"
                  ? AlertCircle
                  : Info;
            const iconColor =
              n.type === "success"
                ? "text-[#52B788]"
                : n.type === "warning"
                  ? "text-amber-600"
                  : "text-[#1B4332]";
            return (
              <li
                key={n.id}
                className="rounded-xl bg-[#FAF8F2] border border-[#EFECE3] p-3 flex items-start gap-2.5"
              >
                <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#1B4332]">
                    {n.title}
                  </p>
                  <p className="text-xs text-[#4B5563] mt-0.5">{n.message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
