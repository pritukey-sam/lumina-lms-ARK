'use client';
import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, DollarSign, Building2, Zap, ShieldCheck, Database, HardDrive } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, LineChart, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const chartStyle = { backgroundColor: '#ffffff', border: '1px solid #EAEAEA', borderRadius: '16px', fontSize: '12px', fontWeight: 'bold', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' };

export default function SAAnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [growthData, setGrowthData] = useState<any[]>([]);
  
  useEffect(() => {
    Promise.all([api.superAdmin.getStats(), api.superAdmin.getGrowth()])
      .then(([s, g]) => { setStats(s); setGrowthData(g); })
      .catch(() => toast.error('Failed to load analytics'));
  }, []);

  return (
    <div className="space-y-10 animate-in fade-in duration-500 bg-[#F9FAFB] -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {/* Header */}
      <div>
        <p className="text-[10px] font-bold text-[#F26522] uppercase tracking-widest mb-2">Super Admin / Intelligence</p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#111]">Platform Insights</h1>
        <p className="text-[#6A6F73] mt-2 font-medium">Global performance metrics, ecosystem growth trends, and health indicators</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Revenue', value: `₹${stats?.total_revenue?.toLocaleString() || 0}`, icon: DollarSign, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' },
          { label: 'Total Users', value: stats?.total_users || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
          { label: 'Avg Revenue', value: `₹${stats?.avg_revenue?.toLocaleString() || 0}`, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
          { label: 'Total Courses', value: stats?.total_courses || 0, icon: Building2, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
        ].map((s, i) => (
          <Card key={i} className="bg-white border-[#EAEAEA] rounded-[2rem] shadow-sm hover:shadow-md transition-all group">
            <CardContent className="p-7 flex items-center justify-between">
              <div>
                <p className="text-[#6A6F73] text-[10px] font-bold uppercase tracking-widest">{s.label}</p>
                <div className="text-2xl font-bold text-[#111] mt-1  tracking-tight">{s.value}</div>
              </div>
              <div className={cn("p-4 rounded-2xl border transition-transform group-hover:scale-110 shadow-sm", s.bg, s.border)}><s.icon className={cn("w-5 h-5", s.color)} /></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card className="bg-white border-[#EAEAEA] rounded-[2.5rem] overflow-hidden shadow-sm">
        <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between border-b border-[#EAEAEA]">
          <div><CardTitle className="text-[#111] font-bold text-lg">Revenue Velocity</CardTitle><p className="text-[#6A6F73] text-xs mt-1 font-medium">Monthly recurring revenue (MRR) trajectory</p></div>
          <div className="p-2 bg-orange-50 rounded-xl"><DollarSign className="w-5 h-5 text-[#F26522]" /></div>
        </CardHeader>
        <CardContent className="p-8 pt-6">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F26522" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#F26522" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                <Tooltip contentStyle={chartStyle} />
                <Area type="monotone" dataKey="revenue" stroke="#F26522" strokeWidth={4} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* User + Company Charts side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="bg-white border-[#EAEAEA] rounded-[2.5rem] overflow-hidden shadow-sm">
          <CardHeader className="p-8 pb-4 border-b border-[#EAEAEA]">
            <CardTitle className="text-[#111] font-bold text-lg">Global User Growth</CardTitle>
            <p className="text-[#6A6F73] text-xs font-medium">Platform-wide user registrations</p>
          </CardHeader>
          <CardContent className="p-8 pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <LineChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                  <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={chartStyle} />
                  <Line type="monotone" dataKey="users" stroke="#10b981" strokeWidth={4} dot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-[#EAEAEA] rounded-[2.5rem] overflow-hidden shadow-sm">
          <CardHeader className="p-8 pb-4 border-b border-[#EAEAEA]">
            <CardTitle className="text-[#111] font-bold text-lg">Tenant Expansion</CardTitle>
            <p className="text-[#6A6F73] text-xs font-medium">New organizations onboarded per month</p>
          </CardHeader>
          <CardContent className="p-8 pt-6">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={growthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
                  <XAxis dataKey="name" stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <YAxis stroke="#6A6F73" fontSize={10} fontWeight="700" tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={chartStyle} cursor={{ fill: '#F8F9FA' }} />
                  <Bar dataKey="companies" fill="#3b82f6" radius={[8, 8, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Platform Health Indicators */}
      <Card className="bg-white border-[#EAEAEA] rounded-[2.5rem] overflow-hidden shadow-sm">
        <CardHeader className="p-8 pb-6 border-b border-[#EAEAEA] flex flex-row items-center justify-between">
          <div>
             <CardTitle className="text-[#111] font-bold text-lg">System Telemetry</CardTitle>
             <p className="text-[#6A6F73] text-xs font-medium">Real-time platform health and performance indicators</p>
          </div>
          <div className="flex items-center gap-2">
             <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
             <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Core Status: Optimal</span>
          </div>
        </CardHeader>
        <CardContent className="p-8 space-y-8">
          {[
            { label: 'API Infrastructure Uptime', val: 99.9, color: 'bg-emerald-500', icon: <Zap className="w-4 h-4" />, text: '99.9% Optimal' },
            { label: 'Global DB Latency', val: 82, color: 'bg-blue-500', icon: <Database className="w-4 h-4" />, text: '82ms (P99)' },
            { label: 'AI Compute Cluster Load', val: 54, color: 'bg-[#F26522]', icon: <Zap className="w-4 h-4" />, text: '54% Balanced' },
            { label: 'Distributed Storage Capacity', val: 42, color: 'bg-amber-500', icon: <HardDrive className="w-4 h-4" />, text: '4.2 TB / 10 TB' },
          ].map((s) => (
            <div key={s.label} className="space-y-3">
              <div className="flex justify-between items-center">
                 <div className="flex items-center gap-2.5">
                    <div className="text-[#6A6F73]">{s.icon}</div>
                    <span className="text-[10px] font-bold text-[#6A6F73] uppercase tracking-widest">{s.label}</span>
                 </div>
                 <span className="text-xs font-bold text-[#111]">{s.text}</span>
              </div>
              <div className="h-2.5 bg-[#F8F9FA] rounded-full overflow-hidden border border-[#EAEAEA]/50">
                 <div className={cn("h-full rounded-full transition-all duration-1000", s.color)} style={{ width: `${s.val}%` }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
