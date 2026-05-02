'use client';

import React, { useEffect, useState, useRef } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import {
  BookOpen, CheckCircle2, Clock, PlayCircle, Trophy,
  ChevronRight, Search, Star, Target, ArrowRight,
  TrendingUp, BarChart3, Zap, Filter, LayoutGrid, List
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Image from 'next/image';
import { cn } from '@/lib/utils';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const continueRef = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const coursesData = await api.employee.getMyCourses();
      setCourses(coursesData);
    } catch (error) { 
      console.error(error); 
    } finally { 
      setLoading(false); 
    }
  };

  // Logic for sections
  const continueLearning = courses.filter(c => {
    const progress = c.status === 'completed' ? 100 : 
                     c.total_modules > 0 ? Math.round((c.completed_modules / c.total_modules) * 100) : 0;
    return progress > 0 && progress < 100;
  });

  const recentlyAssigned = [...courses].sort((a, b) => 
    new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()
  ).slice(0, 6);


  const stats = {
    total: courses.length,
    completed: courses.filter(c => c.status === 'completed').length,
    avgProgress: courses.length > 0 
      ? Math.round(courses.reduce((acc, c) => {
          const p = c.status === 'completed' ? 100 : 
                    c.total_modules > 0 ? Math.round((c.completed_modules / c.total_modules) * 100) : 0;
          return acc + p;
        }, 0) / courses.length)
      : 0
  };

  const filteredCourses = courses.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const scrollToContinue = () => {
    continueRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-white min-h-screen font-sans text-[#111]">
      
      {/* 1. HERO SECTION (Coursera + Sambhav) */}
      <section className="relative saas-glow-bg pt-20 pb-32 px-6 lg:px-12 overflow-hidden">
        {/* Abstract Background elements */}
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#F26522]/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <div className="space-y-10 animate-in fade-in slide-in-from-left-8 duration-700">
            <div className="space-y-6">
              <Badge className="bg-[#F26522]/10 text-[#F26522] border-none px-4 py-1.5 rounded-full font-semibold text-sm">
                Welcome back, {user?.name?.split(' ')[0]}
              </Badge>
              <h1 className="text-6xl lg:text-7xl font-semibold text-[#111] leading-[1.1] tracking-tight">
                Learn and <br />
                <span className="text-[#F26522]">Grow</span>
              </h1>
              <p className="text-xl text-[#6A6F73] max-w-lg leading-relaxed font-medium">
                Find courses and track your progress all in one place.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4">
              <Button onClick={scrollToContinue} className="bg-[#F26522] hover:bg-[#D54D10] text-white px-10 h-16 rounded-2xl font-semibold text-lg shadow-xl shadow-[#F26522]/20 transition-all hover:scale-105 active:scale-95 gap-3">
                 Continue <ArrowRight className="w-5 h-5" />
              </Button>
              <Link href="/courses">
                <Button variant="outline" className="border-[#eee] hover:bg-[#F8F9FA] text-[#111] px-10 h-16 rounded-2xl font-semibold text-lg transition-all hover:border-[#F26522]/30">
                   Browse
                </Button>
              </Link>
            </div>

            <div className="flex items-center gap-4 pt-4">
               <div className="w-12 h-12 rounded-2xl bg-[#F26522]/10 flex items-center justify-center text-[#F26522]">
                  <Trophy className="w-6 h-6" />
               </div>
               <p className="text-sm font-semibold text-[#6A6F73]">Unlock your potential with <span className="text-[#111]">Lumina LMS</span></p>
            </div>
          </div>
          
          <div className="hidden lg:flex justify-end relative animate-in fade-in slide-in-from-right-8 duration-700">
            <div className="relative w-full max-w-lg aspect-square">
               <div className="absolute inset-0 bg-gradient-to-br from-[#F26522]/10 to-transparent rounded-[3rem] rotate-3" />
               <div className="relative w-full h-full bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-[#eee] flex items-center justify-center p-12 transition-transform hover:-rotate-1 duration-500">
                  <Image 
                    src="/hero-illustration.png" 
                    alt="Learning Illustration" 
                    width={500} 
                    height={500} 
                    className="object-contain"
                    priority
                  />
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STATS SECTION (CARDS) */}
      <section className="relative -mt-16 px-6 lg:px-12 max-w-7xl mx-auto z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StatCard label="Total Courses" value={stats.total} icon={<BookOpen className="w-6 h-6 text-blue-500" />} color="blue" />
          <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2 className="w-6 h-6 text-emerald-500" />} color="emerald" />
          <StatCard label="Progress" value={`${stats.avgProgress}%`} icon={<TrendingUp className="w-6 h-6 text-[#F26522]" />} color="orange" isProgress />
        </div>
      </section>

      {/* 3. CONTINUE LEARNING (HORIZONTAL SCROLL) */}
      {continueLearning.length > 0 && (
        <section ref={continueRef} className="py-24 px-6 lg:px-12 max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-semibold text-[#111] tracking-tight">Continue</h2>
              <p className="text-[#6A6F73] font-medium mt-1">Pick up where you left off</p>
            </div>
            <Link href="/courses" className="text-[#F26522] font-semibold text-sm hover:underline flex items-center gap-1">
               My Learning <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="flex gap-8 overflow-x-auto pb-8 scrollbar-hide snap-x">
            {continueLearning.map((course) => (
              <div key={course.id} className="min-w-[450px] snap-start">
                <ContinueCard course={course} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. RECENTLY ASSIGNED */}
      <section className="py-24 saas-glow-bg px-6 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-semibold text-[#111] tracking-tight">New Courses</h2>
              <p className="text-[#6A6F73] font-medium mt-1">Fresh courses assigned to you</p>
            </div>
          </div>
          <div className="flex gap-8 overflow-x-auto pb-8 scrollbar-hide snap-x">
            {recentlyAssigned.map((course) => (
              <div key={course.id} className="min-w-[320px] snap-start">
                <CourseCard course={course} />
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* 6. ALL ASSIGNED COURSES GRID */}
      <section className="py-24 px-6 lg:px-12 max-w-7xl mx-auto border-t border-[#eee]">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-16 gap-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-semibold text-[#111] tracking-tight">My Courses</h2>
            <p className="text-[#6A6F73] font-medium">All courses assigned for your growth</p>
          </div>
          
          <div className="relative group max-w-md w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-focus-within:text-[#F26522] transition-colors" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-[#eee] bg-[#F8F9FA] focus:bg-white focus:ring-4 focus:ring-[#F26522]/5 focus:border-[#F26522] outline-none transition-all text-sm font-medium"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="h-96 bg-[#F8F9FA] rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="text-center py-32 bg-[#F8F9FA] rounded-[3rem] border border-dashed border-[#eee]">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
               <Search className="w-8 h-8 text-[#eee]" />
            </div>
            <h3 className="text-xl font-semibold text-[#111]">No courses found</h3>
            <p className="text-[#6A6F73] mt-2 font-medium">Try adjusting your search query</p>
          </div>
        )}
      </section>

      {/* 7. SAMBHAV STYLE FOOTER SECTION */}
      <section className="mt-20 px-6 lg:px-12 max-w-7xl mx-auto pb-20">
         <div className="bg-[#111] rounded-[3rem] p-16 text-center space-y-8 relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#F26522]/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-500/5 blur-[100px] rounded-full" />
            
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-[#F26522]/20 mb-4">
               <Zap className="w-10 h-10 text-[#F26522] animate-pulse" />
            </div>
            <h2 className="text-4xl lg:text-5xl font-semibold text-white max-w-3xl mx-auto tracking-tight">
              Start Learning Today
            </h2>
            <p className="text-zinc-400 text-xl max-w-3xl mx-auto leading-relaxed font-medium">
              Access expert knowledge and build your skills at your own pace.
            </p>
            <div className="pt-6 flex justify-center gap-4">
              <Link href="/courses">
                <Button className="bg-[#F26522] hover:bg-[#D54D10] text-white px-10 h-14 rounded-2xl font-semibold gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-[#F26522]/20">
                  Explore Courses <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            
            <div className="pt-16 grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-white/5">
                <div className="space-y-1">
                  <p className="text-2xl font-semibold text-white">{stats.total}</p>
                  <p className="text-xs font-medium text-zinc-600">Assigned Tracks</p>
               </div>
                <div className="space-y-1">
                  <p className="text-2xl font-semibold text-white">{stats.completed}</p>
                  <p className="text-xs font-medium text-zinc-600">Completed</p>
               </div>
               <div className="space-y-1">
                  <p className="text-2xl font-semibold text-white">{stats.avgProgress}%</p>
                  <p className="text-xs font-medium text-zinc-600">Average Progress</p>
               </div>
               <div className="space-y-1">
                  <p className="text-2xl font-semibold text-white">24/7</p>
                  <p className="text-xs font-medium text-zinc-600">Expert Support</p>
               </div>
            </div>
         </div>
         <div className="mt-12 flex flex-col md:flex-row items-center justify-between text-[#6A6F73] text-sm font-medium px-8">
            <p>© 2026 Lumina LMS. Powering corporate excellence.</p>
            <div className="flex gap-8 mt-4 md:mt-0">
               <span className="hover:text-[#111] cursor-pointer transition-colors">Privacy Policy</span>
               <span className="hover:text-[#111] cursor-pointer transition-colors">Terms of Service</span>
               <span className="hover:text-[#111] cursor-pointer transition-colors">Support</span>
            </div>
         </div>
      </section>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatCard({ label, value, icon, color, isProgress = false }: any) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-[#F26522]/5 text-[#F26522]',
  };

  return (
    <Card className="saas-card saas-card-glow saas-hover-lift p-8 group border-b-4 border-b-transparent hover:border-b-[#F26522]">
      <div className="flex items-center justify-between mb-6">
        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300", colorMap[color])}>
          {icon}
        </div>
        <div className="p-2 bg-[#F8F9FA] rounded-xl">
           <BarChart3 className="w-4 h-4 text-[#eee]" />
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#6A6F73] tracking-wider">{label}</p>
        <p className="text-4xl font-semibold text-[#111] tracking-tight">{value}</p>
      </div>
      {isProgress && (
        <div className="mt-6 h-1.5 w-full bg-[#F8F9FA] rounded-full overflow-hidden">
           <div className="h-full bg-[#F26522] rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(242,101,34,0.4)]" style={{ width: value }} />
        </div>
      )}
    </Card>
  );
}

function ContinueCard({ course }: { course: any }) {
  const progress = course.status === 'completed' ? 100 : 
                   course.total_modules > 0 ? Math.round((course.completed_modules / course.total_modules) * 100) : 0;
  
  return (
    <Link href={`/courses/${course.id}`}>
      <Card className="saas-card saas-card-glow saas-hover-lift flex h-56 group border-r-4 border-r-transparent hover:border-r-[#F26522]">
        <div className="w-[180px] relative h-full bg-[#F8F9FA] flex-shrink-0 overflow-hidden">
          <img 
            src={course.thumbnail_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60'} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            alt={course.title}
          />
          <div className="absolute inset-0 bg-black/5" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 backdrop-blur-sm">
             <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-[#F26522] shadow-xl">
                <PlayCircle className="w-6 h-6" />
             </div>
          </div>
        </div>
        <div className="flex-1 p-8 flex flex-col justify-between">
          <div>
            <Badge className="bg-[#F26522]/10 text-[#F26522] border-none text-[10px] font-semibold tracking-wider mb-3 rounded-lg px-3 py-1">
              Active
            </Badge>
            <h3 className="text-2xl font-semibold text-[#111] line-clamp-1 group-hover:text-[#F26522] transition-colors tracking-tight">{course.title}</h3>
            <p className="text-[#6A6F73] text-sm font-medium mt-1">Continue where you left off</p>
          </div>
          
          <div className="space-y-5">
            <div className="space-y-2">
               <div className="flex justify-between text-[11px] font-semibold text-[#6A6F73] tracking-wider">
                  <span>Progress</span>
                  <span className="text-[#F26522]">{progress}%</span>
               </div>
               <div className="h-2 w-full bg-[#F8F9FA] rounded-full overflow-hidden border border-[#eee]/50">
                  <div className="h-full bg-gradient-to-r from-[#F26522] to-[#FF9E67] rounded-full shadow-[0_0_8px_rgba(242,101,34,0.3)]" style={{ width: `${progress}%` }} />
               </div>
            </div>
            <div className="h-12 px-8 bg-[#111] hover:bg-black text-white rounded-xl text-xs font-semibold gap-3 flex items-center justify-center transition-all shadow-lg hover:shadow-black/20 tracking-wider">
               Resume <PlayCircle className="w-4 h-4" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function CourseCard({ course }: { course: any }) {
  const progress = course.status === 'completed' ? 100 : 
                   course.total_modules > 0 ? Math.round((course.completed_modules / course.total_modules) * 100) : 0;

  return (
    <Link href={`/courses/${course.id}`}>
      <Card className="saas-card saas-card-glow saas-hover-lift cursor-pointer h-full flex flex-col group">
        <div className="relative aspect-video overflow-hidden">
          <img 
            src={course.thumbnail_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60'} 
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute top-4 right-4">
             <Badge className={cn("border-none shadow-xl font-semibold px-4 py-1.5 rounded-xl text-[10px] tracking-wider", 
               course.status === 'completed' ? 'bg-emerald-500 text-white' : 
               progress > 0 ? 'bg-blue-500 text-white' : 'bg-[#EAEAEA] text-[#6A6F73]')}>
               {course.status === 'completed' ? 'Completed' : progress > 0 ? 'In Progress' : 'Pending'}
             </Badge>
          </div>
          <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-500">
             <div className="h-10 w-full bg-white text-[#111] rounded-xl flex items-center justify-center text-[10px] font-semibold tracking-wider shadow-xl">
                Start
             </div>
          </div>
        </div>

        <CardContent className="p-7 flex-1 flex flex-col">
          <div className="flex items-center gap-3 mb-4">
             <div className="px-3 py-1 bg-[#F8F9FA] rounded-lg border border-[#eee] flex items-center gap-1.5">
                <List className="w-3 h-3 text-[#F26522]" />
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#6A6F73]">{course.total_modules} Modules</span>
             </div>
             {progress > 0 && progress < 100 && (
                <div className="px-3 py-1 bg-[#F26522]/5 rounded-lg border border-[#F26522]/10 flex items-center gap-1.5">
                   <Clock className="w-3 h-3 text-[#F26522]" />
                   <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26522]">In Progress</span>
                </div>
             )}
          </div>
          <h3 className="text-xl font-bold text-[#111] leading-snug line-clamp-2 group-hover:text-[#F26522] transition-colors mb-6 tracking-tight">
            {course.title}
          </h3>
          
          <div className="mt-auto pt-5 border-t border-[#eee] flex items-center justify-between">
             <div className="space-y-1">
                <p className="text-[10px] font-bold text-[#6A6F73] uppercase tracking-widest">Progress</p>
                <div className="flex items-center gap-3">
                   <div className="w-20 h-1.5 bg-[#F8F9FA] rounded-full overflow-hidden border border-[#eee]/50">
                      <div className="h-full bg-[#F26522] rounded-full" style={{ width: `${progress}%` }} />
                   </div>
                   <span className="text-sm font-bold text-[#111]">{progress}%</span>
                </div>
             </div>
             <div className="w-12 h-12 rounded-2xl bg-[#F8F9FA] text-[#6A6F73] group-hover:bg-[#F26522] group-hover:text-white group-hover:rotate-12 transition-all duration-300 flex items-center justify-center shadow-inner">
                <ChevronRight className="w-6 h-6" />
             </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}