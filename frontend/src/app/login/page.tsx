'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.auth.login({ email, password });
      login(data.token, data.user);
      toast.success('Login successful');
      
      if (data.user.role === 'super_admin') {
        router.push('/super-admin');
      } else {
        router.push('/dashboard');
      }
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8F9FA] relative overflow-hidden">
      {/* Background Shapes */}
      <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-[#F26522]/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-blue-500/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
           <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-xl bg-[#F26522] flex items-center justify-center shadow-lg shadow-[#F26522]/20">
                <span className="text-white font-bold text-xl">L</span>
              </div>
           </div>
           <h1 className="text-3xl font-bold text-[#111] font-heading">Welcome back</h1>
           <p className="text-[#6A6F73] mt-2">Log in to continue your learning journey</p>
        </div>

        <Card className="bg-white border-[#eee] shadow-xl shadow-black/5 rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-bold text-[#6A6F73] uppercase tracking-wider">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 bg-[#F8F9FA] border-[#eee] rounded-xl focus:ring-[#F26522]/20"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label htmlFor="password" className="text-xs font-bold text-[#6A6F73] uppercase tracking-wider">Password</Label>
                  <a href="#" className="text-xs font-bold text-[#F26522] hover:underline">Forgot password?</a>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 bg-[#F8F9FA] border-[#eee] rounded-xl focus:ring-[#F26522]/20"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-[#F26522] hover:bg-[#D54D10] text-white h-12 rounded-xl font-bold shadow-lg shadow-[#F26522]/20 transition-all active:scale-[0.98]"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-[#eee] text-center">
               <p className="text-sm text-[#6A6F73]">
                 Don't have an account? <a href="/register-company" className="text-[#F26522] font-bold hover:underline">Register your company</a>
               </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Demo Credentials */}
        <div className="mt-8 p-4 bg-white/50 backdrop-blur-sm border border-[#eee] rounded-xl text-center">
           <p className="text-[10px] font-bold text-[#6A6F73] uppercase tracking-widest mb-2">Demo Credentials</p>
           <div className="grid grid-cols-2 gap-4 text-[11px] font-medium text-[#333]">
              <div>
                 <p className="text-[#6A6F73] text-[9px] uppercase">Admin</p>
                 <p>admin@lumina.com / admin123</p>
              </div>
              <div>
                 <p className="text-[#6A6F73] text-[9px] uppercase">Super Admin</p>
                 <p>superadmin@lumina.com / super123</p>
              </div>
           </div>
        </div>
      </motion.div>
    </div>
  );
}

