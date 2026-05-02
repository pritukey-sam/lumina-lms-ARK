'use client';

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2, XCircle, Clock, Users,
  BookOpen, ShieldCheck, Loader2, Inbox, Activity,
  Search, Filter, ChevronDown, UserPlus,
  AlertCircle, Trophy, TrendingUp, ArrowUpRight,
  RefreshCw, Calendar, Check, X, GraduationCap, Zap
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

function FilterDropdown({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  const selected = options.find(o => o.value === value);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="flex items-center gap-3 border border-[#EAEAEA] bg-white h-11 px-5 rounded-xl text-xs font-bold text-[#6A6F73] hover:bg-[#F8F9FA] transition-all shadow-sm">
        <Filter className="w-4 h-4 text-[#F26522]" />
        {label}: <span className="text-[#111]">{selected?.label || value}</span>
        <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open ? 'rotate-180' : '')} />
      </button>
      {open && (
        <div className="absolute top-full mt-2 left-0 w-56 bg-white border border-[#EAEAEA] rounded-2xl shadow-2xl z-50 py-2 animate-in fade-in-0 zoom-in-95 duration-150">
          {options.map(o => (
            <button key={o.value} onClick={() => { onChange(o.value); setOpen(false); }}
              className={cn(
                "w-full text-left px-5 py-3 text-xs font-bold transition-colors",
                value === o.value ? 'text-[#F26522] bg-[#F26522]/5' : 'text-[#6A6F73] hover:text-[#111] hover:bg-[#F8F9FA]'
              )}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [assignedCourses, setAssignedCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');

  const isHR = user?.role === 'hr';
  const isAdmin = user?.role === 'admin';

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const promises: Promise<any>[] = [api.assignments.getPending(), api.common.getStats()];
      if (isHR) promises.push(api.hr.getEmployeeProgress());
      const results = await Promise.all(promises);
      setRequests(results[0]);
      setStats(results[1]);
      if (isHR && results[2]) setAssignedCourses(results[2]);
    } catch (error: any) { toast.error("Sync failure: " + error.message); }
    finally { setLoading(false); }
  };

  const handleAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      setProcessingId(id);
      if (action === 'approve') { await api.assignments.approve(id); toast.success("Assignment authorized"); }
      else { await api.assignments.reject(id); toast.error("Assignment denied"); }
      fetchData();
    } catch (error: any) { toast.error(error.message || "Action failed"); }
    finally { setProcessingId(null); }
  };

  const filteredAssignments = assignedCourses.filter(a => {
    const matchesSearch = a.employee_name?.toLowerCase().includes(searchQuery.toLowerCase()) || a.course_title?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesCourse = courseFilter === 'all' || a.course_title === courseFilter;
    return matchesSearch && matchesStatus && matchesCourse;
  });

  const uniqueCourses = Array.from(new Set(assignedCourses.map(a => a.course_title))).filter(Boolean);
  const completionRate = stats ? Math.round((stats.completedAssignments / Math.max(stats.activeAssignments, 1)) * 100) : 0;

  return (
    <Layout>
      <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6A6F73]">Workflow Engine Status: Operational</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-[#111]">
              Assignments <span className="text-[#F26522] ">Central</span>
            </h1>
            <p className="text-[#6A6F73] text-lg font-medium max-w-2xl leading-relaxed">
              {isHR ? "Monitor, audit, and authorize enterprise course enrollments." : "Status tracking for curriculum authorization requests."}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={fetchData} variant="outline" className="border-[#EAEAEA] bg-white hover:bg-[#F8F9FA] text-[#111] rounded-2xl h-14 w-14 p-0 shadow-sm transition-all active:scale-95">
              <RefreshCw className={cn("w-5 h-5", loading ? 'animate-spin text-[#F26522]' : '')} />
            </Button>
            {isAdmin && <AdminAssignDialog onAssigned={fetchData} />}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <SummaryCard title="Live Enrollments" value={stats?.activeAssignments || stats?.totalAssignments || 0} icon={<BookOpen className="w-6 h-6" />} color="orange" trend="Current cycle" loading={loading} />
          <SummaryCard title="Verified Talent" value={stats?.totalEmployees || stats?.totalUsers || 0} icon={<Users className="w-6 h-6" />} color="blue" trend="Active workforce" loading={loading} />
          <SummaryCard title="Awaiting Review" value={requests.length} icon={<AlertCircle className="w-6 h-6" />} color="red" trend="Requires attention" highlight={requests.length > 0} loading={loading} />
          <SummaryCard title="Success Rate" value={`${completionRate}%`} icon={<Trophy className="w-6 h-6" />} color="emerald" trend="Credentialing velocity" loading={loading} />
        </div>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#111] flex items-center gap-4 uppercase  tracking-tight">
               Pending <span className="text-[#F26522]">Authorization</span>
               {requests.length > 0 && <Badge className="bg-[#F26522] text-white font-bold rounded-xl h-7 px-3 text-[10px] tracking-widest shadow-lg shadow-[#F26522]/20">{requests.length} Urgent</Badge>}
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => <div key={i} className="h-72 bg-white border border-[#EAEAEA] rounded-[3rem] animate-pulse shadow-sm" />)}
            </div>
          ) : requests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence>
                {requests.map((req) => (
                  <motion.div key={req.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} layout>
                    <Card className="bg-white border-[#EAEAEA] rounded-[3rem] overflow-hidden group hover:shadow-2xl transition-all duration-500 border-b-8 border-b-[#F26522]/10 h-full flex flex-col">
                      <CardHeader className="p-10 pb-0">
                        <div className="flex justify-between items-start mb-8">
                          <div className="w-14 h-14 bg-[#F26522]/5 rounded-2xl flex items-center justify-center text-[#F26522] shadow-inner transition-transform group-hover:rotate-12"><GraduationCap className="w-8 h-8 fill-current" /></div>
                          <Badge className="bg-amber-50 text-amber-600 border-amber-100 font-bold text-[9px] px-4 py-1.5 uppercase tracking-widest shadow-sm">Review Phase</Badge>
                        </div>
                        <CardTitle className="text-2xl font-bold text-[#111] tracking-tight leading-tight line-clamp-2">{req.course_title}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-10 pt-6 space-y-8 flex-1 flex flex-col">
                        <div className="space-y-4 flex-1">
                          <div className="flex items-center gap-5 p-4 bg-[#F8F9FA] rounded-2xl border border-[#EAEAEA] shadow-sm">
                            <div className="w-12 h-12 bg-white border border-[#EAEAEA] rounded-xl flex items-center justify-center font-bold text-[#111] text-sm shadow-sm">{req.user_name?.[0]?.toUpperCase()}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[9px] font-bold text-[#6A6F73] uppercase tracking-widest mb-1">Target Talent</p>
                              <p className="text-base font-bold text-[#111] truncate">{req.user_name}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-5 p-4 bg-[#F8F9FA] rounded-2xl border border-[#EAEAEA] shadow-sm">
                            <div className="w-12 h-12 bg-[#F26522]/5 border border-[#F26522]/10 rounded-xl flex items-center justify-center"><ShieldCheck className="w-6 h-6 text-[#F26522]" /></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[9px] font-bold text-[#6A6F73] uppercase tracking-widest mb-1">Initiating Admin</p>
                              <p className="text-base font-bold text-[#111] truncate">{req.admin_name}</p>
                            </div>
                          </div>
                        </div>
                        {isHR && (
                          <div className="flex gap-4 pt-4">
                            <Button disabled={processingId === req.id} onClick={() => handleAction(req.id, 'reject')} variant="outline"
                              className="flex-1 h-16 rounded-2xl border-[#EAEAEA] bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-100 text-[#6A6F73] font-bold text-[10px] uppercase tracking-widest shadow-sm transition-all group">
                              {processingId === req.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <><X className="w-5 h-5 mr-2 group-hover:scale-125 transition-transform" /> Deny</>}
                            </Button>
                            <Button disabled={processingId === req.id} onClick={() => handleAction(req.id, 'approve')}
                              className="flex-1 h-16 rounded-2xl bg-[#111] hover:bg-black text-white font-bold text-[10px] uppercase tracking-widest shadow-xl transition-all active:scale-95 group">
                              {processingId === req.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Check className="w-5 h-5 mr-2 text-[#F26522] group-hover:scale-125 transition-transform" /> Authorize</>}
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[4rem] border-2 border-dashed border-[#EAEAEA] shadow-inner">
              <div className="w-24 h-24 bg-[#F8F9FA] rounded-[2rem] flex items-center justify-center mb-8 shadow-sm transition-transform hover:rotate-12"><Inbox className="w-12 h-12 text-[#EAEAEA]" /></div>
              <p className="text-3xl font-bold text-[#111] uppercase  tracking-tighter">Queue Normalized</p>
              <p className="text-[#6A6F73] mt-3 font-bold uppercase text-[10px] tracking-[0.4em]">Zero tasks pending authorization</p>
            </div>
          )}
        </section>

        {isHR && (
          <section className="space-y-8 pt-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                 <p className="text-[10px] font-bold text-[#F26522] uppercase tracking-[0.3em]">Historical Audit</p>
                 <h2 className="text-3xl font-bold text-[#111] tracking-tight uppercase  leading-none">Global <span className="text-[#F26522]">Matrix</span></h2>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-hover:text-[#F26522] transition-colors" />
                  <Input placeholder="Employee ID or Course..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-white border-[#EAEAEA] text-xs font-bold h-12 w-72 pl-12 rounded-xl focus:ring-4 ring-[#F26522]/5 focus:border-[#F26522] transition-all shadow-sm" />
                </div>
                <FilterDropdown label="Phase" value={statusFilter} onChange={setStatusFilter}
                  options={[{ value: 'all', label: 'Universal' }, { value: 'completed', label: 'Certified' }, { value: 'in-progress', label: 'Active Study' }]} />
                <FilterDropdown label="Vertical" value={courseFilter} onChange={setCourseFilter}
                  options={[{ value: 'all', label: 'All Curriculums' }, ...uniqueCourses.map(c => ({ value: c, label: c }))]} />
              </div>
            </div>
            <div className="bg-white border border-[#EAEAEA] rounded-[3rem] overflow-hidden shadow-xl border-b-8 border-b-[#F26522]/5">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EAEAEA] bg-[#F8F9FA]/50">
                      <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Talent Resource</th>
                      <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Active Curriculum</th>
                      <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Deployment</th>
                      <th className="px-10 py-6 text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssignments.length > 0 ? filteredAssignments.map((row, i) => (
                      <tr key={i} className="group border-b border-[#EAEAEA] hover:bg-[#F26522]/5 transition-all">
                        <td className="px-10 py-6">
                          <div className="flex items-center gap-5">
                            <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#EAEAEA] flex items-center justify-center text-[11px] font-bold text-[#111] shadow-sm group-hover:border-[#F26522]/30">{row.employee_name?.[0]}</div>
                            <div>
                               <p className="text-base font-bold text-[#111] tracking-tight">{row.employee_name}</p>
                               <p className="text-[10px] font-bold text-[#6A6F73] uppercase">{row.employee_email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-6"><p className="text-sm font-bold text-[#111] max-w-[240px] truncate uppercase tracking-tight ">{row.course_title}</p></td>
                        <td className="px-10 py-6 text-xs font-bold text-[#6A6F73] uppercase tracking-widest">{new Date(row.assigned_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                        <td className="px-10 py-6">
                          <Badge className={cn(
                            "text-[9px] font-bold px-4 py-1.5 rounded-xl border-none shadow-sm uppercase tracking-widest",
                            row.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
                          )}>
                            {row.status === 'completed' ? 'Certified' : 'Live Session'}
                          </Badge>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={4} className="px-10 py-24 text-center text-[#6A6F73] font-bold text-lg uppercase  tracking-tighter opacity-20">No Records Synthesized</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}

function SummaryCard({ title, value, icon, color, trend, loading, highlight }: any) {
  const colorMap: Record<string, string> = {
    orange: 'text-[#F26522] bg-[#F26522]/5 border-[#F26522]/10',
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    red: 'text-red-600 bg-red-50 border-red-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  };
  return (
    <Card className={cn(
      "bg-white border border-[#EAEAEA] rounded-[2.5rem] overflow-hidden transition-all duration-300 hover:shadow-xl group",
      highlight ? 'ring-4 ring-red-500/5 border-red-100' : 'hover:border-[#F26522]/30'
    )}>
      <CardContent className="p-8 space-y-8">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-[#6A6F73] text-[9px] font-bold uppercase tracking-[0.2em]">{title}</p>
            {loading ? <div className="h-12 w-24 bg-[#F8F9FA] animate-pulse rounded-2xl" /> : <div className="text-4xl font-bold text-[#111]  tracking-tighter">{value}</div>}
          </div>
          <div className={cn("p-4 rounded-2xl shadow-inner transition-transform group-hover:scale-110", colorMap[color])}>{icon}</div>
        </div>
        <div className="flex items-center justify-between pt-6 border-t border-[#EAEAEA] border-dashed">
          <p className="text-[#6A6F73] text-[9px] font-bold uppercase tracking-widest">{trend}</p>
          <div className="w-6 h-6 bg-[#F8F9FA] rounded-lg flex items-center justify-center group-hover:bg-[#F26522]/10 group-hover:text-[#F26522] transition-colors"><ArrowUpRight className="w-3.5 h-3.5" /></div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminAssignDialog({ onAssigned }: { onAssigned: () => void }) {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [hrs, setHrs] = useState<any[]>([]);
  const [formData, setFormData] = useState({ user_id: '', course_id: '', hr_id: '' });

  useEffect(() => {
    if (open) {
      api.admin.getUsers().then((u: any[]) => {
        setUsers(u.filter(x => x.role === 'employee'));
        setHrs(u.filter(x => x.role === 'hr'));
      }).catch(console.error);
      api.common.getCourses().then(setCourses).catch(console.error);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.user_id || !formData.course_id || !formData.hr_id) return;
    try {
      await api.assignments.request({ user_id: parseInt(formData.user_id), course_id: parseInt(formData.course_id), hr_id: parseInt(formData.hr_id) });
      toast.success('Assignment request successfully dispatched');
      setOpen(false);
      onAssigned();
    } catch (error: any) { toast.error(error.message || 'Transmission failure'); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="bg-[#F26522] hover:bg-[#D54D10] text-white h-14 px-10 rounded-2xl font-bold shadow-2xl shadow-[#F26522]/20 transition-all hover:scale-105 active:scale-95 gap-3 uppercase tracking-widest text-[10px] ">
          <UserPlus className="w-5 h-5" /> Request Authorization
        </Button>
      } />
      <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-12 rounded-[3.5rem] shadow-2xl max-w-2xl">
        <DialogHeader>
          <div className="w-20 h-20 bg-[#F26522]/10 rounded-[2rem] flex items-center justify-center text-[#F26522] mb-8 shadow-inner"><Zap className="w-10 h-10 fill-current" /></div>
          <DialogTitle className="text-4xl font-bold  tracking-tighter uppercase leading-none">Initialize <span className="text-[#F26522]">Authorization</span></DialogTitle>
          <p className="text-[#6A6F73] text-sm font-bold uppercase tracking-widest mt-2">Dispatched curriculum enrollment request</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-8 pt-10">
          <div className="space-y-3">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73] ml-1">Select Human Resource</label>
            <select value={formData.user_id} onChange={e => setFormData({...formData, user_id: e.target.value})} required
              className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-16 px-6 text-[#111] focus:outline-none focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-base font-bold appearance-none transition-all shadow-sm">
              <option value="">Choose employee...</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73] ml-1">Target Curriculum</label>
            <select value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})} required
              className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-16 px-6 text-[#111] focus:outline-none focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-base font-bold appearance-none transition-all shadow-sm">
              <option value="">Choose course...</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[#6A6F73] ml-1">Authorization Node (HR)</label>
            <select value={formData.hr_id} onChange={e => setFormData({...formData, hr_id: e.target.value})} required
              className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-16 px-6 text-[#111] focus:outline-none focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-base font-bold appearance-none transition-all shadow-sm">
              <option value="">Choose HR member...</option>
              {hrs.map(h => <option key={h.id} value={h.id}>{h.name} ({h.email})</option>)}
            </select>
          </div>
          <Button type="submit" className="w-full bg-[#111] hover:bg-black text-white h-20 rounded-[2rem] font-bold text-xl uppercase  tracking-tighter transition-all hover:shadow-2xl shadow-black/10 active:scale-95">
            DISPATCH PROTOCOL
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
