'use client';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Activity, CreditCard, Clock, Users, PlayCircle, CheckCircle2, DollarSign, RefreshCcw, Building2, BarChart3, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart as RBarChart, Bar, LineChart, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export default function SADashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [companies, setCompanies] = useState<any[]>([]);
  const [growthData, setGrowthData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.superAdmin.getStats(), api.superAdmin.getCompanies(), api.superAdmin.getGrowth()])
      .then(([s, c, g]) => { setStats(s); setCompanies(c); setGrowthData(g); })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const kpis = [
    { label: 'Total Revenue', value: `₹${stats?.total_revenue?.toLocaleString() || 0}`, icon: DollarSign, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100', sub: 'Monthly recurring' },
    { label: 'Paid Companies', value: stats?.paid_companies || 0, icon: CreditCard, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', sub: `of ${companies.length} total` },
    { label: 'Global Users', value: stats?.total_users || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100', sub: 'Across all orgs' },
    { label: 'Total Courses', value: stats?.total_courses || 0, icon: PlayCircle, color: 'text-pink-600', bg: 'bg-pink-50', border: 'border-pink-100', sub: 'All tenants' },
    { label: 'Quiz Attempts', value: stats?.total_quiz_attempts || 0, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100', sub: 'Cumulative' },
    { label: 'Avg Revenue/Org', value: `₹${stats?.avg_revenue?.toLocaleString() || 0}`, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', sub: 'Per organization' },
    { label: '7D Active Users', value: stats?.active_users_7d || 0, icon: Activity, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100', sub: 'This week' },
    { label: 'Pending Payments', value: stats?.pending_payments || 0, icon: Clock, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100', sub: 'Overdue' },
  ];

  return (
    <div className="space-y-10 animate-in fade-in duration-500 saas-glow-bg -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-[10px] font-bold text-[#F26522] uppercase tracking-widest mb-2">Super Admin / Platform</p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#111]">Control Center</h1>
          <p className="text-[#6A6F73] mt-2 font-medium">Global platform overview and ecosystem metrics</p>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => window.location.reload()} className="bg-white border-[#EAEAEA] h-12 rounded-2xl text-[#6A6F73] hover:text-[#111] font-bold shadow-sm">
            <RefreshCcw className="w-4 h-4 mr-2" /> Refresh
          </Button>
          <Button onClick={() => router.push('/super-admin/companies')} className="bg-[#F26522] hover:bg-[#D54D10] text-white h-12 px-8 rounded-2xl font-bold shadow-lg shadow-[#F26522]/20 gap-2 transition-all hover:scale-105">
            <Building2 className="w-4 h-4" /> Manage Ecosystem
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((k, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="saas-card saas-card-glow saas-hover-lift group border-b-4 border-b-transparent hover:border-b-[#F26522]">
              <CardContent className="p-7 space-y-4">
                <div className="flex items-start justify-between">
                  <div className={cn("p-3 rounded-2xl border transition-transform group-hover:scale-110", k.bg, k.border)}><k.icon className={cn("w-5 h-5", k.color)} /></div>
                  <div className="p-1 bg-[#F8F9FA] rounded-lg border border-[#EAEAEA]/50"><Zap className="w-3 h-3 text-[#EAEAEA]" /></div>
                </div>
                <div>
                   <p className="text-[#6A6F73] text-[10px] font-bold uppercase tracking-widest mb-1">{k.label}</p>
                   {loading ? <div className="h-10 w-24 bg-[#F8F9FA] animate-pulse rounded-xl" /> : <div className="text-3xl font-bold text-[#111] tracking-tight ">{k.value}</div>}
                </div>
                <p className="text-[#6A6F73] text-[9px] font-bold uppercase tracking-tight border-t border-[#EAEAEA] pt-4">{k.sub}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <Card className="xl:col-span-2 saas-card saas-card-glow saas-hover-lift">
          <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between border-b border-[#EAEAEA]">
            <div><CardTitle className="text-[#111] font-bold text-lg">Revenue Velocity</CardTitle><p className="text-[#6A6F73] text-xs mt-1 font-medium">Monthly recurring revenue (MRR) trajectory</p></div>
            <div className="p-2 bg-orange-50 rounded-xl"><DollarSign className="w-5 h-5 text-[#F26522]" /></div>
          </CardHeader>
          <CardContent className="p-8 pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={growthData}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F26522" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#F26522" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                  <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #EAEAEA', borderRadius: '16px', fontSize: '12px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#F26522" strokeWidth={4} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="saas-card saas-card-glow saas-hover-lift">
          <CardHeader className="p-8 pb-4 border-b border-[#EAEAEA]">
            <CardTitle className="text-[#111] font-bold text-lg">Tenant Acquisition</CardTitle>
            <p className="text-[#6A6F73] text-xs mt-1 font-medium">New organizations joined the ecosystem</p>
          </CardHeader>
          <CardContent className="p-8 pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <RBarChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                  <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #EAEAEA', borderRadius: '16px', fontSize: '12px', fontWeight: 'bold' }} cursor={{ fill: '#F8F9FA' }} />
                  <Bar dataKey="companies" fill="#F26522" radius={[8, 8, 0, 0]} barSize={32} />
                </RBarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Growth */}
      <Card className="saas-card saas-card-glow saas-hover-lift">
        <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between border-b border-[#EAEAEA]">
          <div><CardTitle className="text-[#111] font-bold text-lg">Global User Growth</CardTitle><p className="text-[#6A6F73] text-xs mt-1 font-medium">Platform-wide registration analytics</p></div>
          <div className="p-2 bg-emerald-50 rounded-xl"><TrendingUp className="w-5 h-5 text-emerald-600" /></div>
        </CardHeader>
        <CardContent className="p-8 pt-6">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #EAEAEA', borderRadius: '16px', fontSize: '12px', fontWeight: 'bold' }} />
                <Line type="monotone" dataKey="users" stroke="#10b981" strokeWidth={4} dot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
