'use client';
import React, { useState, useEffect } from 'react';
import { FileText, RefreshCcw, Search, Clock, Shield, User, Building } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function SALogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    try { setLogs(await api.superAdmin.getLogs()); }
    catch { toast.error('Failed to load logs'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchLogs(); }, []);

  const filtered = logs.filter(l =>
    l.action?.toLowerCase().includes(search.toLowerCase()) ||
    l.company_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.details?.toLowerCase().includes(search.toLowerCase())
  );

  const actionColor = (action: string) => {
    if (action?.includes('Created')) return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    if (action?.includes('Suspended')) return 'bg-red-50 text-red-600 border-red-100';
    if (action?.includes('Updated')) return 'bg-blue-50 text-blue-600 border-blue-100';
    return 'bg-orange-50 text-[#F26522] border-orange-100';
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500 bg-[#F9FAFB] -m-6 p-6 md:-m-12 md:p-12 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <p className="text-[10px] font-bold text-[#F26522] uppercase tracking-widest mb-2">Super Admin / Governance</p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[#111]">Audit Trail</h1>
          <p className="text-[#6A6F73] mt-2 font-medium">Complete history of all platform administration and security events</p>
        </div>
        <Button variant="outline" onClick={fetchLogs} className="bg-white border-[#EAEAEA] h-12 rounded-2xl text-[#6A6F73] hover:text-[#111] font-bold shadow-sm px-8">
          <RefreshCcw className="w-4 h-4 mr-2" /> Refresh Trail
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-focus-within:text-[#F26522] transition-colors" />
        <Input placeholder="Filter by action, company, or detail..." value={search} onChange={e => setSearch(e.target.value)} className="pl-11 bg-white border-[#EAEAEA] h-12 rounded-xl shadow-sm focus:ring-[#F26522]/5 text-sm font-bold" />
      </div>

      {/* Logs Table */}
      <Card className="bg-white border-[#EAEAEA] rounded-[2.5rem] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#EAEAEA] bg-[#F8F9FA]">
                {['Timestamp', 'Organization', 'Event', 'Initiator', 'Context'].map(h => (
                  <th key={h} className="px-8 py-5 text-[10px] font-bold uppercase tracking-widest text-[#6A6F73]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA]">
              {loading ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 5 }).map((_, j) => (
                    <td key={j} className="px-8 py-6"><div className="h-4 bg-[#F8F9FA] rounded-lg animate-pulse w-24" /></td>
                  ))}
                </tr>
              )) : filtered.map((log, i) => (
                <tr key={i} className="hover:bg-[#F8F9FA]/50 transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                       <Clock className="w-4 h-4 text-[#EAEAEA]" />
                       <div>
                          <div className="text-sm font-bold text-[#111]">{new Date(log.created_at).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</div>
                          <div className="text-[10px] text-[#6A6F73] font-bold uppercase tracking-tight">{new Date(log.created_at).toLocaleDateString()}</div>
                       </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-[#F8F9FA] border border-[#EAEAEA] flex items-center justify-center text-[11px] font-bold text-[#111]">{log.company_name?.[0]}</div>
                      <span className="text-sm font-bold text-[#111]">{log.company_name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <Badge className={cn("text-[9px] font-bold px-3 py-1 rounded-lg border shadow-sm", actionColor(log.action))}>{log.action?.toUpperCase()}</Badge>
                  </td>
                  <td className="px-8 py-6">
                     <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-[#EAEAEA]" />
                        <span className="text-xs font-bold text-[#111]">{log.user_name}</span>
                     </div>
                  </td>
                  <td className="px-8 py-6">
                     <div className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-[#EAEAEA]" />
                        <span className="text-xs text-[#6A6F73] font-medium max-w-xs truncate block ">{log.details}</span>
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 bg-white">
              <div className="w-16 h-16 bg-[#F8F9FA] rounded-full flex items-center justify-center mb-6">
                 <FileText className="w-8 h-8 text-[#EAEAEA]" />
              </div>
              <p className="text-[#6A6F73] font-bold text-sm uppercase tracking-widest">No activity trail recorded</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
