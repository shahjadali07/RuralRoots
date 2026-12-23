export type BackendUserRole =
  | "admin"
  | "tourist"
  | "farmer"
  | "service_provider";

export type AccountStatus = "active" | "inactive" | "suspended";

export interface AuthenticatedUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: BackendUserRole;
  isVerified: boolean;
  accountStatus: AccountStatus;
  profileImage?: string;
  location?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  errors?: Record<string, string>;
  user?: AuthenticatedUser;
  devOtp?: string;
  devResetToken?: string;
  data?: T;
}

export class ApiClientError extends Error {
  status: number;
  errors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const rawText = await res.text();
  let payload: {
    success?: boolean;
    message?: string;
    errors?: Record<string, string>;
  } | null = null;

  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const fallbackMessage =
      res.status >= 500
        ? `Authentication server is unreachable (HTTP ${res.status}). Make sure the backend server is running on port 5000.`
        : `Request failed with status ${res.status}.`;
    throw new ApiClientError(
      payload?.message || fallbackMessage,
      res.status,
      payload?.errors
    );
  }

  if (!payload) {
    throw new ApiClientError(
      "Received an invalid non-JSON response from the server.",
      res.status
    );
  }

  return payload as T;
}

export function getDashboardPathForRole(role: BackendUserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "farmer":
      return "/dashboard/farmer";
    case "service_provider":
      return "/dashboard/service-provider";
    case "tourist":
    default:
      return "/dashboard/tourist";
  }
}

export const authApi = {
  register(body: {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
    role: "tourist" | "farmer" | "service_provider";
    location?: string;
  }) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
      devOtp?: string;
    }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  login(body: { email: string; password: string }) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
    }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  logout() {
    return apiFetch<{ success: boolean; message: string }>(
      "/api/auth/logout",
      { method: "POST" }
    );
  },

  verifyEmail(body: { email: string; otp: string }) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
    }>("/api/auth/verify-email", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  resendOtp(body: { email: string }) {
    return apiFetch<{
      success: boolean;
      message: string;
      devOtp?: string;
    }>("/api/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  forgotPassword(body: { email: string }) {
    return apiFetch<{
      success: boolean;
      message: string;
      devResetToken?: string;
    }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  resetPassword(body: {
    token: string;
    password: string;
    confirmPassword: string;
  }) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
    }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  getMe() {
    return apiFetch<{ success: boolean; user: AuthenticatedUser }>(
      "/api/auth/me"
    );
  },

  getProfile() {
    return apiFetch<{ success: boolean; user: AuthenticatedUser }>(
      "/api/users/profile"
    );
  },

  updateProfile(body: {
    name?: string;
    phone?: string;
    location?: string;
    bio?: string;
    profileImage?: string;
  }) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
    }>("/api/users/profile", {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  getRoleDashboard(role: "tourist" | "farmer" | "service-provider") {
    return apiFetch<{
      success: boolean;
      user: AuthenticatedUser;
      dashboard: {
        portal: string;
        permissions: string[];
        summary: Record<string, number>;
      };
    }>(`/api/users/dashboard/${role}`);
  },

  adminGetUsers(params?: {
    role?: string;
    status?: string;
    search?: string;
  }) {
    const query = new URLSearchParams();
    if (params?.role && params.role !== "all") query.set("role", params.role);
    if (params?.status && params.status !== "all")
      query.set("status", params.status);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return apiFetch<{
      success: boolean;
      users: AuthenticatedUser[];
      stats: {
        totalUsers: number;
        byRole: Record<BackendUserRole, number>;
        byStatus: Record<AccountStatus, number>;
      };
    }>(`/api/admin/users${qs ? `?${qs}` : ""}`);
  },

  adminUpdateUserStatus(id: string, accountStatus: AccountStatus) {
    return apiFetch<{
      success: boolean;
      message: string;
      user: AuthenticatedUser;
    }>(`/api/admin/users/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ accountStatus }),
    });
  },
};

