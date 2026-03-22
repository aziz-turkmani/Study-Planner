"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { BarChart3, CheckCircle, Clock, BookOpen } from "lucide-react";

export default function StatisticsPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    totalLectures: 0,
    studiedLectures: 0,
    totalMaterials: 0,
    studiedMaterials: 0
  });
  const supabase = createClient();

  useEffect(() => {
    async function fetchStats() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const [tasksRes, lecturesRes, materialsRes] = await Promise.all([
        supabase.from('tasks').select('status', { count: 'exact' }),
        supabase.from('lectures').select('status', { count: 'exact' }),
        supabase.from('pdf_materials').select('study_status', { count: 'exact' })
      ]);
      
      const tasks = tasksRes.data || [];
      const lectures = lecturesRes.data || [];
      const materials = materialsRes.data || [];
      
      setStats({
        totalTasks: tasks.length,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
        totalLectures: lectures.length,
        studiedLectures: lectures.filter(l => l.status === 'studied' || l.status === 'revised').length,
        totalMaterials: materials.length,
        studiedMaterials: materials.filter(m => m.study_status === 'studied').length
      });
      
      setLoading(false);
    }
    
    fetchStats();
  }, []);

  const calculateProgress = (completed: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  };

  const overviewData = [
    { title: "Task Completion", completed: stats.completedTasks, total: stats.totalTasks, icon: CheckCircle, color: "bg-emerald-500", lightColor: "bg-emerald-100", textColor: "text-emerald-700" },
    { title: "Lecture Progress", completed: stats.studiedLectures, total: stats.totalLectures, icon: Clock, color: "bg-blue-500", lightColor: "bg-blue-100", textColor: "text-blue-700" },
    { title: "Materials Studied", completed: stats.studiedMaterials, total: stats.totalMaterials, icon: BookOpen, color: "bg-indigo-500", lightColor: "bg-indigo-100", textColor: "text-indigo-700" }
  ];

  if (loading) {
    return <div className="text-center py-12 text-muted-foreground">Loading your academic statistics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Academic Statistics</h1>
        <p className="text-sm text-muted-foreground">Analyze your progress and stay on track</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {overviewData.map((stat, idx) => {
          const percentage = calculateProgress(stat.completed, stat.total);
          return (
            <div key={idx} className="bg-card rounded-xl shadow-sm border border-border p-6 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-lg ${stat.lightColor} ${stat.textColor}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-foreground">{stat.total}</p>
                  <p className="text-sm font-medium text-muted-foreground">Total</p>
                </div>
              </div>
              <h3 className="text-lg font-medium text-foreground mb-6">{stat.title}</h3>
              
              <div className="mt-auto">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm text-muted-foreground font-medium">{stat.completed} completed</span>
                  <span className={`text-lg font-bold ${stat.textColor}`}>{percentage}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className={`h-2.5 rounded-full ${stat.color} transition-all duration-1000 ease-out`} style={{ width: `${percentage}%` }}></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* For MVP we add a static motivational insight section */}
      <div className="bg-card rounded-xl shadow-sm border border-border p-6">
        <div className="flex items-center gap-3 mb-4">
          <BarChart3 className="h-6 w-6 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Weekly Insights</h2>
        </div>
        <div className="bg-primary/5 rounded-lg p-5 border border-primary/10">
          <p className="text-muted-foreground">
            {stats.totalTasks === 0 ? 
              "You haven't added any tasks yet. Start organizing your academic life by adding your first task!" :
              stats.completedTasks === stats.totalTasks ? 
                "Amazing work! You have completed all your tasks. Time to relax or get ahead on studies." :
                `Keep the momentum going! You have ${stats.totalTasks - stats.completedTasks} tasks remaining.`
            }
          </p>
        </div>
      </div>
    </div>
  );
}
