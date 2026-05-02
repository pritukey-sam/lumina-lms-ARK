'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users, User, BookOpen, Activity, Plus, Mail, UserPlus,
  TrendingUp, CheckCircle2, Clock, Upload, Trophy,
  Bot, Sparkles, Send, X, Loader2, ArrowUpRight,
  BarChart3, PieChart, Zap, RefreshCw, CreditCard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [statsData, activityData] = await Promise.all([
        api.common.getStats(),
        api.dashboard.getActivity(),
      ]);
      setStats(statsData);
      setActivity(activityData);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }

    // Load analytics separately (heavier)
    try {
      setAnalyticsLoading(true);
      const analyticsData = await api.dashboard.getAnalytics();
      setAnalytics(analyticsData);
    } catch (error) { console.error(error); }
    finally { setAnalyticsLoading(false); }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const completionRate = stats ? Math.round((stats.completedAssignments / Math.max(stats.totalAssignments, 1)) * 100) : 0;

  return (
    <div className="space-y-10 animate-in fade-in duration-500 saas-glow-bg -m-6 p-6 md:-m-12 md:p-12 min-h-screen">

      {/* Payment Banner for PAID plans */}
      {user?.plan_type === 'paid' && user?.payment_status !== 'completed' && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border border-amber-200 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-amber-900">Payment Pending</h3>
              <p className="text-amber-700 text-sm font-medium">Your monthly subscription of <span className="text-amber-900 font-bold">₹{user.plan_price || 0}</span> is due.</p>
            </div>
          </div>
          <Button 
            onClick={() => router.push('/payment')}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-8 h-12 rounded-xl shadow-lg shadow-amber-600/10"
          >
            PAY NOW
          </Button>
        </motion.div>
      )}

      {/* 1. TOP HEADER (SMART OVERVIEW) */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">Overview of learning activity and performance</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-4 lg:mt-0">
           <CreateCourseDialog onCreated={fetchAll} />
           <CreateUserDialog onCreated={fetchAll} />
           <RequestAssignmentDialog onRequested={fetchAll} />
        </div>
      </div>

      {/* 2. KPI CARDS (FIRST ROW) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Courses" value={stats?.totalCourses} icon={<BookOpen className="w-4 h-4" />} />
        <StatCard title="Total Employees" value={stats?.totalUsers} icon={<Users className="w-4 h-4" />} />
        <StatCard title="Active Assignments" value={stats?.totalAssignments} icon={<Activity className="w-4 h-4" />} />
        <StatCard title="Completion Rate" value={`${completionRate}%`} icon={<CheckCircle2 className="w-4 h-4" />} />
      </div>

      {/* 3. MAIN ANALYTICS SECTION (SECOND ROW) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl">
            <CardHeader className="border-b border-gray-100 p-5">
              <CardTitle className="text-base font-bold text-gray-900">Course Performance</CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {analyticsLoading ? (
                <div className="space-y-3">
                  {[1,2,3].map(i => <div key={i} className="h-10 bg-gray-50 rounded-lg animate-pulse" />)}
                </div>
              ) : analytics?.completionRate?.length > 0 ? (
                <div className="space-y-5">
                  {analytics.completionRate.map((course: any) => {
                    const pct = course.total > 0 ? Math.round((course.completed / course.total) * 100) : 0;
                    return (
                      <div key={course.title} className="space-y-1.5">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-gray-900 truncate max-w-[300px]">{course.title}</span>
                          <span className="text-gray-500 text-xs font-medium">{pct}% ({course.completed}/{course.total})</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#F26522] rounded-full transition-all duration-1000" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500 text-sm">No course data</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl h-full">
            <CardHeader className="border-b border-gray-100 p-5">
              <CardTitle className="text-base font-bold text-gray-900">Learning Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-5">
               {analyticsLoading ? (
                  <div className="h-32 bg-gray-50 rounded-lg animate-pulse" />
               ) : analytics?.userGrowth?.length > 0 ? (
                  <LineChart data={analytics.userGrowth} color="#F26522" />
               ) : (
                  <div className="py-8 text-center text-gray-500 text-sm">No activity data</div>
               )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 4. COURSE INSIGHTS (THIRD ROW) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performing */}
        <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl">
          <CardHeader className="border-b border-gray-100 p-5">
             <CardTitle className="text-base font-bold text-gray-900">Top Performing Courses</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
             <div className="divide-y divide-gray-100">
               {(() => {
                 const sorted = [...(analytics?.completionRate || [])].map(c => ({
                   ...c, pct: c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0
                 })).sort((a, b) => b.pct - a.pct);
                 const topCourses = sorted.slice(0, 3);
                 return topCourses.length > 0 ? topCourses.map(c => (
                   <div key={c.title} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                     <div>
                       <p className="text-sm font-bold text-gray-900">{c.title}</p>
                       <p className="text-xs text-gray-500">{c.total} Assigned Users</p>
                     </div>
                     <div className="text-right">
                       <span className="text-emerald-600 font-bold text-sm">{c.pct}%</span>
                       <p className="text-[10px] text-gray-400 font-medium">Completion</p>
                     </div>
                   </div>
                 )) : <div className="p-6 text-center text-sm text-gray-500">Not enough data</div>;
               })()}
             </div>
          </CardContent>
        </Card>

        {/* Low Performing */}
        <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl">
          <CardHeader className="border-b border-gray-100 p-5">
             <CardTitle className="text-base font-bold text-gray-900">Low Performing Courses</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
             <div className="divide-y divide-gray-100">
               {(() => {
                 const sorted = [...(analytics?.completionRate || [])].map(c => ({
                   ...c, pct: c.total > 0 ? Math.round((c.completed / c.total) * 100) : 0
                 })).sort((a, b) => b.pct - a.pct);
                 const lowCourses = sorted.slice(-3).reverse();
                 return lowCourses.length > 0 ? lowCourses.map(c => (
                   <div key={c.title} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                     <div>
                       <p className="text-sm font-bold text-gray-900">{c.title}</p>
                       <p className="text-xs text-gray-500">{c.total} Assigned Users</p>
                     </div>
                     <div className="text-right">
                       <span className="text-red-500 font-bold text-sm">{c.pct}%</span>
                       <p className="text-[10px] text-gray-400 font-medium">Completion</p>
                     </div>
                   </div>
                 )) : <div className="p-6 text-center text-sm text-gray-500">Not enough data</div>;
               })()}
             </div>
          </CardContent>
        </Card>
      </div>

      {/* 5, 6, 7. RECENT ACTIVITY, ASSIGNMENT OVERVIEW, QUICK ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Activity */}
        <div className="lg:col-span-2">
           <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl h-full">
             <CardHeader className="border-b border-gray-100 p-5">
               <CardTitle className="text-base font-bold text-gray-900">Recent Activity</CardTitle>
             </CardHeader>
             <CardContent className="p-0 max-h-[300px] overflow-y-auto custom-scrollbar">
                {loading ? (
                  <div className="p-6 text-center text-gray-400 text-sm animate-pulse">Loading activity...</div>
                ) : activity.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {activity.map((item, i) => (
                      <div key={i} className="p-4 flex items-start gap-3 hover:bg-gray-50 transition-colors">
                        <div className="mt-0.5 text-gray-400 bg-gray-100 p-1.5 rounded-md"><Activity className="w-3.5 h-3.5" /></div>
                        <div>
                          <p className="text-sm text-gray-800 font-medium">{item.message}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{item.time ? new Date(item.time).toLocaleString() : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 text-center text-gray-400 text-sm">No recent activity</div>
                )}
             </CardContent>
           </Card>
        </div>

        <div className="space-y-6">
           <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl">
             <CardHeader className="border-b border-gray-100 p-4">
               <CardTitle className="text-sm font-bold text-gray-900">Assignment Overview</CardTitle>
             </CardHeader>
             <CardContent className="p-4 space-y-3">
               <div className="flex justify-between items-center">
                 <span className="text-sm text-gray-600">Total Assigned</span>
                 <span className="font-bold text-gray-900">{stats?.totalAssignments || 0}</span>
               </div>
               <div className="flex justify-between items-center">
                 <span className="text-sm text-gray-600">Completed</span>
                 <span className="font-bold text-emerald-600">{stats?.completedAssignments || 0}</span>
               </div>
               <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                 <span className="text-sm text-gray-600">Pending Submissions</span>
                 <span className="font-bold text-[#F26522]">{stats?.totalSubmissions || 0}</span>
               </div>
             </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatCard({ title, value, icon }: any) {
  return (
    <Card className="bg-white border-[#E5E7EB] shadow-sm rounded-xl p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-center text-gray-500">
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{title}</p>
          <div className="text-2xl font-bold text-gray-900 mt-0.5">{value ?? 0}</div>
        </div>
      </div>
    </Card>
  );
}

function LineChart({ data, color }: any) {
  if (!data?.length) return <div className="h-full flex items-center justify-center text-[#EAEAEA] font-bold">NO TELEMETRY</div>;
  const max = Math.max(...data.map((d: any) => d.count), 10);
  const w = 100 / (data.length - 1 || 1);
  const points = data.map((d: any, i: number) => {
    const x = i * w;
    const y = 100 - (d.count / max) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="relative h-64 w-full group">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`grad-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.1" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={`M 0,100 L ${points} L 100,100 Z`}
          fill={`url(#grad-${color.replace('#','')})`}
          className="transition-all duration-1000 ease-in-out"
        />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="transition-all duration-1000 ease-in-out"
        />
        {data.map((d: any, i: number) => (
          <circle
            key={i}
            cx={i * w}
            cy={100 - (d.count / max) * 100}
            r="2"
            fill="white"
            stroke={color}
            strokeWidth="1.5"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex justify-between text-[9px] font-bold text-[#6A6F73] px-2 pt-3 border-t border-[#EAEAEA] bg-white/50">
        {data.map((d: any, i: number) => <span key={i} className="uppercase ">{d.month?.split('-')[1]}</span>)}
      </div>
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-[#EAEAEA] gap-4">
      <div className="w-16 h-16 rounded-full bg-[#F8F9FA] flex items-center justify-center shadow-inner">{icon}</div>
      <p className="text-xs font-bold text-[#6A6F73]">{message}</p>
    </div>
  );
}

function AIInsightsPanel({ stats, analytics }: { stats: any; analytics: any }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([
    { role: 'ai', content: "Hi! I'm Lumina AI. Ask me anything about your LMS performance, user activity, or system insights." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const contextPrompt = `System context: Total users: ${stats?.totalUsers || 0}, Total courses: ${stats?.totalCourses || 0}, Total assignments: ${stats?.totalAssignments || 0}, Submissions: ${stats?.totalSubmissions || 0}. Question: ${userMsg}`;
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ module_id: 1, user_question: contextPrompt })
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: 'ai', content: data.answer || 'No response received.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Connection error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`fixed bottom-8 right-8 w-14 h-14 bg-[#F26522] rounded-2xl flex items-center justify-center text-white shadow-xl shadow-[#F26522]/30 hover:scale-110 active:scale-95 transition-all z-40 ${open ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <Sparkles className="w-6 h-6" />
      </button>

      <div className={`fixed bottom-6 right-6 w-96 h-[500px] max-h-[80vh] bg-white border border-[#EAEAEA] rounded-3xl shadow-2xl flex flex-col z-50 transition-all duration-300 origin-bottom-right ${open ? 'scale-100 opacity-100' : 'scale-75 opacity-0 pointer-events-none'}`}>
        <div className="flex items-center justify-between p-5 border-b border-[#EAEAEA] bg-[#F8F9FA] rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#F26522] rounded-xl flex items-center justify-center shadow-lg shadow-[#F26522]/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-[#111] text-sm">Lumina AI</p>
              <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" /> Online
              </p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-xl bg-white border border-[#EAEAEA] flex items-center justify-center text-[#6A6F73] hover:text-[#111] transition-all shadow-sm">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${msg.role === 'user' ? 'bg-[#F8F9FA] border border-[#EAEAEA]' : 'bg-[#F26522]'}`}>
                {msg.role === 'user' ? <User className="w-4 h-4 text-[#6A6F73]" /> : <Bot className="w-4 h-4 text-white" />}
              </div>
              <div className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-[#111] text-white rounded-tr-sm' : 'bg-[#F8F9FA] text-[#111] border border-[#EAEAEA] rounded-tl-sm font-medium'}`}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#F26522]/50 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-[#F8F9FA] border border-[#EAEAEA] p-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5 shadow-sm">
                {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 bg-[#F26522] rounded-full animate-bounce" style={{animationDelay: `${i*0.15}s`}} />)}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#EAEAEA]">
          <div className="flex items-center gap-2 bg-[#F8F9FA] rounded-2xl px-4 pr-2 border border-[#EAEAEA] focus-within:border-[#F26522] transition-colors">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask about your LMS..."
              className="flex-1 bg-transparent py-3.5 text-sm text-[#111] focus:outline-none placeholder:text-[#6A6F73] font-medium"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="w-10 h-10 bg-[#F26522] hover:bg-[#D54D10] disabled:opacity-40 rounded-xl flex items-center justify-center text-white transition-all flex-shrink-0 shadow-lg shadow-[#F26522]/20"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Dialogs ─────────────────────────────────────────────────────────────────────

function CreateUserDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '', name: '', role: 'employee' });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createUser(formData);
      toast.success('User created successfully');
      setOpen(false);
      setFormData({ email: '', password: '', name: '', role: 'employee' });
      onCreated();
    } catch (error: any) { toast.error(error.message || 'Creation failed'); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="h-9 border-[#EAEAEA] bg-white text-[#111] hover:bg-[#F8F9FA] rounded-md font-medium transition-all shadow-sm gap-2">
          <UserPlus className="w-4 h-4" /> Add User
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Add User</DialogTitle>
          <p className="text-[#6A6F73] text-sm font-medium">Add a new member to the platform.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Full Name</Label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl focus:ring-[#F26522]/20" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Role</Label>
              <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl h-12 px-4 text-[#111] focus:outline-none focus:ring-2 ring-[#F26522]/20 text-sm font-medium appearance-none">
                <option value="employee">Employee</option>
                <option value="hr">HR Specialist</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Email</Label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73]" />
              <Input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl pl-11 focus:ring-[#F26522]/20" placeholder="name@company.com" />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Password</Label>
            <Input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl focus:ring-[#F26522]/20" placeholder="••••••••" />
          </div>
          <Button type="submit" className="w-full bg-[#F26522] text-white hover:bg-[#D54D10] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20">ADD USER</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CreateCourseDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', thumbnail_url: '' });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createCourse(formData);
      toast.success('Course created!');
      setOpen(false);
      setFormData({ title: '', description: '', thumbnail_url: '' });
      onCreated();
    } catch (error: any) { toast.error(error.message || 'Failed'); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button size="sm" className="h-9 bg-[#F26522] hover:bg-[#D54D10] text-white rounded-md font-medium transition-all shadow-sm gap-2">
          <BookOpen className="w-4 h-4" /> New Course
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Add Course</DialogTitle>
          <p className="text-[#6A6F73] text-sm font-medium">Build a new learning experience.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Course Title</Label>
            <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl focus:ring-[#F26522]/20" placeholder="e.g. Advanced System Architecture" />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Description</Label>
            <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl p-4 text-[#111] focus:outline-none focus:ring-2 ring-[#F26522]/20 min-h-[120px] text-sm font-medium" placeholder="Describe the learning objectives..." />
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Thumbnail URL</Label>
            <Input value={formData.thumbnail_url} onChange={e => setFormData({...formData, thumbnail_url: e.target.value})} className="bg-[#F8F9FA] border-[#EAEAEA] h-12 rounded-xl focus:ring-[#F26522]/20" placeholder="https://images.unsplash.com/..." />
          </div>
          <Button type="submit" className="w-full bg-[#F26522] text-white hover:bg-[#D54D10] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20">ADD COURSE</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RequestAssignmentDialog({ onRequested }: { onRequested: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [hrMembers, setHrMembers] = useState<any[]>([]);
  const [formData, setFormData] = useState({ user_id: '', course_id: '', hr_id: '' });

  useEffect(() => {
    if (open) {
      const loadData = async () => {
        try {
          const [allUsers, allCourses] = await Promise.all([
            api.admin.getUsers(),
            api.common.getCourses()
          ]);
          setUsers(allUsers.filter((u: any) => u.role === 'employee'));
          setHrMembers(allUsers.filter((u: any) => u.role === 'hr'));
          setCourses(allCourses);
        } catch (error) {
          console.error(error);
          toast.error("Failed to load assignment data");
        }
      };
      loadData();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.user_id || !formData.course_id || !formData.hr_id) {
      return toast.error("Please fill all fields");
    }
    try {
      setLoading(true);
      await api.assignments.request({
        user_id: parseInt(formData.user_id),
        course_id: parseInt(formData.course_id),
        hr_id: parseInt(formData.hr_id)
      });
      toast.success("Assignment request sent to HR");
      setOpen(false);
      setFormData({ user_id: '', course_id: '', hr_id: '' });
      onRequested();
    } catch (error: any) {
      toast.error(error.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="h-9 border-[#EAEAEA] bg-white text-[#111] hover:bg-[#F8F9FA] rounded-md font-medium transition-all shadow-sm gap-2">
           <Send className="w-4 h-4" /> Assign Course
        </Button>
      } />

      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-8 rounded-[2rem] shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Assign Course</DialogTitle>
          <p className="text-[#6A6F73] text-sm font-medium">Assign a course to an employee.</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 pt-6">
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Select Employee</Label>
            <select 
              value={formData.user_id} 
              onChange={e => setFormData({...formData, user_id: e.target.value})} 
              className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl h-12 px-4 text-[#111] focus:outline-none focus:ring-2 ring-[#F26522]/20 text-sm font-medium appearance-none"
            >
              <option value="">Choose employee...</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Select Course</Label>
            <select 
              value={formData.course_id} 
              onChange={e => setFormData({...formData, course_id: e.target.value})} 
              className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl h-12 px-4 text-[#111] focus:outline-none focus:ring-2 ring-[#F26522]/20 text-sm font-medium appearance-none"
            >
              <option value="">Choose course...</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-bold uppercase text-[#6A6F73] tracking-widest">Select HR Reviewer</Label>
            <select 
              value={formData.hr_id} 
              onChange={e => setFormData({...formData, hr_id: e.target.value})} 
              className="w-full bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl h-12 px-4 text-[#111] focus:outline-none focus:ring-2 ring-[#F26522]/20 text-sm font-medium appearance-none"
            >
              <option value="">Choose HR member...</option>
              {hrMembers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-[#F26522] text-white hover:bg-[#D54D10] h-14 rounded-2xl font-bold text-lg shadow-xl shadow-[#F26522]/20">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'SEND ASSIGNMENT REQUEST'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}