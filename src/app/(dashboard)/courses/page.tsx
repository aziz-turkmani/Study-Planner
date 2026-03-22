"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Plus, Edit2, Trash2, BookOpen } from "lucide-react";

type Course = {
  id: string;
  name: string;
  instructor: string;
  code: string;
  credits: number;
  total_lectures: number;
  color: string;
};

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const defaultForm = { name: "", instructor: "", code: "", credits: 3, total_lectures: 15, color: "#4f46e5" };
  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    fetchCourses();
  }, []);

  async function fetchCourses() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    let { data, error } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    if (data) setCourses(data);
    setLoading(false);
  }

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      const { data, error } = await supabase.from('courses').update(formData).eq('id', editingId).select();
      if (!error && data) {
        setCourses(courses.map(c => c.id === editingId ? data[0] : c));
        closeModal();
      } else alert("Error updating course");
    } else {
      const { data, error } = await supabase.from('courses').insert([{ user_id: user.id, ...formData }]).select();
      if (!error && data) {
        setCourses([data[0], ...courses]);
        closeModal();
      } else alert("Error creating course");
    }
    setSubmitting(false);
  };

  const handleEdit = (course: Course) => {
    setFormData({
      name: course.name,
      instructor: course.instructor || "",
      code: course.code || "",
      credits: course.credits || 0,
      total_lectures: course.total_lectures || 0,
      color: course.color || "#4f46e5"
    });
    setEditingId(course.id);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData(defaultForm);
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Are you sure you want to delete this course?")) return;
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if(!error) setCourses(courses.filter(c => c.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Courses</h1>
          <p className="text-sm text-muted-foreground">Manage your current semester courses</p>
        </div>
        <button onClick={() => { setEditingId(null); setFormData(defaultForm); setShowModal(true); }} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Course
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-border rounded-lg bg-card">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-semibold text-foreground">No courses</h3>
          <p className="mt-1 text-sm text-muted-foreground">Get started by creating a new course.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
             <div key={course.id} className="bg-card rounded-xl shadow-sm border border-border p-5 relative overflow-hidden flex flex-col group transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-fade-up">
              <div className="flex flex-1 flex-col p-6">
                <div className="flex justify-between items-start mb-4">
                  <span className="inline-flex flex-shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: `${course.color}20`, color: course.color }}>
                    {course.code || 'COURSE'}
                  </span>
                  <div className="flex space-x-2">
                    <button onClick={() => handleEdit(course)} className="text-muted-foreground hover:text-foreground transition-colors" title="Edit Course">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(course.id)} className="text-muted-foreground hover:text-red-500 transition-colors" title="Delete Course">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-medium text-foreground truncate">{course.name}</h3>
                <dl className="mt-2 text-sm text-muted-foreground space-y-2">
                  <div className="flex justify-between">
                    <dt>Instructor:</dt>
                    <dd className="font-medium text-foreground">{course.instructor || 'N/A'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Credits:</dt>
                    <dd className="font-medium text-foreground">{course.credits}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Total Lectures:</dt>
                    <dd className="font-medium text-foreground">{course.total_lectures}</dd>
                  </div>
                </dl>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border animate-zoom-in">
            <div className="px-6 py-4 border-b border-border">
              <h3 className="text-lg font-medium text-foreground">{editingId ? "Edit Course" : "Add New Course"}</h3>
            </div>
            <form onSubmit={handleSaveCourse}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Course Name</label>
                  <input type="text" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Course Code</label>
                  <input type="text" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} placeholder="e.g. CS101" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Instructor Name</label>
                  <input type="text" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={formData.instructor} onChange={e => setFormData({...formData, instructor: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Credits</label>
                    <input type="number" required min="0" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.credits} onChange={e => setFormData({...formData, credits: Number(e.target.value)})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Lectures</label>
                    <input type="number" required min="1" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={formData.total_lectures} onChange={e => setFormData({...formData, total_lectures: Number(e.target.value)})} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Color</label>
                  <input type="color" className="block w-full h-10 rounded-md border-border bg-background p-1 text-foreground shadow-sm"
                    value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} />
                </div>
              </div>
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeModal} disabled={submitting} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted focus:outline-none disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={submitting} className="flex justify-center rounded-md border border-transparent bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus:outline-none disabled:opacity-50">{editingId ? "Update Course" : "Save Course"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
