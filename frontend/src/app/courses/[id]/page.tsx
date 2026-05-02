'use client';

import React, { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, CheckCircle2, Plus, PlayCircle, FileText, Trophy, 
  Trash2, ArrowLeft, ArrowRight, Clock, Layers, ChevronDown, ChevronRight, Edit2,
  Video, FileSearch, Zap, Star, ShieldCheck, Share2, MoreHorizontal,
  LayoutDashboard, GraduationCap, Lock
} from 'lucide-react';
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogDescription 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from "@/lib/utils";
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';

export default function CourseRoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user: currentUser } = useAuth();
  const router = useRouter();
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [expandedModuleId, setExpandedModuleId] = useState<number | null>(null);
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  useEffect(() => { fetchData(); }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await api.common.getCourse(parseInt(id));
      setCourse(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteModule = async (moduleId: number) => {
    if (!confirm('Are you sure you want to delete this module?')) return;
    try {
      await api.admin.deleteModule(moduleId);
      toast.success('Module deleted');
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete module');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] space-y-6">
        <div className="w-16 h-16 border-4 border-t-[#F26522] border-[#EAEAEA] rounded-full animate-spin" />
        <p className="text-[#6A6F73] font-bold uppercase tracking-[0.2em] text-xs">Loading Course</p>
      </div>
    );
  }

  if (!course) return null;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      
      {/* 1. HERO SECTION */}
      <section className="bg-white border-b border-gray-200 pt-8 pb-12 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-16">
            
            {/* Left: Course Info */}
            <div className="flex-1 space-y-8">
              <nav className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                <Link href="/courses" className="hover:text-[#F26522] transition-colors">Courses</Link>
                <ChevronRight className="w-4 h-4" />
                <span className="text-gray-900">{course.title}</span>
              </nav>

              <div className="space-y-4">
                <h1 className="text-2xl lg:text-3xl font-semibold text-gray-900 tracking-tight">
                  {course.title}
                </h1>
                <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
                  {course.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-gray-600">
                 <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>Last updated {new Date(course.updated_at || course.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gray-400" />
                    <span>{course.modules.length} Modules</span>
                 </div>
              </div>

              <div className="flex items-center gap-3 pt-4">
                 {course.modules && course.modules.length > 0 && (
                    <Button 
                      onClick={() => {
                         router.push(`/courses/${id}/modules/${course.modules[0].id}`);
                      }} 
                      className="bg-[#F26522] hover:bg-[#D54D10] text-white px-6 h-10 rounded-md font-medium text-sm transition-colors"
                    >
                       Start Learning
                    </Button>
                 )}
              </div>
            </div>

            {/* Right: Preview Image & Actions */}
            <div className="w-full lg:w-80 flex-shrink-0">
               <Card className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden sticky top-8">
                  <div className="aspect-video relative group bg-gray-100">
                     <img src={course.thumbnail_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'} className="w-full h-full object-cover" alt="" />
                     <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                        <PlayCircle className="w-12 h-12 text-white" />
                     </div>
                  </div>
                  <CardContent className="p-4 space-y-4">
                     {course.is_enrolled && (
                       <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                             <span className="text-gray-500 font-medium">Your Progress</span>
                             <span className="text-[#F26522] font-semibold">{course.progress?.progress_percent || 0}%</span>
                          </div>
                          <Progress value={course.progress?.progress_percent || 0} className="h-1.5 bg-gray-100" />
                       </div>
                     )}
                     <div className="space-y-2 pt-2 border-t border-gray-100 text-sm text-gray-600">
                         <FeatureItem icon={<Video className="w-4 h-4" />} text={`${course.modules.length} Detailed Modules`} />
                         <FeatureItem icon={<CheckCircle2 className="w-4 h-4" />} text="Full lifetime access" />
                         <FeatureItem icon={<ShieldCheck className="w-4 h-4" />} text="Certificate of completion" />
                     </div>
                  </CardContent>
               </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CURRICULUM SECTION */}
      <section className="py-12 px-4 md:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="flex items-center justify-between">
             <div>
                <h2 className="text-xl font-semibold text-gray-900">Course Content</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {course.modules.length} {course.modules.length === 1 ? 'section' : 'sections'} • {course.modules.reduce((a:any, b:any) => a + (b.video_count || 0), 0)} lectures
                </p>
             </div>
             {isAdmin && (
               <AddModuleDialog courseId={course.id} orderIndex={course.modules.length + 1} onCreated={fetchData} />
             )}
          </div>

          <div className="border border-gray-200 bg-white rounded-lg overflow-hidden">
            {course.modules.map((module: any, idx: number) => {
              const isLocked = idx > 0 && course.is_enrolled && !course.modules[idx-1].progress?.is_completed;
              return (
                <ModuleListItem 
                  key={module.id} 
                  module={module} 
                  index={idx + 1} 
                  courseId={id}
                  isExpanded={expandedModuleId === module.id}
                  onExpand={() => setExpandedModuleId(expandedModuleId === module.id ? null : module.id)}
                  isAdmin={isAdmin}
                  isLocked={isLocked}
                  onDelete={() => handleDeleteModule(module.id)}
                  onUpdate={fetchData}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer Branding */}
      <footer className="bg-white border-t border-gray-200 py-8 px-4 text-center">
         <p className="text-xs text-gray-500">© 2026 Lumina LMS. All rights reserved.</p>
      </footer>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function FeatureItem({ icon, text }: { icon: React.ReactNode, text: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-gray-600">
       <div className="text-gray-400">{icon}</div>
       <span>{text}</span>
    </div>
  );
}

function ModuleListItem({ module, index, courseId, isExpanded, onExpand, isAdmin, onDelete, onUpdate, isLocked }: any) {
  const router = useRouter();
  const isCompleted = module.progress?.is_completed;

  return (
    <div className="border-b border-gray-200 last:border-b-0 bg-white">
       <div 
         className={cn(
           "p-4 flex flex-col sm:flex-row sm:items-center justify-between transition-colors",
           isLocked && !isAdmin ? "bg-gray-50 cursor-not-allowed" : "cursor-pointer hover:bg-gray-50"
         )}
         onClick={isLocked && !isAdmin ? undefined : onExpand}
       >
         <div className="flex items-start gap-3">
            <div className="mt-1">
              <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", isExpanded && "rotate-180")} />
            </div>
            <div>
               <div className="flex items-center gap-2">
                 <h4 className={cn("text-base font-semibold", isLocked && !isAdmin ? "text-gray-400" : "text-gray-900")}>
                   Section {index}: {module.title}
                 </h4>
                 {isLocked && !isAdmin && <Lock className="w-3.5 h-3.5 text-gray-400" />}
                 {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
               </div>
               <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <PlayCircle className="w-3.5 h-3.5" /> {module.video_count || 0} lectures
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {module.duration_minutes || 0} min
                  </span>
               </div>
            </div>
         </div>

         <div className="flex items-center gap-3 mt-4 sm:mt-0 ml-7 sm:ml-0">
            <Button 
              disabled={isLocked && !isAdmin}
              onClick={(e) => {
                e.stopPropagation();
                if (isLocked && !isAdmin) return;
                const targetUrl = isAdmin 
                  ? `/courses/${courseId}/modules/${module.id}/manage`
                  : `/courses/${courseId}/modules/${module.id}`;
                router.push(targetUrl);
              }}
              className={cn(
                "h-8 px-4 rounded text-xs font-medium",
                isLocked && !isAdmin 
                  ? "bg-gray-100 text-gray-400" 
                  : "bg-gray-900 hover:bg-gray-800 text-white"
              )}
            >
               {isAdmin ? "Manage" : isLocked && !isAdmin ? "Locked" : isCompleted ? "Review" : "Start"}
            </Button>
         </div>
       </div>

       {isExpanded && (
         <div className="px-11 pb-4 pt-2 bg-white text-sm">
            <p className="text-gray-600 mb-4">
               {module.description || "In this module, you will dive deep into the fundamental concepts of this course section."}
            </p>
            <div className="flex items-center justify-between">
               <div className="flex gap-4 text-gray-500 text-xs">
                  <span>{module.video_count || 0} Videos</span>
                  <span>{module.note_count || 0} Notes</span>
                  <span>{module.quiz_count || 0} Quizzes</span>
               </div>
               {isAdmin && (
                  <div className="flex items-center gap-2">
                     <EditModuleDialog module={module} onUpdated={onUpdate} />
                     <Button onClick={(e) => { e.stopPropagation(); onDelete(); }} variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                     </Button>
                  </div>
               )}
            </div>
         </div>
       )}
    </div>
  );
}

function LectureBadge({ icon, count, label }: { icon: any, count: number, label: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#EAEAEA] rounded-xl shadow-sm">
       <div className="text-[#F26522]">{icon}</div>
       <span className="text-[10px] font-bold text-[#111]">{count} {label}</span>
    </div>
  );
}

// ── Modals (Redesigned for White Theme) ─────────────────────────────────────────

function AddModuleDialog({ courseId, orderIndex, onCreated }: { courseId: number, orderIndex: number, onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createModule(courseId, { title, description, order_index: orderIndex });
      toast.success('Module created');
      setOpen(false);
      setTitle('');
      setDescription('');
      onCreated();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="bg-[#111] hover:bg-black text-white h-12 px-8 rounded-2xl font-bold shadow-lg shadow-black/10 gap-2">
          <Plus className="w-5 h-5" /> Add Module
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader><DialogTitle className="text-2xl font-bold">Add Module</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" required /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Description</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} className="bg-[#F8F9FA] border-[#EAEAEA] rounded-xl min-h-[100px]" /></div>
          <Button type="submit" className="w-full bg-[#F26522] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20 uppercase">Add Module</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditModuleDialog({ module, onUpdated }: { module: any, onUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(module.title);
  const [description, setDescription] = useState(module.description || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.updateModule(module.id, { title, description });
      toast.success('Updated');
      setOpen(false);
      onUpdated();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="icon" className="w-10 h-10 rounded-xl border-[#EAEAEA] bg-white text-[#6A6F73] hover:text-[#F26522] hover:bg-[#F26522]/5">
          <Edit2 className="w-4 h-4" />
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader><DialogTitle className="text-2xl font-bold">Edit Module</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Title</Label><Input value={title} onChange={e => setTitle(e.target.value)} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" required /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase text-[#6A6F73]">Description</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} className="bg-[#F8F9FA] border-[#EAEAEA] rounded-xl min-h-[100px]" /></div>
          <Button type="submit" className="w-full bg-[#F26522] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20 uppercase">Save Changes</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
