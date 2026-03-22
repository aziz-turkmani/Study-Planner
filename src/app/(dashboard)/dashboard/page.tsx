import { createClient } from "@/lib/supabase-server";
import { BookOpen, CheckSquare, Calendar, FileText, AlertCircle, Clock } from "lucide-react";

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { count: tasksCount } = await supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'pending');
  const { count: coursesCount } = await supabase.from('courses').select('*', { count: 'exact', head: true });
  const { count: eventsCount } = await supabase.from('events').select('*', { count: 'exact', head: true }).gte('event_date', new Date().toISOString().split('T')[0]);

  // Today and Upcoming Filter Logic
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split('T')[0];

  const { data: coursesData } = await supabase.from('courses').select('id, name, color');
  const { data: rawTasks } = await supabase.from('tasks').select('id, title, due_date, due_time, priority, course_id').eq('status', 'pending').gte('due_date', todayStr).lte('due_date', nextWeekStr).order('due_date', { ascending: true }).order('due_time', { ascending: true });
  const { data: rawEvents } = await supabase.from('events').select('id, title, event_date, event_time, type, course_id').gte('event_date', todayStr).lte('event_date', nextWeekStr).order('event_date', { ascending: true }).order('event_time', { ascending: true });

  const todayItems: any[] = [];
  const upcomingItems: any[] = [];

  const formatItem = (item: any, isTask: boolean) => {
    const course = coursesData?.find(c => c.id === item.course_id);
    return {
      id: item.id,
      title: item.title,
      date: isTask ? item.due_date : item.event_date,
      time: isTask ? item.due_time : item.event_time,
      type: isTask ? 'Task' : item.type.charAt(0).toUpperCase() + item.type.slice(1),
      courseName: course?.name || 'General',
      courseColor: course?.color || '#3b82f6',
      priority: isTask ? item.priority : 'medium',
      isTask
    };
  };

  rawTasks?.forEach(t => {
    if (t.due_date === todayStr) todayItems.push(formatItem(t, true));
    else upcomingItems.push(formatItem(t, true));
  });

  rawEvents?.forEach(e => {
    if (e.event_date === todayStr) todayItems.push(formatItem(e, false));
    else upcomingItems.push(formatItem(e, false));
  });

  todayItems.sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));
  upcomingItems.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '23:59').localeCompare(b.time || '23:59'));

  const stats = [
    { name: "Active Courses", value: coursesCount || 0, icon: BookOpen, color: "text-blue-500", bg: "bg-blue-500/10" },
    { name: "Pending Tasks", value: tasksCount || 0, icon: CheckSquare, color: "text-amber-500", bg: "bg-amber-500/10" },
    { name: "Upcoming Exams", value: eventsCount || 0, icon: Calendar, color: "text-red-500", bg: "bg-red-500/10" },
    { name: "Study Materials", value: 0, icon: FileText, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  ];

  const ItemCard = ({ item }: { item: any }) => (
    <div className="flex items-center justify-between p-4 border border-border rounded-lg bg-card mb-3 transition-all duration-300 hover:shadow-md hover:-translate-y-1 animate-fade-up">
      <div className="flex flex-col">
        <h4 className="font-semibold text-foreground flex items-center gap-2">
          {item.title}
          {item.priority === 'high' && <AlertCircle className="w-4 h-4 text-red-500" />}
        </h4>
        <div className="flex gap-2 items-center text-sm text-muted-foreground mt-1">
          <span className="flex items-center gap-1 font-medium" style={{ color: item.courseColor }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.courseColor }}></span>
            {item.courseName}
          </span>
          <span>•</span>
          <span>{item.type}</span>
          {item.time && (
            <>
              <span>•</span>
              <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {item.time.substring(0,5)}</span>
            </>
          )}
        </div>
      </div>
      <div className="text-right flex flex-col items-end gap-1">
        <span className="text-sm font-medium text-foreground">{item.date === todayStr ? 'Today' : item.date}</span>
        {item.priority === 'high' && <span className="px-2 py-0.5 rounded text-xs bg-red-500/10 text-red-500">Urgent</span>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Welcome back, {user?.user_metadata?.full_name || "Student"}!
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <div key={item.name} className="overflow-hidden rounded-xl bg-card shadow-sm border border-border py-5 px-4">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${item.bg}`}>
                <item.icon className={`h-6 w-6 ${item.color}`} aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="truncate text-sm font-medium text-muted-foreground">{item.name}</dt>
                  <dd><div className="text-2xl font-bold text-foreground">{item.value}</div></dd>
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-card shadow-sm p-6 border border-border">
          <h2 className="text-lg font-medium text-foreground mb-4 flex items-center gap-2">
             <AlertCircle className="w-5 h-5 text-amber-500" /> Due Today
          </h2>
          {todayItems.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm bg-muted rounded-lg border border-dashed border-border">
              No tasks or exams due today. Enjoy your day!
            </div>
          ) : (
            <div>
              {todayItems.map(item => <ItemCard key={`today-${item.id}`} item={item} />)}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-card shadow-sm p-6 border border-border">
          <h2 className="text-lg font-medium text-foreground mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" /> Upcoming (Next 7 Days)
          </h2>
          {upcomingItems.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm bg-muted rounded-lg border border-dashed border-border">
              No upcoming deadlines found.
            </div>
          ) : (
            <div>
              {upcomingItems.map(item => <ItemCard key={`up-${item.id}`} item={item} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
