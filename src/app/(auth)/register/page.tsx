"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background overflow-hidden selection:bg-primary/30">
      
      {/* Decorative Spline-inspired Geometry */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Ambient Center Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] max-w-[800px] max-h-[800px] bg-primary/5 dark:bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>

        {/* Floating Box 1 - Top Right */}
        <div className="absolute top-[-5%] right-[-10%] w-[50vw] h-[50vw] max-w-[600px] max-h-[600px] rounded-[3rem] bg-foreground/[0.02] border border-foreground/5 dark:bg-white/[0.02] dark:border-white/5 backdrop-blur-3xl animate-float hidden md:block" style={{ transform: 'rotate(-12deg)' }}></div>
        
        {/* Floating Box 2 - Bottom Left */}
        <div className="absolute bottom-[-10%] left-[-5%] w-[45vw] h-[45vw] max-w-[500px] max-h-[500px] rounded-[4rem] bg-primary/[0.03] border border-primary/10 backdrop-blur-2xl animate-float-delayed hidden md:block" style={{ transform: 'rotate(8deg)' }}></div>
      </div>

      <div className="absolute top-6 right-6 z-50 animate-fade-in shadow-xl rounded-full">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-[420px] relative z-10 px-4 sm:px-0">
        <div className="space-y-8 bg-card/80 backdrop-blur-2xl p-8 sm:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] border border-border/50 animate-fade-up relative">
          
          <div className="absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-foreground/5 pointer-events-none"></div>

          <div>
            <h2 className="mt-2 text-center text-3xl font-bold tracking-tight text-foreground transition-colors">
              Create an account
            </h2>
            <p className="mt-3 text-center text-sm text-muted-foreground transition-colors">
              Start planning your academic journey
            </p>
          </div>

          <form className="mt-10 space-y-6" onSubmit={handleRegister}>
            {error && (
              <div className="bg-red-500/10 text-red-500 p-3.5 rounded-xl text-sm border border-red-500/20 animate-fade-in text-center font-medium">
                {error}
              </div>
            )}
            <div className="space-y-5">
              <div className="group relative">
                <input
                  type="text"
                  required
                  id="fullName"
                  className="peer w-full rounded-xl border border-border bg-background/50 px-4 pt-6 pb-2 text-foreground placeholder-transparent focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-300"
                  value={fullName}
                  placeholder="Full Name"
                  onChange={(e) => setFullName(e.target.value)}
                />
                <label 
                  htmlFor="fullName" 
                  className="absolute left-4 top-2 text-xs font-semibold text-muted-foreground transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-primary cursor-text">
                  Full Name
                </label>
              </div>

              <div className="group relative">
                <input
                  type="email"
                  required
                  id="email"
                  className="peer w-full rounded-xl border border-border bg-background/50 px-4 pt-6 pb-2 text-foreground placeholder-transparent focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-300"
                  value={email}
                  placeholder="Email"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <label 
                  htmlFor="email" 
                  className="absolute left-4 top-2 text-xs font-semibold text-muted-foreground transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-primary cursor-text">
                  Email address
                </label>
              </div>

              <div className="group relative">
                <input
                  type="password"
                  required
                  id="password"
                  className="peer w-full rounded-xl border border-border bg-background/50 px-4 pt-6 pb-2 text-foreground placeholder-transparent focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-300"
                  value={password}
                  placeholder="Password"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <label 
                  htmlFor="password" 
                  className="absolute left-4 top-2 text-xs font-semibold text-muted-foreground transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-primary cursor-text">
                  Password
                </label>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full justify-center rounded-xl bg-primary py-3.5 px-4 text-sm font-bold text-primary-foreground shadow-lg hover:shadow-primary/25 hover:bg-primary/95 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background disabled:opacity-70 transition-all duration-300"
              >
                {loading ? "Registering..." : "Create account"}
              </button>
            </div>
            
            <div className="text-center text-sm pt-4">
              <Link href="/login" className="font-medium text-muted-foreground hover:text-primary transition-colors">
                Already registered? <span className="underline underline-offset-4 decoration-primary/30 group-hover:decoration-primary">Sign in</span>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
