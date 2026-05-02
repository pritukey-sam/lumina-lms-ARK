'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Building2, User, Mail, Lock, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function RegisterCompanyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [plan, setPlan] = useState<'free' | 'paid'>('free');

  const [formData, setFormData] = useState({
    companyName: '',
    adminName: '',
    adminEmail: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/register-company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.companyName,
          admin_name: formData.adminName,
          admin_email: formData.adminEmail,
          admin_password: formData.password,
          plan_type: plan,
          plan_price: plan === 'paid' ? 99.0 : 0.0,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        toast.success(data.message);
        if (plan === 'free') {
          // Allow immediate login redirect after a short delay
          setTimeout(() => router.push('/login'), 3000);
        }
      } else {
        toast.error(data.detail || 'Registration failed');
      }
    } catch (error) {
      toast.error('An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#0B0F19]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center border border-green-500/30">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white">Registration Successful!</h1>
          <p className="text-slate-400">
            {plan === 'free' 
              ? "Your account is ready. Redirecting you to login..." 
              : "Your request has been sent to our Super Admin for approval. We'll notify you once your account is active."}
          </p>
          {plan === 'paid' && (
            <Button 
              variant="outline" 
              className="mt-4 border-white/10 text-white hover:bg-white/5"
              onClick={() => router.push('/')}
            >
              Back to Home
            </Button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#0B0F19] relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full relative z-10"
      >
        <div className="text-center mb-8">
          <span className="text-2xl font-bold tracking-tighter text-white">LUMIN.LMS</span>
          <h2 className="text-3xl font-bold text-white mt-4">Start Your Journey</h2>
          <p className="text-slate-400 mt-2">Empower your team with world-class learning infrastructure.</p>
        </div>

        <Card className="bg-white/5 border-white/10 backdrop-blur-xl text-white overflow-hidden rounded-3xl shadow-2xl">
          <form onSubmit={handleSubmit}>
            <CardHeader className="pb-4">
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5">
                <button
                  type="button"
                  className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${plan === 'free' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'text-slate-400 hover:text-white'}`}
                  onClick={() => setPlan('free')}
                >
                  Free Plan
                </button>
                <button
                  type="button"
                  className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${plan === 'paid' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20' : 'text-slate-400 hover:text-white'}`}
                  onClick={() => setPlan('paid')}
                >
                  Paid Plan ($99/mo)
                </button>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-2">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="companyName" className="text-xs uppercase tracking-widest text-slate-500 font-bold">Company Name</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <Input
                      id="companyName"
                      placeholder="Acme Corp"
                      className="pl-10 bg-white/5 border-white/10 h-11 focus:border-purple-500 focus:ring-purple-500/20"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adminName" className="text-xs uppercase tracking-widest text-slate-500 font-bold">Admin Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <Input
                      id="adminName"
                      placeholder="John Doe"
                      className="pl-10 bg-white/5 border-white/10 h-11 focus:border-purple-500 focus:ring-purple-500/20"
                      value={formData.adminName}
                      onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminEmail" className="text-xs uppercase tracking-widest text-slate-500 font-bold">Admin Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <Input
                    id="adminEmail"
                    type="email"
                    placeholder="john@acme.com"
                    className="pl-10 bg-white/5 border-white/10 h-11 focus:border-purple-500 focus:ring-purple-500/20"
                    value={formData.adminEmail}
                    onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs uppercase tracking-widest text-slate-500 font-bold">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10 bg-white/5 border-white/10 h-11 focus:border-purple-500 focus:ring-purple-500/20"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                </div>
              </div>

              {plan === 'paid' && (
                <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20">
                  <p className="text-sm text-purple-200">
                    <strong>Note:</strong> Paid registrations require manual approval by our team. You will be notified via email once approved.
                  </p>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col gap-4 pb-8">
              <Button 
                type="submit" 
                className="w-full bg-purple-600 hover:bg-purple-700 h-12 rounded-xl font-bold shadow-lg shadow-purple-600/20 group"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Complete Registration
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </Button>
              <button 
                type="button"
                className="text-slate-500 hover:text-white text-sm transition-colors"
                onClick={() => router.push('/login')}
              >
                Already have an account? Log in
              </button>
            </CardFooter>
          </form>
        </Card>
      </motion.div>
    </div>
  );
}
