import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { MainLayout } from "@/components/layout/MainLayout";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/login");
  }

  return <MainLayout>{children}</MainLayout>;
}
