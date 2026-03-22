"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { User, Shield, Bell } from "lucide-react";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ full_name: "", email: "" });
  const [success, setSuccess] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        setProfile({
          full_name: data?.full_name || user.user_metadata?.full_name || "",
          email: user.email || ""
        });
      }
      setLoading(false);
    }
    loadProfile();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    await supabase.from('profiles').update({ full_name: profile.full_name }).eq('id', user.id);
    await supabase.auth.updateUser({ data: { full_name: profile.full_name }});
    
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  if (loading) return <div className="p-12 text-center text-muted-foreground">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and application preferences</p>
      </div>

      <div className="bg-card shadow rounded-lg border border-gray-100 divide-y divide-gray-200">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <User className="h-6 w-6 text-primary" />
            <h2 className="text-lg font-medium text-foreground">Profile Information</h2>
          </div>
          <form onSubmit={handleUpdate} className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Full Name</label>
              <input type="text" className="block w-full rounded-md border-border border p-2 shadow-sm focus:border-primary focus:ring-primary sm:text-sm bg-background text-foreground placeholder:text-muted-foreground"
                value={profile.full_name} onChange={e => setProfile({...profile, full_name: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Email Address (Read-only)</label>
              <input type="email" disabled className="block w-full rounded-md border-border text-muted-foreground border p-2 shadow-sm sm:text-sm cursor-not-allowed bg-background text-foreground placeholder:text-muted-foreground"
                value={profile.email} />
            </div>
            <div className="pt-2 flex items-center gap-4">
              <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors">
                Save Changes
              </button>
              {success && <span className="text-sm text-emerald-600 font-medium">Profile updated!</span>}
            </div>
          </form>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Bell className="h-6 w-6 text-primary" />
            <h2 className="text-lg font-medium text-foreground">Notifications</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">Manage how you receive alerts and reminders.</p>
          <div className="space-y-3">
            <label className="flex items-center gap-3">
              <input type="checkbox" defaultChecked className="h-4 w-4 text-primary rounded border-border focus:ring-primary bg-background text-foreground placeholder:text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Email me upcoming exam reminders</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" defaultChecked className="h-4 w-4 text-primary rounded border-border focus:ring-primary bg-background text-foreground placeholder:text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Email me a weekly study summary</span>
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-4 w-4 text-primary rounded border-border focus:ring-primary bg-background text-foreground placeholder:text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Daily task reminders</span>
            </label>
            <button className="mt-4 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors">
              Save Notification Preferences
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="h-6 w-6 text-primary" />
            <h2 className="text-lg font-medium text-foreground">Security</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">Update your password or change security settings.</p>
          <button className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors">
            Change Password
          </button>
        </div>
      </div>
    </div>
  );
}
