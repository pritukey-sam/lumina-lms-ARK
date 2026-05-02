'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Layout from '@/components/Layout';
import { 
  Users,
  Search,
  ChevronRight,
  MoreVertical,
  Shield,
  Clock
} from 'lucide-react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user: currentUser } = useAuth();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await api.admin.getUsers();
      setUsers(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-[1400px] mx-auto p-8">
        <div className="flex justify-between items-end mb-10">
          <div>
            <div className="flex items-center gap-3 text-[#F26522] mb-3">
              <div className="p-2 bg-[#F26522]/10 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-sm font-bold uppercase tracking-wider">Access Control</span>
            </div>
            <h1 className="text-4xl font-bold text-[#1D1D1F] tracking-tight">User Management</h1>
            <p className="text-[#6A6F73] mt-3 text-lg">View and manage system permissions for all organizational members.</p>
          </div>
        </div>

        <div className="saas-card saas-card-glow overflow-hidden">
          <Table>
            <TableHeader className="bg-[#F8F9FA]">
              <TableRow className="border-b border-[#EAEAEA] hover:bg-transparent">
                <TableHead className="text-[#6A6F73] font-bold py-6 pl-10 uppercase tracking-widest text-[11px]">User</TableHead>
                <TableHead className="text-[#6A6F73] font-bold py-6 uppercase tracking-widest text-[11px]">Email Address</TableHead>
                <TableHead className="text-[#6A6F73] font-bold py-6 uppercase tracking-widest text-[11px]">Access Level</TableHead>
                <TableHead className="text-[#6A6F73] font-bold py-6 uppercase tracking-widest text-[11px]">Joined Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [1,2,3].map(i => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell colSpan={4} className="h-20 bg-gray-50/50" />
                  </TableRow>
                ))
              ) : users.map((u) => (
                <TableRow key={u.id} className="border-b border-[#F8F9FA] hover:bg-[#F8F9FA]/50 transition-colors group">
                  <TableCell className="py-6 pl-10">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#F26522]/10 flex items-center justify-center text-[#F26522] font-bold">
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-bold text-[#1D1D1F]">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-6">
                    <span className="text-[#6A6F73] font-medium">{u.email}</span>
                  </TableCell>
                  <TableCell className="py-6">
                    <span className={cnRole(u.role)}>
                      {u.role}
                    </span>
                  </TableCell>
                  <TableCell className="py-6">
                    <span className="text-[#6A6F73] text-sm font-semibold">{new Date(u.created_at).toLocaleDateString()}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}

function cnRole(role: string) {
  const base = "px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ";
  switch (role) {
    case 'super_admin': return base + 'bg-black text-white border-black';
    case 'admin': return base + 'bg-[#F26522]/10 text-[#F26522] border-[#F26522]/20';
    case 'hr': return base + 'bg-blue-50/50 text-blue-600 border-blue-100';
    case 'employee': return base + 'bg-emerald-50 text-emerald-600 border-emerald-100';
    default: return base + 'bg-gray-50 text-gray-600 border-gray-100';
  }
}
