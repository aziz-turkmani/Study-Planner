"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Plus, Trash2, FileText, Upload, Download, Edit2, Folder as FolderIcon, X } from "lucide-react";
import { format } from "date-fns";

type Material = {
  id: string; title: string; file_url: string; course_id: string | null; lecture_id: string | null; folder_id: string | null;
  study_status: 'not_started' | 'partially_studied' | 'studied'; created_at: string;
  lectures?: { title: string; number: number; };
  material_folders?: { name: string; color: string; };
};

type Course = { id: string; name: string; color: string; };
type Lecture = { id: string; title: string; number: number; course_id: string; };
type Folder = { id: string; name: string; course_id: string | null; color: string; };

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const supabase = createClient();
  
  const [showFileModal, setShowFileModal] = useState(false);
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  
  const [activeFolderId, setActiveFolderId] = useState<string | null | 'all'>('all');
  
  const [file, setFile] = useState<File | null>(null);
  const defaultFileForm = { title: "", course_id: "", lecture_id: "", folder_id: "" };
  const [fileForm, setFileForm] = useState(defaultFileForm);

  const defaultFolderForm = { name: "", course_id: "", color: "#4f46e5" };
  const [folderForm, setFolderForm] = useState(defaultFolderForm);

  useEffect(() => { fetchData() }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const [materialsData, coursesData, lecturesData, foldersData] = await Promise.all([
      supabase.from('pdf_materials').select('*, lectures(title, number), material_folders(name, color)').order('created_at', { ascending: false }),
      supabase.from('courses').select('id, name, color'),
      supabase.from('lectures').select('id, title, number, course_id'),
      supabase.from('material_folders').select('*').order('created_at', { ascending: true })
    ]);
      
    if (materialsData.data) setMaterials(materialsData.data);
    if (coursesData.data) setCourses(coursesData.data);
    if (lecturesData.data) setLectures(lecturesData.data);
    if (foldersData.data) setFolders(foldersData.data);
    setLoading(false);
  }

  // ==== FOLDER LOGIC ====
  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const payload = {
      user_id: user.id, name: folderForm.name, color: folderForm.color, course_id: folderForm.course_id || null
    };

    if (editingFolderId) {
      const { data, error } = await supabase.from('material_folders').update(payload).eq('id', editingFolderId).select();
      if (!error && data) {
        setFolders(folders.map(f => f.id === editingFolderId ? data[0] : f));
        closeFolderModal();
      } else alert("Error updating folder: " + error?.message);
    } else {
      const { data, error } = await supabase.from('material_folders').insert([{ ...payload }]).select();
      if (!error && data) {
        setFolders([...folders, data[0]]);
        closeFolderModal();
      } else alert("Error creating folder: " + error?.message);
    }
  };

  const handleEditFolder = (f: Folder) => {
    setFolderForm({ name: f.name, course_id: f.course_id || "", color: f.color });
    setEditingFolderId(f.id);
    setShowFolderModal(true);
  };

  const handleDeleteFolder = async (id: string) => {
    if(!confirm("Are you sure? Materials inside will become unassigned, not deleted.")) return;
    const { error } = await supabase.from('material_folders').delete().eq('id', id);
    if(!error) {
       setFolders(folders.filter(f => f.id !== id));
       setMaterials(materials.map(m => m.folder_id === id ? {...m, folder_id: null, material_folders: undefined} : m));
       if (activeFolderId === id) setActiveFolderId('all');
    }
  };

  const closeFolderModal = () => {
    setShowFolderModal(false); setEditingFolderId(null); setFolderForm(defaultFolderForm);
  };

  // ==== FILE LOGIC ====
  const handleSaveFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFileId && !file) return alert("Please select a file to upload.");

    try {
      setUploading(true);
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) throw new Error("User not authenticated.");
      const user = authData.user;

      let finalFileUrl = editingFileId ? materials.find(m => m.id === editingFileId)?.file_url || "" : "";

      if (file) {
        const fileExt = file.name?.split('.').pop() || 'pdf';
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;
        const { error: uploadError } = await supabase.storage.from('study_pdfs').upload(filePath, file);
        if (uploadError) throw new Error("Storage upload failed: " + uploadError.message);
        const { data: { publicUrl } } = supabase.storage.from('study_pdfs').getPublicUrl(filePath);
        finalFileUrl = publicUrl;
      }

      const payload = {
        user_id: user.id,
        title: fileForm.title || file?.name || "Untitled",
        course_id: fileForm.course_id || null,
        lecture_id: fileForm.lecture_id || null,
        folder_id: fileForm.folder_id || null,
        file_url: finalFileUrl,
      };

      if (editingFileId) {
        const { data, error } = await supabase.from('pdf_materials').update(payload).eq('id', editingFileId).select('*, lectures(title, number), material_folders(name, color)');
        if (error) throw new Error("Database update failed: " + error.message);
        if (data) {
          setMaterials(materials.map(m => m.id === editingFileId ? data[0] : m));
          alert("Success! Material updated successfully.");
          closeFileModal();
        }
      } else {
        const { data, error } = await supabase.from('pdf_materials').insert([{ ...payload, study_status: 'not_started' }]).select('*, lectures(title, number), material_folders(name, color)');
        if (error) throw new Error("Database insert failed: " + error.message);
        if (data) {
          setMaterials([data[0], ...materials]);
          alert("Success! Material uploaded successfully.");
          closeFileModal();
        }
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "An unexpected error occurred during save.");
    } finally {
      setUploading(false);
    }
  };

  const handleEditFile = (material: Material) => {
    setFileForm({
      title: material.title,
      course_id: material.course_id || "",
      lecture_id: material.lecture_id || "",
      folder_id: material.folder_id || ""
    });
    setEditingFileId(material.id);
    setFile(null);
    setShowFileModal(true);
  };

  const closeFileModal = () => {
    setShowFileModal(false); setEditingFileId(null); setFileForm(defaultFileForm); setFile(null);
  };

  const handleDeleteFile = async (material: Material) => {
    if(!confirm("Are you sure?")) return;
    const { error } = await supabase.from('pdf_materials').delete().eq('id', material.id);
    if(!error) setMaterials(materials.filter(m => m.id !== material.id));
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const { error } = await supabase.from('pdf_materials').update({ study_status: newStatus, last_studied_date: newStatus !== 'not_started' ? new Date().toISOString() : null }).eq('id', id);
    if (!error) setMaterials(materials.map(m => m.id === id ? { ...m, study_status: newStatus as any } : m));
  };

  const availableLectures = lectures.filter(l => l.course_id === fileForm.course_id);

  const filteredMaterials = activeFolderId === 'all' 
    ? materials 
    : activeFolderId === null 
      ? materials.filter(m => !m.folder_id) 
      : materials.filter(m => m.folder_id === activeFolderId);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Study Materials</h1>
          <p className="text-sm text-muted-foreground">Manage your documents and custom folders</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button onClick={() => { closeFolderModal(); setShowFolderModal(true); }} className="flex items-center justify-center gap-2 rounded-md bg-muted px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/80">
            <Plus className="h-4 w-4" /> New Folder
          </button>
          <button onClick={() => { closeFileModal(); setShowFileModal(true); }} className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Upload className="h-4 w-4" /> Upload PDF
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading study space...</div>
      ) : (
        <>
          {/* FOLDERS GRID */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <div onClick={() => setActiveFolderId('all')} className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-center items-center h-28 ${activeFolderId === 'all' ? 'border-primary ring-1 ring-primary/20 bg-primary/5 shadow-sm' : 'border-border bg-card hover:bg-muted/50'}`}>
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mb-2">
                <FileText className="w-4 h-4 text-foreground"/>
              </div>
              <h4 className="font-semibold text-foreground text-sm">All Files</h4>
            </div>
            <div onClick={() => setActiveFolderId(null)} className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-center items-center h-28 ${activeFolderId === null ? 'border-primary ring-1 ring-primary/20 bg-primary/5 shadow-sm' : 'border-border bg-card hover:bg-muted/50'}`}>
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center mb-2">
                <FolderIcon className="w-4 h-4 text-muted-foreground"/>
              </div>
              <h4 className="font-semibold text-foreground text-sm">Unassigned</h4>
            </div>
            {folders.map(f => (
              <div key={f.id} onClick={() => setActiveFolderId(f.id)} className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between h-28 ${activeFolderId === f.id ? 'border-primary ring-1 ring-primary/20 bg-primary/5 shadow-sm' : 'border-border bg-card hover:bg-muted/50'}`}>
                <div className="flex justify-between items-start mb-2">
                   <FolderIcon className="w-8 h-8" fill={f.color} style={{color: f.color}} />
                   <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      <button onClick={() => handleEditFolder(f)} className="p-1 text-muted-foreground hover:text-foreground"><Edit2 className="w-3 h-3"/></button>
                      <button onClick={() => handleDeleteFolder(f.id)} className="p-1 text-muted-foreground hover:text-red-500"><Trash2 className="w-3 h-3"/></button>
                   </div>
                </div>
                <div className="overflow-hidden">
                  <h4 className="font-semibold text-foreground text-sm truncate" title={f.name}>{f.name}</h4>
                  <p className="text-xs text-muted-foreground truncate">{f.course_id ? courses.find(c=>c.id===f.course_id)?.name : "Custom Folder"}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-6">
            <h3 className="text-lg font-medium text-foreground mb-4">
               {activeFolderId === 'all' ? "All Files" : activeFolderId === null ? "Unassigned Files" : folders.find(f=>f.id===activeFolderId)?.name}
            </h3>

            {filteredMaterials.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-border rounded-lg bg-card/50">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                <h3 className="mt-2 text-sm font-semibold text-foreground">No materials found</h3>
                <p className="mt-1 text-sm text-muted-foreground">This folder is currently empty.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMaterials.map(material => (
                  <div key={material.id} className="bg-card rounded-xl shadow-sm border border-border p-5 flex flex-col transition-all hover:shadow-md">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center justify-center p-3 bg-red-500/10 text-red-500 rounded-lg">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div className="flex space-x-2">
                        <button onClick={() => handleEditFile(material)} className="text-muted-foreground hover:text-foreground transition-colors p-1" title="Edit Material">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDeleteFile(material)} className="text-muted-foreground hover:text-red-500 transition-colors p-1" title="Delete Material">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    
                    <h3 className="font-medium text-foreground truncate mb-1" title={material.title}>{material.title}</h3>
                    <div className="text-xs text-muted-foreground mb-4 flex flex-col gap-1.5">
                      {material.material_folders && (
                         <div className="flex items-center gap-1.5">
                           <FolderIcon className="w-3 h-3" style={{color: material.material_folders.color}} />
                           <span>{material.material_folders.name}</span>
                         </div>
                      )}
                      {material.course_id && (
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: courses.find(c => c.id === material.course_id)?.color || '#3b82f6' }}></span>
                          Course: {courses.find(c => c.id === material.course_id)?.name}
                        </span>
                      )}
                      {material.lecture_id && material.lectures && (
                        <span className="inline-flex items-center rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-500 w-fit">
                          Lecture {material.lectures.number}: {material.lectures.title}
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-auto space-y-4">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1 block">Study Status</label>
                        <select 
                           className={`block w-full text-sm rounded-md border-border border p-2 shadow-sm focus:border-primary focus:ring-primary ${
                            material.study_status === 'studied' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                            material.study_status === 'partially_studied' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-background text-foreground'
                          }`}
                          value={material.study_status}
                          onChange={e => handleStatusChange(material.id, e.target.value)}
                        >
                          <option value="not_started">Not Started</option>
                          <option value="partially_studied">Partially Studied</option>
                          <option value="studied">Studied</option>
                        </select>
                      </div>
                      
                      <div className="pt-4 border-t border-border flex items-center justify-between bg-background text-foreground">
                        <span className="text-xs text-muted-foreground">
                          Added {format(new Date(material.created_at), 'MMM d, yyyy')}
                        </span>
                        <a href={material.file_url} target="_blank" rel="noreferrer" className="flex items-center text-sm font-medium text-primary hover:text-primary/80">
                          <Download className="h-4 w-4 mr-1" /> Open
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* FOLDER MODAL */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border animate-zoom-in">
            <div className="px-6 py-4 border-b border-border flex justify-between items-center">
              <h3 className="text-lg font-medium text-foreground">{editingFolderId ? "Edit Folder" : "Create Folder"}</h3>
              <button onClick={closeFolderModal} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleSaveFolder}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Folder Name <span className="text-red-500">*</span></label>
                  <input type="text" required className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={folderForm.name} onChange={e => setFolderForm({...folderForm, name: e.target.value})} placeholder="e.g. Midterm Reviews" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Link to Course (Optional)</label>
                  <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={folderForm.course_id} onChange={e => setFolderForm({...folderForm, course_id: e.target.value})}>
                    <option value="">No Course Link</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">If unlinked, this serves as a custom independent folder.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Color Marker</label>
                  <input type="color" className="block w-full h-10 rounded-md border-border bg-background p-1 text-foreground shadow-sm"
                    value={folderForm.color} onChange={e => setFolderForm({...folderForm, color: e.target.value})} />
                </div>
              </div>
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeFolderModal} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
                <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">{editingFolderId ? "Update Folder" : "Save Folder"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FILE UPLOAD MODAL */}
      {showFileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-border max-h-[90vh] overflow-y-auto animate-zoom-in">
            <div className="px-6 py-4 border-b border-border flex justify-between items-center">
              <h3 className="text-lg font-medium text-foreground">{editingFileId ? "Edit Study Material" : "Upload Study Material"}</h3>
              <button onClick={closeFileModal} type="button" className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleSaveFile}>
              <div className="p-6 space-y-4">
                {(!editingFileId || file || !editingFileId) && (
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:bg-muted transition-colors">
                    <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                    <input 
                      type="file" 
                      accept=".pdf,.doc,.docx,.ppt,.pptx" 
                      onChange={e => e.target.files && setFile(e.target.files[0])}
                      className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer bg-background text-foreground placeholder:text-muted-foreground"
                    />
                    {!file && <p className="text-xs text-muted-foreground mt-2">{editingFileId ? "Select to replace file (optional)" : "Select a PDF or document file."}</p>}
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Title (Optional)</label>
                  <input type="text" className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={fileForm.title} onChange={e => setFileForm({...fileForm, title: e.target.value})} placeholder={file ? file.name : "Custom title"} />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Folder (Optional)</label>
                  <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                    value={fileForm.folder_id} onChange={e => setFileForm({...fileForm, folder_id: e.target.value})}>
                    <option value="">Unassigned</option>
                    {folders.map(f => <option key={f.id} value={f.id}>{f.name} {f.course_id ? `(Course)` : `(Custom)`}</option>)}
                  </select>
                </div>

                <div className="bg-muted/50 p-4 rounded-lg border border-border space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Link to Course (Optional)</label>
                    <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                      value={fileForm.course_id} onChange={e => setFileForm({...fileForm, course_id: e.target.value})}>
                      <option value="">No specific course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>

                  {fileForm.course_id && (
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Specific Lecture (Optional)</label>
                      <select className="block w-full rounded-md border-border bg-background p-2 text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                        value={fileForm.lecture_id} onChange={e => setFileForm({...fileForm, lecture_id: e.target.value})}>
                        <option value="">No specific lecture</option>
                        {availableLectures.map(l => <option key={l.id} value={l.id}>L{l.number}: {l.title}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-muted px-6 py-4 flex justify-end gap-3 rounded-b-xl border-t border-border">
                <button type="button" onClick={closeFileModal} disabled={uploading} className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={uploading || (!editingFileId && !file)} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 flex items-center disabled:opacity-60">
                  {uploading ? "Saving..." : editingFileId ? "Save Changes" : "Upload File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
