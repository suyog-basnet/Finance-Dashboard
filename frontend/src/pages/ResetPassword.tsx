import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { KeyRound } from "lucide-react";
import { OtpInput } from "@/components/OtpInput";
import { authService } from "@/services/authService";

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/\d/, "Password must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const emailFromState = (location.state as { email?: string })?.email ?? "";

  const [email, setEmail] = useState(emailFromState);
  const [otp, setOtp] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    if (!otp) {
      toast.error("Enter the 6-digit code first");
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword(email, otp, values.newPassword);
      toast.success("Password reset! You can now log in.");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Invalid or expired code");
      setOtp(null);
      setResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-2 flex items-center gap-2">
        <KeyRound className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Reset your password</h1>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">Enter the code we emailed you and choose a new password.</p>

      {!emailFromState && (
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="input" type="email" />
        </div>
      )}

      <label className="mb-1 block text-sm font-medium">6-digit code</label>
      <OtpInput onComplete={setOtp} resetKey={resetKey} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">New password</label>
          <input type="password" {...register("newPassword")} className="input" />
          {errors.newPassword && <p className="mt-1 text-xs text-danger">{errors.newPassword.message}</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Confirm new password</label>
          <input type="password" {...register("confirmPassword")} className="input" />
          {errors.confirmPassword && <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>}
        </div>

        <button type="submit" disabled={loading || !otp} className="btn-primary w-full">
          {loading ? "Resetting..." : "Reset password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
