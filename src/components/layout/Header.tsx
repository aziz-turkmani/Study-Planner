"use client";

import { createClient } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

export function Header() {
  const router = useRouter();
  const supabase = createClient();
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserName(user.user_metadata?.full_name || user.email);
      }
    }
    getUser();
  }, [supabase.auth]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-x-4 border-b border-border bg-background px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6 text-xl font-bold items-center lg:hidden">
        <span className="text-primary">Academic Planner</span>
      </div>
      <div className="hidden lg:flex flex-1">
        {/* Search or breadcrumbs could go here */}
      </div>
      <div className="flex items-center gap-x-4 lg:gap-x-6">
        <ThemeToggle />
        <div className="flex items-center gap-x-2 text-sm font-medium text-foreground bg-muted px-3 py-1.5 rounded-full border border-border">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="hidden sm:inline-block">{userName || "Student"}</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center justify-center p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-all duration-300 hover:scale-110 active:scale-95"
          title="Logout"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
