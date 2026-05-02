'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { 
  BookOpen, Plus, Search, Filter, Edit2, 
  Trash2, ChevronRight, LayoutGrid, List,
  BookMarked, Clock, CheckCircle, TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const data = await api.common.getCourses();
      setCourses(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const filtered = courses.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 min-h-screen font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900">My Courses</h1>
          <p className="text-sm text-gray-500 mt-1">Pick up where you left off or start something new.</p>
        </div>
        {user?.role === 'admin' && (
          <CreateCourseDialog onCreated={fetchCourses} isOpen={isCreateOpen} setIsOpen={setIsCreateOpen} />
        )}
      </div>

      {/* Filter & View Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="relative group max-w-md w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-focus-within:text-[#F26522] transition-colors" />
          <Input 
            placeholder="Search courses..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            className="h-14 pl-11 pr-4 rounded-2xl border-[#EAEAEA] bg-white shadow-sm focus:ring-[#F26522]/5 text-sm font-medium"
          />
        </div>
        
        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-[#EAEAEA] shadow-sm">
           <button onClick={() => setView('grid')} className={cn("p-2.5 rounded-xl transition-all", view === 'grid' ? "bg-[#F26522]/10 text-[#F26522]" : "text-[#6A6F73] hover:text-[#111]")}>
              <LayoutGrid className="w-5 h-5" />
           </button>
           <button onClick={() => setView('list')} className={cn("p-2.5 rounded-xl transition-all", view === 'list' ? "bg-[#F26522]/10 text-[#F26522]" : "text-[#6A6F73] hover:text-[#111]")}>
              <List className="w-5 h-5" />
           </button>
        </div>
      </div>

      {/* Grid/List Content */}
      {loading ? (
        <div className={cn("gap-4", view === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col")}>
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="h-64 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className={cn("gap-6", view === 'grid' ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "flex flex-col")}>
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} view={view} onUpdate={fetchCourses} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[3rem] border border-dashed border-[#EAEAEA] shadow-sm">
          <div className="w-20 h-20 bg-[#F8F9FA] rounded-full flex items-center justify-center mb-6">
            <BookMarked className="w-10 h-10 text-[#EAEAEA]" />
          </div>
          <h3 className="text-xl font-bold text-[#111]">No courses found</h3>
          <p className="text-[#6A6F73] mt-2 font-medium">No results match your current filter criteria.</p>
        </div>
      )}
    </div>
  );
}

function CourseCard({ course, view, onUpdate }: { course: any, view: 'grid' | 'list', onUpdate: () => void }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  if (view === 'list') {
    return (
      <Link href={`/courses/${course.id}`}>
        <Card className="flex flex-col sm:flex-row items-center gap-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow p-3">
           <div className="w-full sm:w-48 aspect-video rounded-md overflow-hidden flex-shrink-0 bg-gray-100">
              <img src={course.thumbnail_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400'} className="w-full h-full object-cover" alt="" />
           </div>
           <div className="flex-1 min-w-0 py-1">
              <h3 className="text-base font-semibold text-gray-900 truncate">{course.title}</h3>
              <p className="text-sm text-gray-500 line-clamp-1 mt-1">{course.description || 'No description available'}</p>
              <div className="flex items-center gap-4 mt-2">
                 <div className="text-xs text-gray-500">
                    {course.total_modules ?? 0} Modules
                 </div>
              </div>
           </div>
           {isAdmin && (
             <div className="flex items-center gap-2 px-2">
                <EditCourseDialog course={course} onUpdated={onUpdate} />
                <Button size="icon" variant="ghost" className="w-8 h-8 rounded text-gray-400 hover:text-red-600" 
                  onClick={async (e) => {
                    e.preventDefault();
                    if(confirm('Delete course?')) {
                      await api.admin.deleteCourse(course.id);
                      onUpdate();
                    }
                  }}>
                   <Trash2 className="w-4 h-4" />
                </Button>
             </div>
           )}
        </Card>
      </Link>
    );
  }

  return (
    <Link href={`/courses/${course.id}`} className="block h-full group">
      <Card className="flex flex-col h-full bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow overflow-hidden">
        <div className="relative aspect-video bg-gray-100 overflow-hidden">
          <img 
            src={course.thumbnail_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
            alt={course.title} 
          />
          {isAdmin && (
            <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm rounded p-1">
              <EditCourseDialog course={course} onUpdated={onUpdate} />
            </div>
          )}
        </div>
        <CardContent className="p-4 flex-1 flex flex-col">
          <h3 className="text-base font-semibold text-gray-900 leading-tight mb-1 line-clamp-2">{course.title}</h3>
          <p className="text-sm text-gray-500 line-clamp-1 mb-3">{course.description || 'No description available'}</p>
          <div className="mt-auto flex flex-col gap-3">
             <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{course.total_modules ?? 0} Modules</span>
                {course.progress?.progress_percent > 0 && (
                  <span className="text-[#F26522] font-medium">{course.progress.progress_percent}%</span>
                )}
             </div>
             {/* Progress Bar */}
             <div className="w-full bg-gray-200 rounded-full h-1.5">
               <div className="bg-[#F26522] h-1.5 rounded-full transition-all" style={{ width: `${course.progress?.progress_percent ?? 0}%` }}></div>
             </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function CreateCourseDialog({ onCreated, isOpen, setIsOpen }: any) {
  const [formData, setFormData] = useState({ title: '', description: '', thumbnail_url: '' });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createCourse(formData);
      toast.success('Course created');
      setIsOpen(false);
      onCreated();
    } catch (e: any) { toast.error(e.message); }
  };
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={
        <Button className="bg-[#F26522] hover:bg-[#D54D10] h-12 px-8 rounded-2xl font-bold shadow-lg shadow-[#F26522]/20 gap-2">
          <Plus className="w-5 h-5" /> Create Course
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">New Course</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Title</Label><Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" required /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Description</Label><textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl p-4 min-h-[100px] text-sm font-medium" /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Thumbnail URL</Label><Input value={formData.thumbnail_url} onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
          <Button type="submit" className="w-full bg-[#F26522] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20 uppercase tracking-widest">Create Course</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditCourseDialog({ course, onUpdated }: any) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ title: course.title, description: course.description, thumbnail_url: course.thumbnail_url });
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.updateCourse(course.id, formData);
      toast.success('Updated');
      setOpen(false);
      onUpdated();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button onClick={(e) => e.stopPropagation()} size="icon" className="w-10 h-10 rounded-xl bg-white border border-[#EAEAEA] text-[#6A6F73] hover:text-[#F26522] hover:bg-[#F26522]/5 shadow-sm">
          <Edit2 className="w-4 h-4" />
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-[#111]">Edit Course</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Title</Label><Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" required /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Description</Label><textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl p-4 min-h-[100px] text-sm font-medium" /></div>
          <div className="space-y-2"><Label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Thumbnail URL</Label><Input value={formData.thumbnail_url} onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl" /></div>
          <Button type="submit" className="w-full bg-[#F26522] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20 uppercase tracking-widest">Save Changes</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
