"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Plus, Trash2, Video, CheckCircle, Edit2 } from "lucide-react";

type Lecture = { id: string; title: string; number: number; course_id: string; status: 'not_started' | 'studied' | 'revised'; };
type Course = { id: string; name: string; color: string; };

export default function LecturesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const defaultForm = { title: "", number: 1, course_id: "", status: "not_started" };
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => { fetchData() }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [lecturesData, coursesData] = await Promise.all([
      supabase.from('lectures').select('*').order('number', { ascending: true }),
      supabase.from('courses').select('id, name, color')
    ]);
    if (lecturesData.data) setLectures(lecturesData.data);
    if (coursesData.data) setCourses(coursesData.data);
    setLoading(false);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (!formData.course_id) return alert("Please select a course for this lecture.");

    if (editingId) {
      const { data, error } = await supabase.from('lectures').update({
        ...formData, number: Number(formData.number)
      }).eq('id', editingId).select();
      if (!error && data) {
        setLectures(lectures.map(l => l.id === editingId ? data[0] : l));
        closeModal();
      }
    } else {
      const { data, error } = await supabase.from('lectures').insert([{
        user_id: user.id, ...formData, number: Number(formData.number)
      }]).select();
      if (!error && data) {
        setLectures([...lectures, data[0]]);
        closeModal();
      }
    }
  };

  const handleEdit = (lecture: Lecture) => {
    setFormData({ title: lecture.title, number: lecture.number, course_id: lecture.course_id, status: lecture.status });
    setEditingId(lecture.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false); setEditingId(null); setFormData(defaultForm);
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const { error } = await supabase.from('lectures').update({ status: newStatus }).eq('id', id);
    if (!error) setLectures(lectures.map(l => l.id === id ? { ...l, status: newStatus as any } : l));
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Are you sure?")) return;
    const { error } = await supabase.from('lectures').delete().eq('id', id);
    if(!error) setLectures(lectures.filter(e => e.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Lectures</h1>
          <p className="text-sm text-muted-foreground">Track and analyze your lecture progress</p>
        </div>
        <button onClick={() => { closeModal(); setShowModal(true); }} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Lecture
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading lectures...</div>
      ) : lectures.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-border rounded-lg bg-card">
          <Video className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-semibold text-foreground">No lectures tracked</h3>
          <p className="mt-1 text-sm text-muted-foreground">Record lectures to keep track of your revision status.</p>
        </div>
      ) : (
        <div className="bg-card shadow-sm rounded-lg border border-border overflow-hidden">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Lecture</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Course</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {lectures.map(lecture => (
                <tr key={lecture.id} className="hover:bg-muted/50 transition-colors duration-300 animate-fade-up group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-primary/10 text-primary rounded-lg font-bold text-sm">
                        L{lecture.number}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-foreground">{lecture.title}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                    {lecture.course_id ? (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: courses.find(c => c.id === lecture.course_id)?.color || '#3b82f6' }}></span>
                        {courses.find(c => c.id === lecture.course_id)?.name}
                      </div>
                    ) : "Unknown"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      className={`text-xs font-medium rounded-full px-3 py-1 outline-none border cursor-pointer bg-background ${
                        lecture.status === 'revised' ? 'text-green-500 border-green-500/20' : 
                        lecture.status === 'studied' ? 'text-blue-500 border-blue-500/20' : 
                        'text-muted-foreground border-border'
                      }`}
                      value={lecture.status}
                      onChange={(e) => handleStatusChange(lecture.id, e.target.value)}
                    >
                      <option value="not_started">Not Started</option>
                      <option value="studied">Studied</option>
                      <option value="revised">Revised</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                       <button onClick={() => handleEdit(lecture)} className="text-muted-foreground hover:text-foreground transition-colors p-1"><Edit2 className="h-4 w-4" /></button>
                       <button onClick={() => handleDelete(lecture.id)} className="text-muted-foreground hover:text-red-500 transition-colors p-1"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border animate-zoom-in">
            <div className="px-6 py-4 border-b border-border">
              <h3 className="text-lg font-medium text-foreground">{editingId ? "Edit Lecture" : "Add Lecture Record"}</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Lecture Title</label>
                  <input type="text" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Intro to Thermodynamics" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Lecture No.</label>
                    <input type="number" min="1" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.number} onChange={e => setFormData({...formData, number: Number(e.target.value)})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Course</label>
                    <select required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})}>
                      <option value="" disabled>Select Course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeModal} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
                <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">{editingId ? "Save Changes" : "Save Lecture"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
