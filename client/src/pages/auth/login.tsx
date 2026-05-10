import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { HeroButton } from "@/components/hero-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { MapPin, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = await login.mutateAsync({ email, password });
      toast({
        title: "Welcome back!",
        description: "Successfully signed in.",
      });

      const dest =
        user.role === "admin"
          ? "/admin"
          : user.role === "contractor"
          ? "/app/jobs"
          : "/dashboard";

      // Full page navigation guarantees:
      //  - the fresh session cookie is sent on the very next request
      //  - Playwright's waitForLoadState('networkidle') sees a real load event
      //  - downstream pages re-run their auth queries with a clean cache
      window.location.assign(dest);
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background font-sans text-foreground">
      {/* Left Side - Branding & Animation */}
      <div className="w-full md:w-1/2 bg-slate-950 flex flex-col items-center justify-center p-8 relative overflow-hidden border-r border-white/5">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{ 
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(59, 130, 246, 0.15) 1px, transparent 0)',
            backgroundSize: '40px 40px' 
          }} />
        </div>
        
        <div className="relative z-10 flex flex-col items-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="mb-8"
          >
            <div className="w-24 h-24 rounded-3xl bg-primary/20 flex items-center justify-center border border-primary/30 glow-triple-blue">
              <MapPin className="w-12 h-12 text-primary" />
            </div>
          </motion.div>
          
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="text-4xl md:text-6xl font-bold tracking-tighter mb-4 text-white"
          >
            Flyer<span className="text-blue-400">Fi</span>
          </motion.h1>
          
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="text-blue-400 font-medium text-lg mb-12"
          >
            Smarter Flyer Marketing.
          </motion.p>

          {/* GPS Breadcrumb Animation */}
          <div className="relative w-64 h-32">
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -50 }}
                animate={{ 
                  opacity: [0, 1, 1, 0],
                  x: i * 60,
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  delay: i * 0.8,
                  ease: "linear"
                }}
                className="absolute top-1/2 -translate-y-1/2"
              >
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-primary glow-triple-blue" />
                  {i < 3 && (
                    <motion.div 
                      className="h-0.5 bg-primary/30"
                      initial={{ width: 0 }}
                      animate={{ width: 50 }}
                      transition={{ duration: 0.8, delay: i * 0.8 }}
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-background relative">
        <Card className="w-full max-w-md glass-card border-white/5 bg-card/50 backdrop-blur-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold">Sign In</CardTitle>
            <CardDescription>
              Enter your email to access your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-primary/50"
                  data-testid="input-email"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password">
                    <a className="text-sm text-primary hover:underline" data-testid="link-forgot-password">
                      Forgot password?
                    </a>
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white/5 border-white/10 focus:border-primary/50"
                  data-testid="input-password"
                />
              </div>
              <HeroButton
                type="submit"
                fullWidth
                disabled={login.isPending}
                data-testid="button-submit"
                padding="13px 32px"
              >
                {login.isPending ? "Signing In..." : "Sign In"}
              </HeroButton>
            </form>

            <div className="mt-8 relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  New to FlyerFi?
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <Link href="/register">
                <Button 
                  variant="outline" 
                  className="w-full border-white/10 hover:bg-white/5 text-sm"
                  data-testid="link-register"
                >
                  Create Client Account
                </Button>
              </Link>
              <Link href="/become-a-contractor">
                <a className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors py-2" data-testid="link-become-contractor">
                  Want to deliver? Become a Contractor <ArrowRight className="w-4 h-4" />
                </a>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
