'use client';

import React, { useEffect, useState, use } from 'react';
import { api } from '@/lib/api';
import Layout from '@/components/Layout';
import { 
  ChevronRight, PlayCircle, FileText, Trophy, 
  Bookmark, CheckCircle2, Circle, ArrowLeft,
  Home, Book, Sparkles, Bot, Zap, Clock, Info,
  User, X, Send, GraduationCap, Lock
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export default function ModuleLayout({ 
  children, 
  params 
}: { 
  children: React.ReactNode, 
  params: Promise<{ id: string, moduleId: string }> 
}) {
  const { id, moduleId } = use(params);
  const pathname = usePathname();
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [allModules, setAllModules] = useState<any[]>([]);
  const [module, setModule] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [progress, setProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [moduleId, pathname]);

  const fetchData = async () => {
    const courseIdNum = parseInt(id);
    const moduleIdNum = parseInt(moduleId);
    
    if (isNaN(courseIdNum) || isNaN(moduleIdNum)) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [moduleData, courseData, progressData] = await Promise.all([
        api.common.getModule(moduleIdNum),
        api.common.getCourse(courseIdNum),
        api.employee.getModuleProgressDetail(courseIdNum, moduleIdNum)
      ]);
      setModule(moduleData);
      setCourse(courseData);
      setProgress(progressData);
      setAllModules(courseData.modules || []);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const isAdmin = currentUser?.role === 'admin';
  const isManagePage = pathname.includes('/manage');

  useEffect(() => {
    const isActuallyAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
    if (isActuallyAdmin && !isManagePage && !loading) {
      router.replace(`/courses/${id}/modules/${moduleId}/manage`);
    }
  }, [currentUser, isManagePage, loading, id, moduleId, router]);

  if (loading && !module) return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F9FAFB] space-y-6">
        <div className="w-16 h-16 border-4 border-t-[#F26522] border-[#EAEAEA] rounded-full animate-spin" />
        <p className="text-[#6A6F73] font-bold uppercase tracking-[0.2em] text-xs">Syncing Unit</p>
      </div>
    </Layout>
  );

  const navItems = [
    { label: 'Video', icon: PlayCircle, path: `/courses/${id}/modules/${moduleId}/video`, completed: progress?.video_completed },
    { label: 'Notes', icon: FileText, path: `/courses/${id}/modules/${moduleId}/materials`, completed: progress?.notes_completed },
    { label: 'Deliverable', icon: Bookmark, path: `/courses/${id}/modules/${moduleId}/assignment`, completed: progress?.assignment_submitted },
    { label: 'Quiz', icon: Trophy, path: `/courses/${id}/modules/${moduleId}/quiz`, completed: progress?.quiz_completed },
  ];

  if (isManagePage) return <Layout>{children}</Layout>;

  const isQuizPage = pathname.endsWith('/quiz');

  return (
    <Layout>
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6 space-y-6">
        {!isQuizPage && (
          <nav className="flex items-center gap-2 text-sm text-gray-500 font-medium">
            <Link href="/courses" className="hover:text-[#F26522] transition-colors">Courses</Link>
            <ChevronRight className="w-4 h-4" />
            <Link href={`/courses/${id}`} className="hover:text-[#F26522] transition-colors">{course?.title}</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-gray-900">{module?.title}</span>
          </nav>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* LEFT: MAIN CONTENT (70%) */}
          <div className="flex-1 lg:max-w-[70%] min-w-0 space-y-4">
             {/* Tabs instead of big buttons */}
             {!isQuizPage && (
               <div className="flex items-center gap-6 border-b border-gray-200">
                 {navItems.map((item) => {
                    const isActive = pathname === item.path;
                    return (
                      <Link key={item.path} href={item.path}>
                         <div className={cn(
                           "pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2",
                           isActive 
                             ? "border-[#F26522] text-[#F26522]" 
                             : "border-transparent text-gray-500 hover:text-gray-900"
                         )}>
                            <item.icon className="w-4 h-4" />
                            {item.label === 'Deliverable' ? 'Task' : item.label}
                            {item.completed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                         </div>
                      </Link>
                    )
                 })}
               </div>
             )}
             
             {/* Page Content */}
             <div className="pt-2">
                {children}
             </div>
          </div>

          {/* RIGHT: SIDEBAR (30%) */}
          {!isQuizPage && (
            <div className="w-full lg:w-[30%] flex-shrink-0 space-y-6">
               <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <h3 className="font-semibold text-gray-900">Course Content</h3>
                  </div>
                  <div className="divide-y divide-gray-200">
                     {allModules.map((m, idx) => {
                       const isCurrent = parseInt(moduleId) === m.id;
                       const isLocked = idx > 0 && !(allModules[idx-1].progress?.is_completed);
                       
                       return (
                         <div key={m.id}>
                            <Link href={isLocked ? '#' : `/courses/${id}/modules/${m.id}/video`} className="block">
                               <div className={cn(
                                 "p-4 transition-colors flex gap-3",
                                 isCurrent 
                                   ? "bg-gray-100" 
                                   : isLocked 
                                     ? "opacity-50 cursor-not-allowed bg-white"
                                     : "hover:bg-gray-50 bg-white"
                               )}>
                                  <div className="mt-0.5">
                                    {isLocked ? (
                                       <Lock className="w-4 h-4 text-gray-400" />
                                    ) : m.progress?.is_completed ? (
                                       <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                    ) : (
                                       <Circle className="w-4 h-4 text-gray-300" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                     <h4 className={cn("text-sm font-medium", isCurrent ? "text-gray-900" : "text-gray-700")}>
                                       {idx + 1}. {m.title}
                                     </h4>
                                     <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <PlayCircle className="w-3 h-3" /> {m.video_count || 0}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="w-3 h-3" /> {m.duration_minutes || 0}m
                                        </span>
                                     </div>
                                  </div>
                               </div>
                            </Link>
                         </div>
                       );
                     })}
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>
      {!isQuizPage && <AIAssistant moduleId={parseInt(moduleId)} />}
    </Layout>
  );
}

function AIAssistant({ moduleId }: { moduleId: number }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([
    { role: 'ai', content: "Hi! I'm Lumina AI. I have the full context of this unit. How can I assist your learning today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);
    try {
      const data = await api.ai.ask(moduleId, userMsg);
      setMessages(prev => [...prev, { role: 'ai', content: data.answer }]);
    } catch (e: any) {
      toast.error('AI failed to respond');
      setMessages(prev => [...prev, { role: 'ai', content: 'Connection error. Please try again.' }]);
    } finally { setIsLoading(false); }
  };

  return (
    <>
      <button 
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-10 right-10 w-20 h-20 bg-gradient-to-tr from-[#F26522] to-[#FF8C00] rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-[#F26522]/30 hover:scale-110 active:scale-95 transition-all z-40",
          open ? 'scale-0' : 'scale-100'
        )}
      >
        <Bot className="w-10 h-10" />
      </button>

      <div className={cn(
        "fixed bottom-4 right-4 md:bottom-10 md:right-10 w-[calc(100%-2rem)] md:w-[450px] h-[700px] max-h-[85vh] bg-white border border-[#EAEAEA] rounded-[3rem] shadow-2xl flex flex-col z-50 transform transition-all duration-500 origin-bottom-right",
        open ? 'scale-100 opacity-100 translate-y-0' : 'scale-75 opacity-0 translate-y-10 pointer-events-none'
      )}>
        <div className="flex items-center justify-between p-8 border-b border-[#EAEAEA] bg-[#F8F9FA]/50 rounded-t-[3rem]">
          <div className="flex items-center gap-4">
             <div className="w-14 h-14 bg-[#F26522]/10 rounded-2xl flex items-center justify-center text-[#F26522] shadow-inner">
                <Bot className="w-7 h-7 fill-current" />
             </div>
             <div>
                <h3 className="text-xl font-bold text-[#111]  tracking-tight">Lumina AI</h3>
                 <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">Active Analysis</span>
                 </div>
             </div>
          </div>
          <button onClick={() => setOpen(false)} className="w-10 h-10 rounded-xl bg-[#F8F9FA] border border-[#EAEAEA] flex items-center justify-center text-[#6A6F73] hover:text-[#111] transition-all">
             <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-white">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex gap-4 max-w-[90%]", msg.role === 'user' ? 'ml-auto flex-row-reverse' : '')}>
              <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-all", msg.role === 'user' ? 'bg-[#111] text-white' : 'bg-[#F26522] text-white')}>
                {msg.role === 'user' ? <User className="w-5 h-5" /> : <Sparkles className="w-5 h-5 fill-current" />}
              </div>
              <div className={cn(
                "p-5 rounded-[1.5rem] text-sm leading-relaxed font-medium shadow-sm",
                msg.role === 'user' ? 'bg-[#F8F9FA] text-[#111] rounded-tr-sm' : 'bg-white border border-[#EAEAEA] text-[#111] rounded-tl-sm'
              )}>
                {msg.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-4 max-w-[90%] animate-pulse">
              <div className="w-10 h-10 rounded-2xl bg-[#F26522]/50 flex items-center justify-center shrink-0 shadow-sm text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-[#F8F9FA] p-5 rounded-[1.5rem] rounded-tl-sm w-20 h-14 flex items-center justify-center gap-1.5 border border-[#EAEAEA]">
                <div className="w-2 h-2 bg-[#F26522] rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-[#F26522] rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 bg-[#F26522] rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-[#EAEAEA] bg-[#F8F9FA]/30 rounded-b-[3rem]">
           <div className="relative flex items-center group">
             <input 
               type="text" 
               value={input} 
               onChange={e => setInput(e.target.value)} 
               onKeyDown={e => e.key === 'Enter' && handleSend()} 
               placeholder="Synthesize knowledge..." 
               className="w-full h-16 bg-white border-2 border-[#EAEAEA] rounded-[1.5rem] pl-6 pr-16 text-[#111] font-bold focus:outline-none focus:border-[#F26522] focus:ring-4 focus:ring-[#F26522]/5 transition-all shadow-sm group-hover:border-[#F26522]/30" 
             />
             <button 
               onClick={handleSend} 
               disabled={!input.trim() || isLoading} 
               className="absolute right-2.5 w-11 h-11 bg-[#F26522] hover:bg-[#D54D10] rounded-xl flex items-center justify-center text-white transition-all shadow-lg shadow-[#F26522]/20 disabled:opacity-50"
             >
                <Send className="w-5 h-5" />
             </button>
           </div>
        </div>
      </div>
    </>
  );
}
