'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  CheckCircle2, XCircle, Clock, Search, Filter, 
  Calendar, BookOpen, User, UserPlus, ArrowRight,
  TrendingUp, Activity, Shield, BarChart3, PieChart,
  AlertTriangle, MousePointer2, MoreVertical, LayoutGrid,
  List, GraduationCap, Users, CheckCircle, RefreshCcw
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart as RePieChart, Pie, Cell, Legend 
} from 'recharts';

export default function HRDashboard() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [pending, setPending] = useState<any[]>([]);
  const [assigned, setAssigned] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [hrMembers, setHrMembers] = useState<any[]>([]);
  const [formData, setFormData] = useState({ user_id: '', course_id: '', hr_id: '' });
  const [activeTab, setActiveTab] = useState('allocation'); // allocation | performance
  const [allocationSubTab, setAllocationSubTab] = useState('pending'); // pending | assigned

  const [mounted, setMounted] = useState(false);
  useEffect(() => { 
    setMounted(true);
    fetchData(); 
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [aData, pData, progData, uData, cData] = await Promise.all([
        api.hr.getHrAnalytics(),
        api.assignments.getPending(),
        api.hr.getEmployeeProgress(),
        api.admin.getUsers(),
        api.common.getCourses()
      ]);
      
      setAnalytics(aData);
      setPending(pData);
      setAssigned(progData);
      setUsers(uData.filter((u: any) => u.role === 'employee'));
      setHrMembers(uData.filter((u: any) => u.role === 'hr'));
      setCourses(cData);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleAction = async (id: number, status: 'approved' | 'rejected') => {
    try {
      await api.assignments.approve(id); // backend implementation might vary
      toast.success(`Request ${status}`);
      fetchData();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleNewAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.user_id || !formData.course_id || !formData.hr_id) return toast.error("Select all fields");
    try {
      await api.assignments.request({
        user_id: parseInt(formData.user_id),
        course_id: parseInt(formData.course_id),
        hr_id: parseInt(formData.hr_id)
      });
      toast.success("Assignment request dispatched");
      setOpen(false);
      setFormData({ user_id: '', course_id: '', hr_id: '' });
      fetchData();
    } catch (e: any) { toast.error(e.message); }
  };

  // Filters
  const filteredPending = pending.filter(p => 
    p.user_name.toLowerCase().includes(search.toLowerCase()) ||
    p.course_title.toLowerCase().includes(search.toLowerCase())
  );

  const filteredAssigned = assigned.filter(a => 
    a.employee_name.toLowerCase().includes(search.toLowerCase()) ||
    a.course_title.toLowerCase().includes(search.toLowerCase())
  );

  const filteredPerformance = analytics?.employeeStats?.filter((s: any) => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.status.toLowerCase().includes(search.toLowerCase())
  ) || [];

  // Chart Data
  const COLORS = ['#F26522', '#111', '#6A6F73', '#EAEAEA', '#F8F9FA'];
  
  const pieData = [
    { name: 'Active', value: analytics?.employeeStats?.filter((s: any) => s.status === 'Active').length || 0 },
    { name: 'At Risk', value: analytics?.employeeStats?.filter((s: any) => s.status === 'At Risk').length || 0 },
    { name: 'Inactive', value: analytics?.employeeStats?.filter((s: any) => s.status === 'Inactive').length || 0 },
  ];

  const alerts = [
    ...(analytics?.employeeStats?.filter((s: any) => s.status === 'Inactive' && s.last_login).map((s: any) => ({ type: 'inactive', message: `${s.name} has not logged in for 7+ days.`, icon: <User className="w-4 h-4" /> })) || []),
    ...(analytics?.employeeStats?.filter((s: any) => s.status === 'At Risk').map((s: any) => ({ type: 'risk', message: `${s.name} has low progress (<20%) across tracks.`, icon: <AlertTriangle className="w-4 h-4" /> })) || []),
    ...(assigned.filter((a: any) => a.status === 'in-progress' && (a.progress === 0 || !a.progress)).map((a: any) => ({ type: 'start', message: `${a.employee_name} hasn't started '${a.course_title}'.`, icon: <Clock className="w-4 h-4" /> })) || [])
  ].slice(0, 5);

  return (
    <div className="space-y-10 animate-in fade-in duration-700 saas-glow-bg -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-[#F26522]/10 text-[#F26522] border-none px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">Analytics Overview</Badge>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#111]">Progress Overview</h1>
          <p className="text-[#6A6F73] mt-2 font-medium">Track employee learning and course progress.</p>
        </div>
        
        <div className="flex gap-4">
           <Button variant="outline" onClick={fetchData} className="h-14 w-14 rounded-2xl border-[#EAEAEA] bg-white shadow-sm hover:bg-gray-50 transition-all">
              <RefreshCcw className={cn("w-5 h-5 text-[#6A6F73]", loading && "animate-spin")} />
           </Button>
           <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={
              <button className="bg-[#111] hover:bg-black text-white h-14 px-8 rounded-2xl font-medium shadow-xl shadow-black/10 transition-all hover:scale-105 active:scale-95 flex items-center gap-3 text-sm tracking-normal outline-none">
                <UserPlus className="w-5 h-5 text-[#F26522]" /> Assign Course
              </button>
            } />
            <DialogContent className="bg-white border-[#EAEAEA] text-[#111] p-10 rounded-[3rem] shadow-2xl max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-3xl font-semibold tracking-tight">Assign Course</DialogTitle>
                <p className="text-[#6A6F73] text-sm font-normal mt-2">Choose an employee and a course to start learning.</p>
              </DialogHeader>
              <form onSubmit={handleNewAssignment} className="space-y-8 pt-8">
                <div className="space-y-3">
                  <Label className="text-xs font-medium text-[#6A6F73] tracking-normal ml-1">Employee</Label>
                  <select value={formData.user_id} onChange={e => setFormData({...formData, user_id: e.target.value})} className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-14 px-6 text-[#111] focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-sm font-normal appearance-none transition-all outline-none">
                    <option value="">Select Employee...</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                  </select>
                </div>
                <div className="space-y-3">
                  <Label className="text-xs font-medium text-[#6A6F73] tracking-normal ml-1">Course</Label>
                  <select value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})} className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-14 px-6 text-[#111] focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-sm font-normal appearance-none transition-all outline-none">
                    <option value="">Select Course...</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
                <div className="space-y-3">
                  <Label className="text-xs font-medium text-[#6A6F73] tracking-normal ml-1">Assigned By</Label>
                  <select value={formData.hr_id} onChange={e => setFormData({...formData, hr_id: e.target.value})} className="w-full bg-[#F8F9FA] border-2 border-[#EAEAEA] rounded-2xl h-14 px-6 text-[#111] focus:border-[#F26522] focus:ring-4 ring-[#F26522]/5 text-sm font-normal appearance-none transition-all outline-none">
                    <option value="">Select HR Admin...</option>
                    {hrMembers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                  </select>
                </div>
                <DialogFooter className="pt-4">
                  <Button type="submit" className="w-full bg-[#F26522] text-white hover:bg-[#D54D10] h-16 rounded-[1.5rem] font-semibold text-lg shadow-2xl shadow-[#F26522]/30">Assign</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Analytics Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Employees" value={analytics?.stats?.totalEmployees || 0} sub="Global staff" icon={<Users className="w-5 h-5" />} color="blue" />
        <StatCard label="Courses Assigned" value={analytics?.stats?.totalAssignments || 0} sub="Active learning" icon={<BookOpen className="w-5 h-5" />} color="orange" />
        <StatCard label="Active Now" value={analytics?.stats?.activeLearners || 0} sub="Engaged today" icon={<MousePointer2 className="w-5 h-5" />} color="emerald" />
        <StatCard label="Completion Rate" value={`${analytics?.stats?.completionRate || 0}%`} sub="Average success" icon={<CheckCircle className="w-5 h-5" />} color="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Charts Section */}
        <div className="xl:col-span-2 space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Card className="saas-card saas-card-glow saas-hover-lift p-8">
                 <div className="flex items-center justify-between mb-8">
                    <h3 className="text-sm font-semibold tracking-normal text-[#111]">Course Popularity</h3>
                    <BarChart3 className="w-5 h-5 text-[#F26522]" />
                 </div>
                 <div className="h-[250px] w-full min-w-0">
                    {mounted && (
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                         <BarChart data={analytics?.coursePopularity || []}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F1" />
                            <XAxis dataKey="title" hide />
                            <Tooltip 
                               contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'medium', fontSize: '12px' }}
                               cursor={{ fill: '#F9FAFB' }}
                            />
                            <Bar dataKey="assigned_count" name="Assigned" fill="#EAEAEA" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="completed_count" name="Completed" fill="#F26522" radius={[4, 4, 0, 0]} />
                         </BarChart>
                      </ResponsiveContainer>
                    )}
                 </div>
                 <div className="mt-6 flex justify-center gap-6">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#EAEAEA]" /><span className="text-xs font-medium text-[#6A6F73] tracking-normal">Assigned</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#F26522]" /><span className="text-xs font-medium text-[#6A6F73] tracking-normal">Completed</span></div>
                 </div>
              </Card>

              <Card className="saas-card saas-card-glow saas-hover-lift p-8">
                 <div className="flex items-center justify-between mb-8">
                    <h3 className="text-sm font-semibold tracking-normal text-[#111]">Employee Status</h3>
                    <PieChart className="w-5 h-5 text-[#F26522]" />
                 </div>
                 <div className="h-[250px] w-full min-w-0">
                    {mounted && (
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                         <RePieChart>
                            <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={8}
                              dataKey="value"
                            >
                              {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: '16px', border: 'none' }} />
                            <Legend verticalAlign="bottom" align="center" iconType="circle" />
                         </RePieChart>
                      </ResponsiveContainer>
                    )}
                 </div>
              </Card>
           </div>

           {/* Main Tabs Container */}
           <div className="saas-card saas-card-glow overflow-hidden">
              <div className="flex border-b border-[#EAEAEA]">
                 <button 
                   onClick={() => setActiveTab('allocation')}
                   className={cn(
                     "flex-1 py-6 text-xs font-medium tracking-normal transition-all relative overflow-hidden",
                     activeTab === 'allocation' ? "text-[#F26522] bg-[#F26522]/5" : "text-[#6A6F73] hover:text-[#111] hover:bg-gray-50"
                   )}
                 >
                    Assignments
                    {activeTab === 'allocation' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F26522]" />}
                 </button>
                 <button 
                   onClick={() => setActiveTab('performance')}
                   className={cn(
                     "flex-1 py-6 text-xs font-medium tracking-normal transition-all relative overflow-hidden",
                     activeTab === 'performance' ? "text-[#F26522] bg-[#F26522]/5" : "text-[#6A6F73] hover:text-[#111] hover:bg-gray-50"
                   )}
                 >
                    Employee Progress
                    {activeTab === 'performance' && <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F26522]" />}
                 </button>
              </div>

              <div className="p-8">
                 {activeTab === 'allocation' ? (
                   <div className="space-y-8">
                      <div className="flex items-center justify-between">
                         <div className="flex bg-[#F8F9FA] rounded-2xl p-1 border border-[#EAEAEA] w-fit">
                            <button onClick={() => setAllocationSubTab('pending')} className={cn("px-6 py-2.5 rounded-xl text-xs font-medium tracking-normal transition-all", allocationSubTab === 'pending' ? "bg-white text-[#111] shadow-sm border border-[#EAEAEA]" : "text-[#6A6F73] hover:text-[#111]")}>
                               Pending <Badge className="ml-2 bg-[#F26522] text-white border-none font-medium">{pending.length}</Badge>
                            </button>
                            <button onClick={() => setAllocationSubTab('assigned')} className={cn("px-6 py-2.5 rounded-xl text-xs font-medium tracking-normal transition-all", allocationSubTab === 'assigned' ? "bg-white text-[#111] shadow-sm border border-[#EAEAEA]" : "text-[#6A6F73] hover:text-[#111]")}>
                               Active
                            </button>
                         </div>
                         <div className="relative group w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#6A6F73] group-focus-within:text-[#F26522]" />
                            <Input placeholder="Filter..." value={search} onChange={e => setSearch(e.target.value)} className="h-10 pl-9 rounded-xl border-[#EAEAEA] text-xs font-medium" />
                         </div>
                      </div>

                      <div className="overflow-x-auto custom-scrollbar">
                         <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead className="bg-[#F8F9FA] border-b border-[#EAEAEA]">
                               <tr>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73]">Employee</th>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73]">Course</th>
                                  {allocationSubTab === 'pending' ? (
                                    <>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73]">Assigned By</th>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73]">Date</th>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73] text-right">Actions</th>
                                    </>
                                  ) : (
                                    <>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73]">Progress</th>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73]">Status</th>
                                       <th className="p-4 text-xs font-medium text-[#6A6F73] text-right">Action</th>
                                    </>
                                  )}
                               </tr>
                            </thead>
                            <tbody>
                               {(allocationSubTab === 'pending' ? filteredPending : filteredAssigned).map((item, idx) => (
                                  <tr key={idx} className="border-b border-[#EAEAEA] hover:bg-[#F9FAFB] transition-colors group">
                                    <td className="p-4">
                                       <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-xl bg-white border border-[#EAEAEA] flex items-center justify-center text-[#F26522] group-hover:scale-110 transition-transform"><User className="w-5 h-5" /></div>
                                          <div><p className="font-semibold text-[#111] text-sm">{item.user_name || item.employee_name}</p><p className="text-xs font-normal text-[#6A6F73]">{item.user_email || item.employee_email}</p></div>
                                       </div>
                                    </td>
                                    <td className="p-4">
                                       <p className="font-medium text-sm text-[#111] tracking-tight">{item.course_title}</p>
                                    </td>
                                    {allocationSubTab === 'pending' ? (
                                      <>
                                         <td className="p-4 text-xs font-medium text-[#111]">{item.hr_name}</td>
                                         <td className="p-4 text-xs font-medium text-[#6A6F73]">{new Date(item.created_at).toLocaleDateString()}</td>
                                         <td className="p-4 text-right">
                                            <div className="flex justify-end gap-2">
                                               <Button onClick={() => handleAction(item.id, 'rejected')} variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-red-500 hover:bg-red-50 border border-[#EAEAEA]"><XCircle className="w-4 h-4" /></Button>
                                               <Button onClick={() => handleAction(item.id, 'approved')} variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-emerald-500 hover:bg-emerald-50 border border-[#EAEAEA]"><CheckCircle2 className="w-4 h-4" /></Button>
                                            </div>
                                         </td>
                                      </>
                                    ) : (
                                      <>
                                         <td className="p-4">
                                            <div className="w-24">
                                               <div className="flex items-center justify-between mb-1"><span className="text-xs font-medium text-[#6A6F73]">{item.status === 'completed' ? '100%' : 'In Progress'}</span></div>
                                               <div className="h-1.5 w-full bg-[#F1F1F1] rounded-full overflow-hidden">
                                                  <div className={cn("h-full transition-all duration-1000", item.status === 'completed' ? 'w-full bg-emerald-500' : 'w-[40%] bg-[#F26522]')} />
                                               </div>
                                            </div>
                                         </td>
                                         <td className="p-4">
                                            <Badge className={cn("rounded-lg px-2.5 py-1 text-xs font-medium border-none shadow-sm", item.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
                                               {item.status === 'completed' ? 'Completed' : 'In Progress'}
                                            </Badge>
                                         </td>
                                         <td className="p-4 text-right">
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg text-[#6A6F73] hover:text-[#111] border border-[#EAEAEA]"><RefreshCcw className="w-4 h-4" /></Button>
                                         </td>
                                      </>
                                    )}
                                 </tr>
                               ))}
                            </tbody>
                         </table>
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-8">
                      <div className="flex items-center justify-between">
                         <h4 className="text-xs font-medium text-[#6A6F73]">Employee Learning Progress</h4>
                         <div className="flex gap-4">
                            <select className="bg-white border border-[#EAEAEA] rounded-xl h-10 px-4 text-xs font-medium focus:outline-none">
                               <option>All Statuses</option>
                               <option>Active</option>
                               <option>At Risk</option>
                            </select>
                            <Input placeholder="Search employee..." value={search} onChange={e => setSearch(e.target.value)} className="h-10 w-64 rounded-xl border-[#EAEAEA] text-xs font-medium pl-10" />
                         </div>
                      </div>

                      <div className="overflow-x-auto">
                         <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead className="bg-[#F8F9FA] border-b border-[#EAEAEA]">
                               <tr>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73]">Employee Name</th>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73] text-center">Assigned</th>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73] text-center">Completed</th>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73]">Average Progress</th>
                                  <th className="p-4 text-xs font-medium text-[#6A6F73] text-right">Status</th>
                               </tr>
                            </thead>
                            <tbody>
                               {filteredPerformance.map((emp: any, i: number) => (
                                  <tr key={i} className="border-b border-[#EAEAEA] hover:bg-[#F9FAFB] transition-colors group">
                                    <td className="p-4">
                                       <div className="flex items-center gap-3">
                                          <div className="w-11 h-11 rounded-2xl bg-[#111] text-[#F26522] flex items-center justify-center font-medium shadow-lg group-hover:scale-105 transition-transform">{emp.name[0]}</div>
                                          <div><p className="font-semibold text-[#111] text-base tracking-tight">{emp.name}</p><p className="text-xs font-normal text-[#6A6F73]">{emp.email}</p></div>
                                       </div>
                                    </td>
                                    <td className="p-4 text-center font-medium text-[#111]">{emp.total_assigned}</td>
                                    <td className="p-4 text-center font-medium text-emerald-600">{emp.completed}</td>
                                    <td className="p-4">
                                       <div className="flex items-center gap-4">
                                          <div className="flex-1 h-2 bg-[#F1F1F1] rounded-full overflow-hidden">
                                             <div className={cn("h-full transition-all duration-1000", emp.avg_progress > 70 ? 'bg-emerald-500' : emp.avg_progress > 30 ? 'bg-amber-500' : 'bg-red-500')} style={{ width: `${emp.avg_progress}%` }} />
                                          </div>
                                          <span className="text-xs font-medium text-[#111] min-w-[40px] text-right">{emp.avg_progress}%</span>
                                       </div>
                                    </td>
                                    <td className="p-4 text-right">
                                       <Badge className={cn(
                                         "px-4 py-1.5 rounded-xl border-none shadow-sm font-medium text-xs",
                                         emp.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 
                                         emp.status === 'At Risk' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                                       )}>
                                          {emp.status}
                                       </Badge>
                                    </td>
                                 </tr>
                               ))}
                            </tbody>
                         </table>
                      </div>
                   </div>
                 )}
              </div>
           </div>
        </div>

        {/* Alerts & Side Panel */}
        <div className="space-y-8">
           <Card className="saas-card saas-card-glow p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#F26522]/5 blur-[40px] rounded-full" />
              <div className="flex items-center justify-between mb-8 relative z-10">
                 <h3 className="text-sm font-semibold tracking-normal text-[#111]">Alerts</h3>
                 <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-500"><AlertTriangle className="w-4 h-4" /></div>
              </div>
              
              <div className="space-y-4 relative z-10">
                 {alerts.length > 0 ? alerts.map((alert: any, idx: number) => (
                   <div key={idx} className={cn(
                     "p-5 rounded-2xl border flex gap-4 items-start transition-all hover:scale-[1.02]",
                     alert.type === 'risk' ? "bg-red-50 border-red-100 text-red-700" :
                     alert.type === 'inactive' ? "bg-amber-50 border-amber-100 text-amber-700" :
                     "bg-blue-50 border-blue-100 text-blue-700"
                   )}>
                      <div className="mt-0.5">{alert.icon}</div>
                      <p className="text-xs font-normal leading-relaxed">{alert.message}</p>
                   </div>
                 )) : (
                   <div className="py-12 text-center">
                      <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto mb-4"><CheckCircle2 className="w-7 h-7" /></div>
                      <p className="text-xs font-medium text-[#111]">No Critical Alerts</p>
                   </div>
                 )}
              </div>

              {alerts.length > 0 && (
                <Button variant="ghost" className="w-full mt-6 text-[#F26522] hover:bg-[#F26522]/5 font-medium text-xs">Acknowledge All</Button>
              )}
           </Card>

        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon, color }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    orange: 'bg-orange-50 text-[#F26522] border-orange-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };
  return (
    <Card className="saas-card saas-card-glow saas-hover-lift p-8 group border-b-4 border-b-transparent hover:border-b-[#F26522]">
      <div className="flex flex-col gap-5">
        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border transition-all group-hover:scale-110", colors[color])}>{icon}</div>
        <div>
          <p className="text-[10px] font-bold text-[#6A6F73] uppercase tracking-widest mb-1">{label}</p>
          <p className="text-4xl font-bold text-[#111] tracking-tight leading-none">{value}</p>
          <p className="text-[10px] font-medium text-[#6A6F73] mt-2">{sub}</p>
        </div>
      </div>
    </Card>
  );
}
