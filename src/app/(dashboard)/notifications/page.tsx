"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Bell, Trash2, Calendar, BookOpen, CheckSquare } from "lucide-react";
import { format } from "date-fns";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function fetchNotifications() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    // For MVP, if empty, we insert some demo notifications so the page isn't empty
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    
    if (data && data.length > 0) {
      setNotifications(data);
    } else {
      // Seed initial dummy notifications to make the UI look good for the presentation
      const dummyData = [
        { user_id: user.id, title: "Welcome!", message: "Welcome to Student Academic Planner. Get started by adding your courses.", type: "system", is_read: false },
        { user_id: user.id, title: "Study Tip", message: "Try breaking your study sessions into 25-minute Pomodoro blocks.", type: "tip", is_read: false }
      ];
      const { data: insertedData } = await supabase.from('notifications').insert(dummyData).select();
      if (insertedData) setNotifications(insertedData);
    }
    
    // Mark as read in db after displaying
    setTimeout(async () => {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    }, 2000);
    
    setLoading(false);
  }

  const handleDelete = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'exam': return <Calendar className="h-5 w-5 text-red-500" />;
      case 'task': return <CheckSquare className="h-5 w-5 text-amber-500" />;
      case 'course': return <BookOpen className="h-5 w-5 text-blue-500" />;
      default: return <Bell className="h-5 w-5 text-primary" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground">Stay updated on your academic progress</p>
        </div>
      </div>

      <div className="bg-card shadow rounded-lg border border-gray-100 divide-y divide-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <Bell className="h-10 w-10 text-gray-300 mb-3" />
            <p>You're all caught up!</p>
          </div>
        ) : (
          notifications.map((note) => (
            <div key={note.id} className={`p-4 hover:bg-muted transition-colors flex items-start gap-4 ${note.is_read ? 'opacity-70' : ''}`}>
              <div className="mt-1 bg-muted border border-gray-100 p-2 rounded-full">
                {getIcon(note.type)}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h3 className={`text-sm font-semibold ${note.is_read ? 'text-muted-foreground' : 'text-foreground'}`}>{note.title}</h3>
                  <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                    {format(new Date(note.created_at), 'MMM d, p')}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{note.message}</p>
              </div>
              <button onClick={() => handleDelete(note.id)} className="text-gray-400 hover:text-red-500 p-1 rounded-md mt-1 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
