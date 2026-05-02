'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { BookOpen, ShieldCheck, BarChart3, Users, ArrowRight, Globe } from 'lucide-react';
import Image from 'next/image';

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white text-[#111] overflow-hidden relative">
      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#F26522] flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-xs">L</span>
          </div>
          <span className="text-2xl font-bold tracking-tighter text-[#111]">
            Lumina<span className="text-[#F26522]">LMS</span>
          </span>
        </div>
        <div className="flex items-center gap-6">
           <Button 
            variant="ghost" 
            className="text-[#111] hover:bg-[#F8F9FA] font-bold"
            onClick={() => router.push('/login')}
          >
            Login
          </Button>
          <Button 
            className="bg-[#F26522] hover:bg-[#D54D10] text-white px-6 font-bold rounded-xl shadow-md shadow-[#F26522]/20"
            onClick={() => router.push('/register-company')}
          >
            Get Started
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl"
          >
            <div className="inline-block text-[11px] uppercase bg-[#F26522]/10 text-[#F26522] px-3 py-1.5 rounded-full font-bold tracking-widest mb-6">
              Now in Public Preview
            </div>
            <h1 className="text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight mb-6 font-heading">
              Smart Learning for <br />
              <span className="text-[#F26522]">Modern Teams</span>
            </h1>
            <p className="text-xl text-[#6A6F73] mb-10 leading-relaxed max-w-[500px]">
              The first enterprise-grade LMS built for high-performance organizations. Deploy, track, and scale talent with a premium immersive experience.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button 
                size="lg" 
                className="bg-[#F26522] hover:bg-[#D54D10] text-white px-10 h-14 text-lg rounded-xl shadow-lg shadow-[#F26522]/30 font-bold"
                onClick={() => router.push('/login')}
              >
                Join for Free
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-[#eee] text-[#111] hover:bg-[#F8F9FA] px-8 h-14 text-lg rounded-xl font-bold"
                onClick={() => router.push('/register-company')}
              >
                Register Company
              </Button>
            </div>
            
            <div className="mt-12 flex items-center gap-6">
               <div className="flex -space-x-3">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-gray-200" />
                  ))}
               </div>
               <p className="text-sm text-[#6A6F73] font-medium">
                 Trusted by <span className="text-[#111] font-bold">1,000+ teams</span> worldwide
               </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
             <div className="absolute -inset-10 bg-[#F26522]/5 rounded-full blur-[100px]" />
             <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#eee]">
                <Image 
                  src="/hero-illustration.png" 
                  alt="Learning Platform" 
                  width={800} 
                  height={600} 
                  className="w-full h-auto"
                />
             </div>
          </motion.div>
        </div>
      </main>

      {/* Features */}
      <section className="bg-[#F8F9FA] py-24">
        <div className="max-w-7xl mx-auto px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold font-heading mb-4">Everything you need to scale talent</h2>
            <p className="text-[#6A6F73] max-w-2xl mx-auto">Built from the ground up for modern enterprise workflows and deep learning experiences.</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard 
              icon={<BookOpen className="w-6 h-6 text-[#F26522]" />}
              title="Role-Based Precision"
              desc="Custom dashboards for Admins, HR Managers, and Employees with granular control."
              delay={0.2}
            />
            <FeatureCard 
              icon={<BarChart3 className="w-6 h-6 text-[#F26522]" />}
              title="Real-time Analytics"
              desc="Deep-dive into employee progress with PostgreSQL-powered reporting."
              delay={0.3}
            />
            <FeatureCard 
              icon={<ShieldCheck className="w-6 h-6 text-[#F26522]" />}
              title="Secure by Default"
              desc="Enterprise-grade security with JWT and protected API endpoints."
              delay={0.4}
            />
            <FeatureCard 
              icon={<Globe className="w-6 h-6 text-[#F26522]" />}
              title="Learning Paths"
              desc="Group courses into curated professional tracks and structured learning journeys."
              delay={0.5}
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#eee] py-12 bg-white">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-6 text-[#6A6F73] text-sm font-medium">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#F26522] flex items-center justify-center">
              <span className="text-white font-bold text-[10px]">L</span>
            </div>
            <span className="font-bold text-[#111]">Lumina LMS</span>
          </div>
          <p>© 2024 Lumina LMS. All rights reserved.</p>
          <div className="flex gap-8">
            <a href="#" className="hover:text-[#F26522] transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-[#F26522] transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc, delay }: { icon: React.ReactNode, title: string, desc: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.5 }}
      className="p-8 rounded-2xl bg-white border border-[#eee] hover:shadow-xl hover:shadow-[#F26522]/5 transition-all cursor-default"
    >
      <div className="w-12 h-12 rounded-xl bg-[#F8F9FA] flex items-center justify-center mb-6">{icon}</div>
      <h3 className="text-lg font-bold mb-3 text-[#111] font-heading">{title}</h3>
      <p className="text-sm text-[#6A6F73] leading-relaxed">{desc}</p>
    </motion.div>
  );
}

