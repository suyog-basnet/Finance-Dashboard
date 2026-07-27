import { api } from "./api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  profilePictureUrl?: string;
  isEmailVerified: boolean;
  createdAt: string;
}

export const authService = {
  register: (name: string, email: string, password: string) =>
    api.post("/auth/register", { name, email, password }),

  verifyOtp: (email: string, otp: string) => api.post("/auth/verify-otp", { email, otp }),

  resendOtp: (email: string) => api.post("/auth/resend-otp", { email }),

  login: (email: string, password: string) =>
    api.post<{ accessToken: string; refreshToken: string }>("/auth/login", { email, password }),

  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),

  resetPassword: (email: string, otp: string, newPassword: string) =>
    api.post("/auth/reset-password", { email, otp, newPassword }),

  logout: (refreshToken: string) => api.post("/auth/logout", { refreshToken }),

  getMe: () => api.get<{ user: AuthUser }>("/users/me"),
};
