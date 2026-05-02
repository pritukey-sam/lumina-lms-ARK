'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { 
  LayoutDashboard, BookOpen, Users, Settings, 
  LogOut, Bell, Search, Menu, X, ChevronRight,
  User, CheckCircle, Clock, BookMarked, ChevronDown,
  Building2, CreditCard, Activity, Globe, ShieldCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import Link from 'next/link';
import { toast } from 'sonner';

const roleColor: Record<string, string> = {
  super_admin: 'bg-indigo-600',
  admin: 'bg-[#F26522]',
  employee: 'bg-emerald-600'
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'hr') {
      fetchPending();
    }
    
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [user]);

  const fetchPending = async () => {
    try {
      let data: any[] = [];
      if (user?.role === 'super_admin') {
        data = await api.superAdmin.getRegistrationRequests();
      } else if (user?.role === 'admin' || user?.role === 'hr') {
        data = await api.assignments.getPending();
      }
      setPendingItems(data);
      setPendingCount(data.length);
    } catch (e) { console.error(e); }
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults(null);
      setSearchOpen(false);
      return;
    }
    setSearchLoading(true);
    setSearchOpen(true);
    try {
      const results = await api.common.search(q);
      setSearchResults(results);
    } catch (e) { console.error(e); }
    finally { setSearchLoading(false); }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
    toast.success('Logged out successfully');
  };

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => {
    const navItems = [
      { label: 'My Learning', icon: LayoutDashboard, path: '/dashboard', roles: ['admin', 'employee', 'hr'] },
      { label: 'Super Admin', icon: Activity, path: '/super-admin', roles: ['super_admin'] },
      { label: 'Courses', icon: BookOpen, path: '/courses', roles: ['admin', 'employee', 'hr'] },
      { label: 'Companies', icon: Building2, path: '/super-admin/companies', roles: ['super_admin'] },
      { label: 'Users', icon: Users, path: '/users', roles: ['admin'] },
      { label: 'Settings', icon: Settings, path: '/profile', roles: ['super_admin', 'admin', 'employee', 'hr'] },
    ];

    const filteredNav = navItems.filter(item => item.roles.includes(user?.role || ''));

    return (
      <div className="flex flex-col h-full bg-white">
        <div className="p-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F26522] flex items-center justify-center shadow-lg shadow-[#F26522]/20">
              <span className="text-white font-bold text-xl">L</span>
            </div>
            <span className="text-2xl font-semibold tracking-tight text-[#111]">Lumina<span className="text-[#F26522]">LMS</span></span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {filteredNav.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold transition-all group",
                  active 
                    ? "bg-[#F26522]/10 text-[#F26522]" 
                    : "text-[#6A6F73] hover:bg-[#F8F9FA] hover:text-[#111]"
                )}
              >
                <item.icon className={cn("w-5 h-5 transition-colors", active ? "text-[#F26522]" : "text-[#6A6F73] group-hover:text-[#111]")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-[#eee]">
           <div className="bg-[#F8F9FA] rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-3">
                 <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-inner", roleColor[user?.role || 'employee'])}>
                    {user?.name?.[0]?.toUpperCase()}
                 </div>
                 <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111] truncate">{user?.name}</p>
                    <p className="text-[10px] text-[#6A6F73] uppercase font-bold tracking-widest">{user?.role}</p>
                 </div>
              </div>
              <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white border border-[#eee] text-red-600 text-xs font-bold hover:bg-red-50 transition-all">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
           </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-white font-sans text-[#111]">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 flex-col border-r border-[#eee] flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header (Coursera + Udemy Style) */}
        <header className="h-20 border-b border-[#eee] bg-white flex items-center px-6 lg:px-12 flex-shrink-0 relative z-40">
          
          {/* 1. Left: Logo / Mobile Menu */}
          <div className="flex items-center gap-4 min-w-[200px]">
            <Sheet>
              <SheetTrigger render={
                <Button variant="ghost" size="icon" className="lg:hidden text-[#111]">
                  <Menu className="w-6 h-6" />
                </Button>
              } />
              <SheetContent side="left" className="p-0 w-72">
                <SidebarContent mobile />
              </SheetContent>
            </Sheet>
            
            <Link href="/dashboard" className="hidden lg:flex items-center gap-2">
               <div className="w-8 h-8 rounded-lg bg-[#F26522] flex items-center justify-center">
                 <span className="text-white font-bold text-xs">L</span>
               </div>
               <span className="text-xl font-semibold tracking-tight">Lumina<span className="text-[#F26522]">LMS</span></span>
            </Link>
          </div>

          {/* 2. Center: Search Bar (Large & Centered) */}
          <div className="flex-1 max-w-2xl mx-auto px-8">
            <div className="relative group" ref={searchRef}>
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6A6F73] group-focus-within:text-[#F26522] transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => handleSearch(e.target.value)}
                onFocus={() => searchQuery && setSearchOpen(true)}
                placeholder="What do you want to learn today?"
                className="w-full bg-[#F8F9FA] border border-[#eee] rounded-xl pl-11 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F26522]/10 focus:border-[#F26522] text-[#111] placeholder:text-[#6A6F73] transition-all shadow-sm"
              />
              {searchQuery && (
                <button onClick={() => { setSearchQuery(''); setSearchResults(null); setSearchOpen(false); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A6F73] hover:text-[#111]">
                  <X className="w-4 h-4" />
                </button>
              )}

              {searchOpen && (
                <div className="absolute top-full mt-2 left-0 w-full bg-white border border-[#eee] rounded-2xl shadow-2xl z-[100] overflow-hidden">
                  {searchLoading ? (
                    <div className="p-4 space-y-2">
                      {[1,2,3].map(i => <div key={i} className="h-12 bg-[#F8F9FA] rounded-xl animate-pulse" />)}
                    </div>
                  ) : (
                    <div className="p-2">
                      {searchResults?.courses.length > 0 ? (
                        searchResults.courses.map((c: any) => (
                          <button key={c.id} onClick={() => { router.push(`/courses/${c.id}`); setSearchOpen(false); setSearchQuery(''); }}
                            className="w-full flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-[#F8F9FA] transition-all text-left">
                            <BookOpen className="w-5 h-5 text-[#F26522]" />
                            <span className="text-sm font-bold text-[#111]">{c.title}</span>
                          </button>
                        ))
                      ) : (
                        <div className="p-6 text-center text-[#6A6F73] text-sm font-bold">No results found</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Right: Actions */}
          <div className="flex items-center gap-6 min-w-[200px] justify-end">
            <Link href="/courses" className="hidden xl:block text-sm font-bold text-[#111] hover:text-[#F26522] transition-colors">
               My Learning
            </Link>

            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#6A6F73] hover:text-[#111] hover:bg-[#F8F9FA] transition-all"
              >
                <Bell className="w-5 h-5" />
                {pendingCount > 0 && <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-[#F26522] rounded-full border-2 border-white" />}
              </button>

              {notifOpen && (
                <div className="absolute top-full mt-3 right-0 w-80 bg-white border border-[#eee] rounded-2xl shadow-2xl z-[100] overflow-hidden">
                  <div className="p-4 border-b border-[#eee] bg-[#F8F9FA] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111]">Notifications</h3>
                    {pendingCount > 0 && (
                      <span className="bg-[#F26522] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{pendingCount}</span>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto custom-scrollbar">
                    {pendingItems.length > 0 ? (
                      pendingItems.map((item: any, i: number) => (
                        <div key={i} className="p-4 border-b border-[#eee] last:border-0 hover:bg-[#F8F9FA] transition-colors cursor-pointer"
                             onClick={() => {
                               setNotifOpen(false);
                               if (user?.role === 'super_admin') router.push('/super-admin');
                               else if (user?.role === 'admin' || user?.role === 'hr') router.push('/dashboard');
                             }}>
                          <p className="text-sm font-bold text-[#111]">{item.company_name || item.user_name}</p>
                          <p className="text-xs text-[#6A6F73] mt-1 line-clamp-2">
                            {user?.role === 'super_admin' ? 'New registration request pending approval.' : `Pending submission for: ${item.module_title}`}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-[#6A6F73] flex flex-col items-center">
                        <Bell className="w-8 h-8 mb-3 opacity-20" />
                        <span className="text-sm font-bold">No new notifications</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={profileRef}>
              <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 group">
                 <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-inner", roleColor[user?.role || 'employee'])}>
                    {user?.name?.[0]?.toUpperCase()}
                 </div>
                 <ChevronDown className={cn("w-4 h-4 text-[#6A6F73] transition-transform", profileOpen && "rotate-180")} />
              </button>

              {profileOpen && (
                <div className="absolute top-full mt-3 right-0 w-64 bg-white border border-[#eee] rounded-2xl shadow-2xl z-[100] overflow-hidden">
                  <div className="p-5 border-b border-[#eee] bg-[#F8F9FA]">
                    <p className="text-sm font-bold text-[#111]">{user?.name}</p>
                    <p className="text-[10px] text-[#6A6F73] uppercase font-bold tracking-widest">{user?.role}</p>
                  </div>
                  <div className="p-2">
                    <button onClick={() => router.push('/profile')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-[#F8F9FA] text-[#6A6F73] hover:text-[#111] text-sm font-bold">
                       <User className="w-4 h-4" /> Account Settings
                    </button>
                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-50 text-red-600 text-sm font-bold">
                       <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto bg-white">
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}