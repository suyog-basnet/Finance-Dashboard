import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { ShieldCheck } from "lucide-react";
import { OtpInput } from "@/components/OtpInput";
import { authService } from "@/services/authService";

export default function VerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const emailFromState = (location.state as { email?: string })?.email ?? "";

  const [email, setEmail] = useState(emailFromState);
  const [loading, setLoading] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  const verify = async (code: string) => {
    setLoading(true);
    try {
      await authService.verifyOtp(email, code);
      toast.success("Email verified! You can now log in.");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? "Invalid or expired code");
      setResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!email) {
      toast.error("Enter your email first");
      return;
    }
    try {
      await authService.resendOtp(email);
      toast.success("A new code has been sent");
      setResendCooldown(30);
      const interval = setInterval(() => {
        setResendCooldown((s) => {
          if (s <= 1) {
            clearInterval(interval);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } catch {
      toast.error("Couldn't resend the code. Try again shortly.");
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-2 flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Verify your email</h1>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">
        Enter the 6-digit code we sent to your email. It expires in 5 minutes.
      </p>

      {!emailFromState && (
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="input" type="email" />
        </div>
      )}

      <OtpInput onComplete={verify} disabled={loading} resetKey={resetKey} />

      <button
        onClick={resend}
        disabled={resendCooldown > 0}
        className="mt-4 text-center text-sm font-medium text-primary hover:underline disabled:pointer-events-none disabled:text-muted-foreground"
      >
        {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend code"}
      </button>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
