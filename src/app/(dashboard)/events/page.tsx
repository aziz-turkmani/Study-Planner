"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Plus, Trash2, Calendar as CalendarIcon, Clock, Edit2 } from "lucide-react";
import { format, differenceInDays } from "date-fns";

type Event = {
  id: string; title: string; type: string; event_date: string; event_time: string; course_id: string;
};
type Course = { id: string; name: string; color: string; };

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const defaultForm = { title: "", type: "exam", event_date: "", event_time: "", course_id: "" };
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [eventsData, coursesData] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: true }),
      supabase.from('courses').select('id, name, color')
    ]);
    if (eventsData.data) setEvents(eventsData.data);
    if (coursesData.data) setCourses(coursesData.data);
    setLoading(false);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      const { data, error } = await supabase.from('events').update({
        ...formData, course_id: formData.course_id || null
      }).eq('id', editingId).select();
      if (!error && data) {
        setEvents(events.map(ev => ev.id === editingId ? data[0] : ev).sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()));
        closeModal();
      }
    } else {
      const { data, error } = await supabase.from('events').insert([{
        user_id: user.id, ...formData, course_id: formData.course_id || null
      }]).select();
      if (!error && data) {
        setEvents([...events, data[0]].sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()));
        closeModal();
      }
    }
  };

  const handleEdit = (event: Event) => {
    setFormData({
      title: event.title, type: event.type, event_date: event.event_date, event_time: event.event_time || "", course_id: event.course_id || ""
    });
    setEditingId(event.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false); setEditingId(null); setFormData(defaultForm);
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Are you sure?")) return;
    const { error } = await supabase.from('events').delete().eq('id', id);
    if(!error) setEvents(events.filter(e => e.id !== id));
  };

  const getDaysRemaining = (dateStr: string) => {
    const days = differenceInDays(new Date(dateStr), new Date());
    if (days < 0) return 'Passed';
    if (days === 0) return 'Today';
    return `${days} days left`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Exams & Deadlines</h1>
          <p className="text-sm text-muted-foreground">Track your important academic events</p>
        </div>
        <button onClick={() => { closeModal(); setShowModal(true); }} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Event
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-border rounded-lg bg-card">
          <CalendarIcon className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-semibold text-foreground">No events found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Add an upcoming exam or deadline to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map(event => {
            const course = courses.find(c => c.id === event.course_id);
            const daysLeft = getDaysRemaining(event.event_date);
            const isUrgent = daysLeft !== 'Passed' && parseInt(daysLeft) <= 3;
            
            return (
              <div key={event.id} className={`bg-card rounded-xl shadow-sm border ${isUrgent ? 'border-red-500/50 ring-1 ring-red-500/20' : 'border-border'} p-5 relative overflow-hidden flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-fade-up`}>
                <div className={`absolute top-0 left-0 w-1 h-full ${course ? '' : 'bg-muted-foreground'}`} style={course ? {backgroundColor: course.color} : {}}></div>
                <div className="flex justify-between items-start mb-3 pl-2">
                  <span className="inline-flex items-center rounded-full bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-500 capitalize">
                    {event.type}
                  </span>
                  <div className="flex space-x-1">
                    <button onClick={() => handleEdit(event)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(event.id)} className="text-muted-foreground hover:text-red-500 transition-colors p-1">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-foreground pl-2">{event.title}</h3>
                <p className="text-sm text-muted-foreground pl-2 mb-4">{course?.name || 'General'}</p>
                
                <div className="mt-auto pl-2 pt-4 border-t border-border space-y-2">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    <span>{format(new Date(event.event_date), 'MMMM d, yyyy')}</span>
                    {event.event_time && <span className="ml-2 pl-2 border-l border-border">{event.event_time.substring(0, 5)}</span>}
                  </div>
                  <div className={`text-sm font-medium ${isUrgent ? 'text-red-500' : 'text-muted-foreground'}`}>
                    ⏳ {daysLeft}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border animate-zoom-in">
            <div className="px-6 py-4 border-b border-border">
              <h3 className="text-lg font-medium text-foreground">{editingId ? "Edit Event" : "Create Event"}</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                  <input type="text" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Midterm Physics" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Type</label>
                  <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                    <option value="exam">Exam</option>
                    <option value="quiz">Quiz</option>
                    <option value="assignment">Assignment</option>
                    <option value="project">Project</option>
                    <option value="presentation">Presentation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Course (Optional)</label>
                  <select required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})}>
                    <option value="" disabled>Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Date</label>
                    <input type="date" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.event_date} onChange={e => setFormData({...formData, event_date: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Time</label>
                    <input type="time" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.event_time} onChange={e => setFormData({...formData, event_time: e.target.value})} />
                  </div>
                </div>
              </div>
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeModal} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
                <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">{editingId ? "Save Changes" : "Save Event"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
