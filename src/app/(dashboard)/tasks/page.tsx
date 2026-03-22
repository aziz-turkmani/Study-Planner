"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Plus, Trash2, CheckCircle2, Circle, Edit2, Clock } from "lucide-react";
import { format } from "date-fns";

type Task = {
  id: string; title: string; description: string; due_date: string; due_time: string;
  priority: 'low' | 'medium' | 'high'; status: 'pending' | 'in_progress' | 'completed'; course_id: string;
};

type Course = { id: string; name: string; color: string; };

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const defaultForm = { title: "", description: "", due_date: "", due_time: "", priority: "medium", status: "pending", course_id: "" };
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => { fetchData() }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [tasksData, coursesData] = await Promise.all([
      supabase.from('tasks').select('*').order('due_date', { ascending: true }),
      supabase.from('courses').select('id, name, color')
    ]);
    if (tasksData.data) setTasks(tasksData.data);
    if (coursesData.data) setCourses(coursesData.data);
    setLoading(false);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      const { data, error } = await supabase.from('tasks').update({
        ...formData, 
        course_id: formData.course_id || null,
        due_time: formData.due_time || null,
      }).eq('id', editingId).select();
      
      if (!error && data) {
        setTasks(tasks.map(t => t.id === editingId ? data[0] : t).sort((a, b) => new Date(a.due_date || 0).getTime() - new Date(b.due_date || 0).getTime()));
        closeModal();
      }
    } else {
      const { data, error } = await supabase.from('tasks').insert([{
        user_id: user.id, 
        ...formData, 
        course_id: formData.course_id || null,
        due_time: formData.due_time || null,
      }]).select();

      if (!error && data) {
        setTasks([...tasks, data[0]].sort((a, b) => new Date(a.due_date || 0).getTime() - new Date(b.due_date || 0).getTime()));
        closeModal();
      }
    }
  };

  const handleEdit = (task: Task) => {
    setFormData({
      title: task.title, description: task.description || "", due_date: task.due_date || "", due_time: task.due_time || "",
      priority: task.priority || "medium", status: task.status || "pending", course_id: task.course_id || ""
    });
    setEditingId(task.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false); setEditingId(null); setFormData(defaultForm);
  };

  const toggleStatus = async (task: Task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    const { error } = await supabase.from('tasks').update({ status: newStatus }).eq('id', task.id);
    if (!error) setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if(!confirm("Are you sure?")) return;
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if(!error) setTasks(tasks.filter(t => t.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Tasks</h1>
          <p className="text-sm text-muted-foreground">Manage your daily academic to-dos</p>
        </div>
        <button onClick={() => { closeModal(); setShowModal(true); }} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Task
        </button>
      </div>

      <div className="bg-card shadow-sm rounded-lg border border-border divide-y divide-border">
        {loading ? (
          <div className="p-6 text-center text-muted-foreground">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">No tasks. Great job!</div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="p-4 flex items-center justify-between text-foreground hover:bg-muted bg-card transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer animate-fade-up border-b border-border last:border-b-0" onClick={() => handleEdit(task)}>
              <div className="flex items-center gap-4 flex-1">
                <button onClick={(e) => { e.stopPropagation(); toggleStatus(task); }} className="text-muted-foreground hover:text-primary transition-colors">
                  {task.status === 'completed' ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <Circle className="h-6 w-6" />}
                </button>
                <div>
                  <h3 className={`text-sm font-medium ${task.status === 'completed' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{task.title}</h3>
                  <div className="flex gap-3 text-xs text-muted-foreground mt-1 items-center">
                    {task.due_date && <span>Due: {format(new Date(task.due_date), 'MMM d, yyyy')}</span>}
                    {task.due_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {task.due_time.substring(0,5)}</span>}
                    {task.course_id && (
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: courses.find(c => c.id === task.course_id)?.color || '#3b82f6' }}></span>
                        {courses.find(c => c.id === task.course_id)?.name}
                      </span>
                    )}
                    <span className={`capitalize ${task.priority === 'high' ? 'text-red-500' : task.priority === 'medium' ? 'text-amber-500' : 'text-green-500'}`}>
                      {task.priority} Priority
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-1 shrink-0">
                <button onClick={(e) => { e.stopPropagation(); handleEdit(task); }} className="text-muted-foreground hover:text-foreground p-2 transition-colors">
                  <Edit2 className="h-4 w-4" />
                </button>
                <button onClick={(e) => handleDelete(task.id, e)} className="text-muted-foreground hover:text-red-500 p-2 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border animate-zoom-in">
            <div className="px-6 py-4 border-b border-border">
              <h3 className="text-lg font-medium text-foreground">{editingId ? "Edit Task" : "Create Task"}</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Title</label>
                  <input type="text" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Course (Optional)</label>
                  <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})}>
                    <option value="">No Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Due Date</label>
                    <input type="date" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.due_date} onChange={e => setFormData({...formData, due_date: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Due Time</label>
                    <input type="time" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.due_time} onChange={e => setFormData({...formData, due_time: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Priority</label>
                    <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeModal} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
                <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">{editingId ? "Save Changes" : "Save Task"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
