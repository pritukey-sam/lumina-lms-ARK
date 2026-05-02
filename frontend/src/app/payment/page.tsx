'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, CheckCircle2, ShieldCheck, 
  ArrowRight, Loader2, Lock, Sparkles,
  Zap, Building2, Wallet
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';

export default function PaymentPage() {
  const { user, login, updateUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // If user is already paid or not on a paid plan, redirect
    if (user && (user.plan_type === 'free' || user.payment_status === 'completed')) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const handlePayment = async () => {
    try {
      setLoading(true);
      // Simulate real gateway delay
      await new Promise(r => setTimeout(r, 2500));
      
      const response = await api.payment.fake();
      
      setSuccess(true);
      toast.success('Payment successful!');
      
      if (user) {
        updateUser({ ...user, payment_status: 'completed' });
      }

      setTimeout(() => {
        router.push('/dashboard');
      }, 3000);
    } catch (error: any) {
      toast.error(error.message || 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#080810] text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl relative z-10"
      >
        <AnimatePresence mode="wait">
          {!success ? (
            <motion.div
              key="payment-card"
              exit={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
              transition={{ duration: 0.4 }}
            >
              <Card className="bg-black/40 border-white/5 backdrop-blur-2xl rounded-[2.5rem] overflow-hidden shadow-2xl">
                <div className="h-2 bg-gradient-to-r from-purple-600 via-blue-500 to-emerald-500" />
                
                <CardHeader className="pt-10 pb-6 px-10 text-center">
                  <div className="w-20 h-20 bg-purple-600/20 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-purple-500/30">
                    <Wallet className="w-10 h-10 text-purple-400" />
                  </div>
                  <CardTitle className="text-3xl font-bold tracking-tight text-white"> Complete Payment </CardTitle>
                  <CardDescription className="text-zinc-400 mt-2 text-base font-medium">
                    Activate your premium company subscription for <span className="text-white font-bold">{user.company_name}</span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-10 pb-8 space-y-8">
                  {/* Summary Card */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center">
                          <Zap className="w-4 h-4 text-purple-400" />
                        </div>
                        <span className="text-zinc-400 font-bold uppercase tracking-widest text-[10px]">Active Plan</span>
                      </div>
                      <span className="bg-purple-500/20 text-purple-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-purple-500/20 uppercase tracking-widest">Paid Plan</span>
                    </div>
                    
                    <div className="flex justify-between items-end pt-2">
                      <div>
                        <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Monthly Subscription</p>
                        <p className="text-4xl font-bold text-white mt-1 italic">₹{user.plan_price || '0'}</p>
                      </div>
                      <p className="text-xs text-zinc-500 font-bold mb-1">per month</p>
                    </div>
                  </div>

                  {/* Security Badge */}
                  <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 w-fit mx-auto">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/80">Secure Simulation Active</span>
                  </div>
                </CardContent>

                <CardFooter className="px-10 pb-10 flex flex-col gap-4">
                  <Button 
                    onClick={handlePayment}
                    disabled={loading}
                    className="w-full h-16 bg-white text-black hover:bg-zinc-200 rounded-2xl font-bold text-lg transition-all shadow-[0_20px_40px_-10px_rgba(255,255,255,0.2)] group"
                  >
                    {loading ? (
                      <div className="flex items-center gap-3">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Processing...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span>Pay Now</span>
                        <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                      </div>
                    )}
                  </Button>
                  <p className="text-[10px] text-zinc-600 text-center font-bold uppercase tracking-widest leading-loose">
                    This is a payment gateway simulation.<br /> No real money will be charged.
                  </p>
                </CardFooter>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 py-12"
            >
              <div className="relative mx-auto w-32 h-32">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', damping: 12, stiffness: 200 }}
                  className="absolute inset-0 bg-emerald-500 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(16,185,129,0.4)]"
                >
                  <CheckCircle2 className="w-16 h-16 text-white" />
                </motion.div>
                <motion.div
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.3, 0.1, 0.3]
                  }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute inset-[-20px] bg-emerald-500 rounded-full blur-2xl -z-10"
                />
              </div>

              <div className="space-y-3">
                <h2 className="text-5xl font-bold tracking-tighter text-white">Payment Successful!</h2>
                <p className="text-zinc-400 font-medium text-lg">Your premium features are now unlocked.</p>
              </div>

              <div className="flex flex-col items-center gap-4">
                <div className="h-1 w-48 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2.5 }}
                    className="h-full bg-emerald-500"
                  />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Redirecting to Dashboard...</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

