import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, User, Building2 } from "lucide-react";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    businessName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const { registerClient } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Registration failed",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }
    if (!agreed) {
      toast({
        title: "Terms required",
        description: "Please agree to the Terms of Service and Privacy Policy.",
        variant: "destructive",
      });
      return;
    }

    const nameParts = formData.fullName.trim().split(/\s+/);
    if (nameParts.length < 2) {
      toast({
        title: "Full name required",
        description: "Please enter your first and last name.",
        variant: "destructive",
      });
      return;
    }
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(" ");

    try {
      await registerClient.mutateAsync({
        email: formData.email,
        password: formData.password,
        firstName,
        lastName,
        businessName: formData.businessName,
      });

      toast({ title: "Account created!", description: "Welcome to FlyerFi." });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({ title: "Registration failed", description: error.message, variant: "destructive" });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const inputClass =
    "w-full h-[52px] rounded-[12px] border border-[#1e293b] bg-[rgba(7,10,20,0.6)] px-4 text-[16px] text-white placeholder:text-[#475569] focus:outline-none focus:border-[#3b82f6]/50";

  return (
    <div className="min-h-screen bg-[#060810] flex items-center justify-center px-5 py-16 relative overflow-hidden font-sans">
      <div className="pointer-events-none absolute -right-36 -top-36 size-[480px] rounded-full bg-[#3b82f6]/10 blur-[45px]" />
      <div className="pointer-events-none absolute -left-24 -bottom-24 size-[380px] rounded-full bg-[#9333ea]/10 blur-[45px]" />

      <div className="relative w-full max-w-[430px] rounded-[20px] border border-[#3b82f6]/20 bg-[rgba(10,14,26,0.88)] backdrop-blur-[16px] shadow-[0px_32px_80px_0px_rgba(0,0,0,0.7),0px_0px_60px_0px_rgba(59,130,246,0.07)] px-6 md:px-8 py-10">
        <div className="flex flex-col items-center gap-4 pb-6">
          <Link href="/" className="block" data-testid="link-auth-logo">
            <span className="relative block h-[37px] w-[142px]">
              <img src="/assets/figma/nav-imgGroup.svg" alt="" className="absolute left-[2.78%] right-[19.65%] top-0 bottom-0" />
              <img src="/assets/figma/nav-imgGroup1.svg" alt="FlyerFi" className="absolute inset-x-0 top-[15.39%] bottom-0" />
            </span>
          </Link>
          <div className="flex flex-col items-center gap-1">
            <h1 className="font-black text-[#f8fafc] text-[26px] tracking-[-1px]" data-testid="text-register-title">
              Create your account
            </h1>
            <p className="text-[#64748b] text-[14px]">Join FlyerFi and start reaching local homes.</p>
          </div>
        </div>

        <form onSubmit={handleRegister} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 pt-2">
            <label htmlFor="fullName" className="text-[#cbd5e1] text-[14px] font-medium">
              Full name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-[#475569]" aria-hidden="true" />
              <input
                id="fullName"
                required
                placeholder="Jane Smith"
                value={formData.fullName}
                onChange={handleChange}
                className={`${inputClass} pl-[41px]`}
                data-testid="input-full-name"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <label htmlFor="businessName" className="text-[#cbd5e1] text-[14px] font-medium">
              Business name
            </label>
            <div className="relative">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-[#475569]" aria-hidden="true" />
              <input
                id="businessName"
                required
                placeholder="Your business"
                value={formData.businessName}
                onChange={handleChange}
                className={`${inputClass} pl-[41px]`}
                data-testid="input-business-name"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label htmlFor="email" className="text-[#cbd5e1] text-[14px] font-medium">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              className={inputClass}
              data-testid="input-email"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label htmlFor="password" className="text-[#cbd5e1] text-[14px] font-medium">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="Create password"
                value={formData.password}
                onChange={handleChange}
                className={`${inputClass} pr-[57px]`}
                data-testid="input-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 h-[52px] w-[52px] flex items-center justify-center text-[#475569] hover:text-white transition-colors"
                data-testid="button-toggle-password"
              >
                {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
            {formData.password.length > 0 && formData.password.length < 6 && (
              <p className="text-xs text-red-400">Minimum 6 characters ({formData.password.length}/6)</p>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label htmlFor="confirmPassword" className="text-[#cbd5e1] text-[14px] font-medium">
              Confirm password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                required
                placeholder="Re-Enter password"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`${inputClass} pr-[57px]`}
                data-testid="input-confirm-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 h-[52px] w-[52px] flex items-center justify-center text-[#475569] hover:text-white transition-colors"
                data-testid="button-toggle-confirm-password"
              >
                {showConfirm ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2.5 pb-3 pt-2 text-[14px] text-[#64748b] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 size-4 rounded border-[#3b82f6]/30 bg-transparent accent-[#3b82f6]"
              data-testid="checkbox-terms"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="text-[#3b82f6] underline" data-testid="link-terms">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-[#3b82f6] underline" data-testid="link-privacy">
                Privacy Policy
              </Link>
            </span>
          </label>

          <button
            type="submit"
            disabled={registerClient.isPending}
            className="flex h-[54px] w-full items-center justify-center rounded-[16px] font-semibold text-[16px] text-white shadow-[0px_0px_24px_0px_rgba(59,130,246,0.45),0px_4px_16px_0px_rgba(0,212,255,0.2)] disabled:opacity-60"
            style={{ backgroundImage: "linear-gradient(148deg, rgb(59,130,246) 0%, rgb(0,157,255) 100%)" }}
            data-testid="button-create-account"
          >
            {registerClient.isPending ? "Creating Account..." : "Create Account"}
          </button>

          <p className="pt-2 text-center text-[14px] text-[#475569]">
            Already have an account?{" "}
            <Link href="/login" className="text-[#3b82f6] font-medium hover:underline" data-testid="link-login">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
