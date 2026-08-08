import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = await login.mutateAsync({ email, password });
      toast({ title: "Welcome back!", description: "Successfully signed in." });

      const dest =
        user.role === "admin" ? "/admin" : user.role === "contractor" ? "/app/jobs" : "/dashboard";

      // Full page navigation guarantees the fresh session cookie is sent on the next request
      window.location.assign(dest);
    } catch (error: any) {
      toast({ title: "Login failed", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-[#060810] flex items-center justify-center px-5 py-16 relative overflow-hidden font-sans">
      {/* ambient gradient glows */}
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
            <h1 className="font-black text-[#f8fafc] text-[26px] tracking-[-1px]" data-testid="text-login-title">
              Welcome back.
            </h1>
            <p className="text-[#64748b] text-[14px]">Sign in to your account</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-6 pt-2">
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-[7px]">
              <label htmlFor="email" className="text-[#cbd5e1] text-[14px] font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[9px] border border-[#3b82f6]/[0.18] bg-[rgba(15,23,42,0.55)] px-[15px] py-[13px] text-[14px] text-white placeholder:text-[#334155] focus:outline-none focus:border-[#3b82f6]/50"
                data-testid="input-email"
              />
            </div>
            <div className="flex flex-col gap-[7px] pt-2">
              <label htmlFor="password" className="text-[#cbd5e1] text-[14px] font-medium">
                Password
              </label>
              <div className="relative w-full">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-[9px] border border-[#3b82f6]/[0.18] bg-[rgba(15,23,42,0.55)] pl-[15px] pr-11 py-[13px] text-[14px] text-white placeholder:text-[#334155] focus:outline-none focus:border-[#3b82f6]/50"
                  data-testid="input-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-0 top-0 bottom-0 w-11 flex items-center justify-center text-[#64748b] hover:text-white transition-colors"
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-[#64748b] text-[14px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="size-4 rounded border-[#3b82f6]/30 bg-transparent accent-[#3b82f6]"
                  data-testid="checkbox-remember"
                />
                Remember me
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <button
              type="submit"
              disabled={login.isPending}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[16px] font-bold text-[15px] tracking-[0.3px] text-white disabled:opacity-60"
              style={{ backgroundImage: "linear-gradient(148deg, rgb(59,130,246) 0%, rgb(0,157,255) 100%)" }}
              data-testid="button-submit"
            >
              {login.isPending ? "Signing In..." : "Log In"}
              <ArrowRight className="size-4" />
            </button>

            <p className="text-center text-[14px] text-[#64748b]">
              Don&rsquo;t have an account?{" "}
              <Link
                href="/register"
                className="bg-gradient-to-b from-[#3b82f6] to-[#0042ae] bg-clip-text text-transparent font-medium underline decoration-[#3b82f6]"
                data-testid="link-register"
              >
                Sign up
              </Link>
            </p>

            <p className="text-center text-[13px] text-[#64748b]">
              Want to deliver?{" "}
              <Link href="/become-a-contractor" className="text-[#3b82f6] hover:underline" data-testid="link-become-contractor">
                Become a Contractor
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
