import React from 'react';
import { motion } from 'framer-motion';
import {
  Heart, Clock, Star, Stethoscope, ArrowRight,
  CheckCircle, Check, Search, Sparkles, FileText,
  Activity, Pill, AlertCircle, Brain, Calendar, QrCode, Users, ShieldCheck
} from 'lucide-react';

const QUICK_SHORTCUTS = [
  { icon: Heart,       label: 'Cardiology',  key: 'consultation' },
  { icon: Users,       label: 'Pediatrics',  key: 'consultation' },
  { icon: Sparkles,    label: 'Dental',      key: 'procedure'    },
  { icon: FileText,    label: 'Radiology',   key: 'imaging'      },
  { icon: Activity,    label: 'Laboratory',  key: 'lab'          },
  { icon: Pill,        label: 'Pharmacy',    key: 'pharmacy'     },
  { icon: AlertCircle, label: 'Emergency',   key: 'emergency'    },
  { icon: Brain,       label: 'Neurology',   key: 'consultation' },
];

interface HeroSectionProps {
  heroTitle: string;
  heroHighlight: string;
  heroTitleEnd: string;
  heroSubtitle: string;
  heroBadge: string;
  trustBadges: string[];
  stats: { label: string; value: string }[];
  heroSearch: string;
  setHeroSearch: (v: string) => void;
  setServicesSearch: (v: string) => void;
  setSelectedCategory: (v: string) => void;
  onNavigateTab: (tab: 'services' | 'packages' | 'appointment' | 'card' | 'login', details?: any) => void;
  parallax: { x: number; y: number };
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseLeave: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heroTitle,
  heroHighlight,
  heroTitleEnd,
  heroSubtitle,
  heroBadge,
  trustBadges,
  stats,
  heroSearch,
  setHeroSearch,
  setServicesSearch,
  setSelectedCategory,
  onNavigateTab,
  parallax,
  onMouseMove,
  onMouseLeave,
}) => {
  return (
    <>
      {/* ─── DAYLIGHT HERO STYLES ─── */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes ecgScrollLight {
          to { stroke-dashoffset: -1000; }
        }
        .animate-ecg-hero-light {
          stroke-dasharray: 200 40;
          animation: ecgScrollLight 20s linear infinite;
        }
        @keyframes heartbeatHeroLight {
          0%, 100% { transform: scale(1); }
          25% { transform: scale(1.16); }
          40% { transform: scale(1); }
          55% { transform: scale(1.16); }
        }
        .animate-heartbeat-hero-light { animation: heartbeatHeroLight 2.2s infinite ease-in-out; }

        @keyframes waveFloatHeroLight {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-9px); }
        }
        .float-a-hero-light { animation: waveFloatHeroLight 4.8s ease-in-out infinite; }

        @keyframes rotateSlowHeroLight {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        .rotate-slow-hero-light     { animation: rotateSlowHeroLight 22s linear infinite; }
        .rotate-slow-rev-hero-light { animation: rotateSlowHeroLight 28s linear infinite reverse; }

        @keyframes pulseRingLight {
          0%   { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.45); }
          70%  { box-shadow: 0 0 0 9px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
        .pulse-ring-light { animation: pulseRingLight 2.2s ease-out infinite; }

        @keyframes progressFillHeroLight {
          from { width: 0%; }
          to   { width: var(--fill); }
        }
        .progress-fill-hero-light { animation: progressFillHeroLight 1.8s cubic-bezier(.22,.68,0,1.2) 0.9s both; }

        @keyframes particleDriftLight {
          0%, 100% { transform: translateY(0) translateX(0) scale(1); opacity: 0.45; }
          50%       { transform: translateY(-14px) translateX(6px) scale(1.12); opacity: 0.8; }
        }
        .particle-hero-light { animation: particleDriftLight var(--dur,8s) ease-in-out infinite; }

        @keyframes fadeInUpLight {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInLeftLight {
          from { opacity: 0; transform: translateX(-24px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRightLight {
          from { opacity: 0; transform: translateX(24px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        .anim-left-light  { animation: slideInLeftLight  0.65s cubic-bezier(.22,.68,0,1.2) both; }
        .anim-right-light { animation: slideInRightLight 0.65s cubic-bezier(.22,.68,0,1.2) both; }
        .hl-d1 { animation-delay: 0.05s; }
        .hl-d2 { animation-delay: 0.14s; }
        .hl-d3 { animation-delay: 0.22s; }
        .hl-d4 { animation-delay: 0.30s; }
        .hl-d5 { animation-delay: 0.38s; }
        .hl-d6 { animation-delay: 0.46s; }

        .light-glass-widget {
          background: rgba(255, 255, 255, 0.90);
          border: 1px solid rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: 0 18px 42px -12px rgba(14, 116, 144, 0.16), 0 4px 12px rgba(15, 23, 42, 0.04);
        }
        .light-stat-pill {
          background: rgba(255, 255, 255, 0.88);
          border: 1px solid rgba(186, 230, 253, 0.75);
          backdrop-filter: blur(12px);
          box-shadow: 0 10px 28px -10px rgba(14, 165, 233, 0.12);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .light-stat-pill:hover {
          transform: translateY(-2px);
          border-color: rgba(56, 189, 248, 0.85);
          box-shadow: 0 16px 34px -10px rgba(14, 165, 233, 0.20);
        }
        .light-search-bar {
          background: rgba(255, 255, 255, 0.96);
          border: 1px solid rgba(203, 213, 225, 0.85);
          box-shadow: 0 18px 45px -15px rgba(2, 132, 199, 0.16);
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .light-search-bar:focus-within {
          border-color: rgba(14, 165, 233, 0.75);
          box-shadow: 0 20px 50px -12px rgba(14, 165, 233, 0.24);
        }
        .light-shortcut-chip {
          background: rgba(255, 255, 255, 0.88);
          border: 1px solid rgba(226, 232, 240, 0.95);
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
          transition: all 0.2s ease;
        }
        .light-shortcut-chip:hover {
          background: #f0f9ff;
          border-color: #7dd3fc;
          color: #0369a1;
          transform: translateY(-2px);
          box-shadow: 0 8px 18px -6px rgba(14, 165, 233, 0.22);
        }
        .cta-light-primary {
          background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 52%, #0d9488 100%);
          box-shadow: 0 12px 28px -6px rgba(2, 132, 199, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.25);
          transition: all 0.25s ease;
        }
        .cta-light-primary:hover {
          box-shadow: 0 16px 36px -6px rgba(2, 132, 199, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.35);
          transform: translateY(-2px);
        }
        .cta-light-secondary {
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(203, 213, 225, 0.95);
          box-shadow: 0 6px 18px -6px rgba(15, 23, 42, 0.08);
          transition: all 0.25s ease;
        }
        .cta-light-secondary:hover {
          background: #f0f9ff;
          border-color: #7dd3fc;
          transform: translateY(-2px);
        }
        .cta-light-emerald {
          background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 100%);
          border: 1px solid rgba(16, 185, 129, 0.35);
          box-shadow: 0 6px 18px -6px rgba(16, 185, 129, 0.16);
          transition: all 0.25s ease;
        }
        .cta-light-emerald:hover {
          background: linear-gradient(135deg, #d1fae5 0%, #ccfbf1 100%);
          border-color: rgba(16, 185, 129, 0.55);
          transform: translateY(-2px);
        }
      `}} />

      {/* ─── LIGHT CLINICAL HERO SECTION ─── */}
      <section
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        className="relative w-full min-h-[92vh] flex flex-col overflow-hidden select-none border-b border-sky-100/90"
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f4f9ff 38%, #eefbf7 74%, #f8fbff 100%)'
        }}
      >
        {/* Subtle clinical dot matrix */}
        <div
          className="absolute inset-0 opacity-[0.45] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(14, 165, 233, 0.14) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Soft Pastel Radial Glow Blobs */}
        <div
          className="absolute -top-28 -left-24 w-[620px] h-[620px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.20) 0%, transparent 68%)' }}
        />
        <div
          className="absolute -bottom-24 -right-20 w-[560px] h-[560px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(45, 212, 191, 0.18) 0%, transparent 68%)' }}
        />
        <div
          className="absolute top-1/4 left-1/2 w-[420px] h-[420px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(129, 140, 248, 0.10) 0%, transparent 70%)' }}
        />

        {/* Soft Floating Light Particles */}
        {[
          { s: 7, top: '14%', left: '6%',  dur: '7s',   del: '0s',   c: 'bg-sky-300/45' },
          { s: 5, top: '68%', left: '10%', dur: '9.5s', del: '1.5s', c: 'bg-teal-300/45' },
          { s: 8, top: '26%', left: '91%', dur: '6.5s', del: '0.5s', c: 'bg-sky-300/40' },
          { s: 6, top: '76%', left: '84%', dur: '8s',   del: '2s',   c: 'bg-emerald-300/45' },
          { s: 4, top: '50%', left: '52%', dur: '10s',  del: '3s',   c: 'bg-indigo-300/35' },
          { s: 6, top: '12%', left: '72%', dur: '7.5s', del: '1s',   c: 'bg-teal-300/40' },
        ].map((p, i) => (
          <div
            key={i}
            className={`absolute rounded-full ${p.c} particle-hero-light pointer-events-none`}
            style={{ width: p.s, height: p.s, top: p.top, left: p.left, '--dur': p.dur, animationDelay: p.del } as React.CSSProperties}
          />
        ))}

        {/* Delicate Light Orbit Rings */}
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] pointer-events-none opacity-45">
          <div className="absolute inset-0 border border-sky-200 rounded-full rotate-slow-hero-light" />
          <div className="absolute inset-8 border border-teal-200/80 rounded-full rotate-slow-rev-hero-light" />
          <div className="absolute inset-16 border border-indigo-200/60 rounded-full rotate-slow-hero-light" style={{ animationDuration: '32s' }} />
        </div>

        {/* Subtle ECG Heartbeat Line */}
        <div className="absolute left-0 right-0 top-[54%] opacity-[0.14] pointer-events-none">
          <svg className="w-full h-24 text-teal-500" preserveAspectRatio="none" viewBox="0 0 1000 80" fill="none">
            <path
              d="M0 40 H180 L192 26 L204 54 L214 6 L224 74 L234 38 L240 40
                 H440 L452 26 L464 54 L474 6 L484 74 L494 38 L500 40
                 H700 L712 26 L724 54 L734 6 L744 74 L754 38 L760 40 H1000"
              stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
              className="animate-ecg-hero-light"
            />
          </svg>
        </div>

        {/* ── MAIN GRID ── */}
        <div className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center pt-10 pb-8 relative z-10">

          {/* ════ LEFT: COPY ════ */}
          <div className="space-y-6 text-slate-900">

            {/* Live Accredited Badge */}
            <div className="anim-left-light hl-d1 inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-bold text-sky-700 w-fit bg-white/95 border border-sky-200/80 shadow-sm shadow-sky-500/10">
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 pulse-ring-light shrink-0" />
              <span>{heroBadge}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold border border-emerald-200/80">
                <ShieldCheck className="h-3 w-3" /> Open Now
              </span>
            </div>

            {/* Headline */}
            <div className="anim-left-light hl-d2 space-y-0.5">
              <h1 className="text-[44px] sm:text-[56px] lg:text-[66px] font-black leading-[1.04] tracking-tight text-slate-900">
                {heroTitle}
              </h1>
              <h1
                className="text-[44px] sm:text-[56px] lg:text-[66px] font-black leading-[1.04] tracking-tight text-transparent bg-clip-text"
                style={{ backgroundImage: 'linear-gradient(95deg, #0284c7 0%, #0d9488 52%, #10b981 100%)', WebkitBackgroundClip: 'text' }}
              >
                {heroHighlight}
              </h1>
              <h1 className="text-[44px] sm:text-[56px] lg:text-[66px] font-black leading-[1.04] tracking-tight text-slate-900">
                {heroTitleEnd}
              </h1>
            </div>

            {/* Subtitle */}
            <p className="anim-left-light hl-d3 text-slate-600 text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-[500px]">
              {heroSubtitle}
            </p>

            {/* CTA Buttons */}
            <div className="anim-left-light hl-d4 flex flex-wrap gap-3 pt-1">
              <button
                onClick={() => onNavigateTab('appointment')}
                className="cta-light-primary flex items-center gap-2 px-7 rounded-2xl text-sm font-bold text-white cursor-pointer"
                style={{ height: '50px' }}
              >
                <Calendar className="h-4 w-4" />
                Book Appointment
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('doctors-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="cta-light-secondary flex items-center gap-2 px-6 rounded-2xl text-sm font-bold text-slate-800 cursor-pointer"
                style={{ height: '50px' }}
              >
                <Stethoscope className="h-4 w-4 text-sky-600" />
                Find a Doctor
              </button>

              <button
                onClick={() => onNavigateTab('card')}
                className="cta-light-emerald flex items-center gap-2 px-6 rounded-2xl text-sm font-bold text-emerald-700 cursor-pointer"
                style={{ height: '50px' }}
              >
                <QrCode className="h-4 w-4 text-emerald-600" />
                Patient Card
              </button>
            </div>

            {/* Trust badges */}
            <div className="anim-left-light hl-d5 grid grid-cols-2 gap-3 pt-4 max-w-md border-t border-slate-200/80">
              {trustBadges.slice(0, 4).map((badge, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                  <div className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 border border-emerald-200">
                    <Check className="h-3 w-3 text-emerald-600" />
                  </div>
                  {badge}
                </div>
              ))}
            </div>

            {/* Social proof */}
            <div className="anim-left-light hl-d6 flex items-center gap-4 pt-1">
              <div className="flex -space-x-2.5">
                {[
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80',
                  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80',
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80',
                  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80',
                ].map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt="Patient"
                    className="h-9 w-9 rounded-full object-cover border-2 border-white shadow-sm"
                  />
                ))}
              </div>
              <div className="text-xs leading-snug">
                <div className="flex items-center gap-1 font-bold text-amber-500">
                  {[...Array(5)].map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
                  <span className="ml-1 text-slate-900 font-extrabold">4.9</span>
                </div>
                <span className="text-slate-500">Trusted by 30,000+ happy patients</span>
              </div>
            </div>
          </div>

          {/* ════ RIGHT: DAYLIGHT VISUAL SHOWCASE ════ */}
          <div
            className="relative flex justify-center items-center h-[500px] sm:h-[520px] w-full anim-right-light hl-d2"
            style={{
              transform: `translate(${parallax.x * 0.5}px, ${parallax.y * 0.5}px)`,
              transition: 'transform 0.14s ease-out',
            }}
          >
            {/* Soft sunlit halo behind portrait */}
            <div
              className="absolute w-80 h-80 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(20, 184, 166, 0.12) 48%, transparent 72%)' }}
            />

            {/* Light Orbit Rings */}
            <svg className="absolute w-80 h-80 opacity-65 rotate-slow-hero-light" viewBox="0 0 320 320" fill="none">
              <circle cx="160" cy="160" r="154" stroke="#7dd3fc" strokeWidth="1.2" strokeDasharray="7 7" />
            </svg>
            <svg className="absolute w-[395px] h-[395px] opacity-55 rotate-slow-rev-hero-light" viewBox="0 0 400 400" fill="none">
              <circle cx="200" cy="200" r="195" stroke="#5eead4" strokeWidth="1.2" strokeDasharray="4 10" />
            </svg>

            {/* Doctor Portrait Frame */}
            <div
              className="relative z-10 h-64 w-64 md:h-[296px] md:w-[296px] rounded-full overflow-hidden float-a-hero-light bg-white"
              style={{
                border: '6px solid #ffffff',
                boxShadow: '0 24px 60px -12px rgba(14, 165, 233, 0.28), 0 8px 24px -6px rgba(15, 23, 42, 0.10)',
              }}
            >
              <img
                src="/assets/hero_doctor.png"
                alt="Professional Doctor at New Life Clinic"
                className="w-full h-full object-cover object-top scale-105"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=500&q=80';
                }}
              />
            </div>

            {/* Widget 1 – Next Slot (top-left) */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
              className="hidden sm:block absolute top-3 left-0 sm:-left-4 light-glass-widget rounded-2xl p-3.5 text-slate-800 w-44 z-20"
            >
              <div className="flex items-center gap-1.5 text-sky-600 font-bold text-[9px] uppercase tracking-widest mb-1.5">
                <Clock className="h-3.5 w-3.5" /> Next Slot
              </div>
              <p className="font-extrabold text-sm text-slate-900">09:30 AM Today</p>
              <p className="text-slate-500 text-[10px] mt-0.5">General Consultation</p>
              <div className="mt-2 flex items-center gap-1.5">
                <div className="h-1.5 flex-1 rounded-full overflow-hidden bg-sky-100">
                  <div className="h-full bg-gradient-to-r from-sky-500 to-teal-500 rounded-full progress-fill-hero-light" style={{ '--fill': '65%' } as React.CSSProperties} />
                </div>
                <span className="text-[9px] text-sky-700 font-bold shrink-0">65%</span>
              </div>
            </motion.div>

            {/* Widget 2 – Heart Rate (top-right) */}
            <motion.div
              animate={{ y: [0, 9, 0] }}
              transition={{ repeat: Infinity, duration: 5.1, ease: 'easeInOut' }}
              className="hidden sm:block absolute top-6 right-0 sm:right-2 light-glass-widget rounded-2xl p-3.5 text-slate-800 w-36 z-20"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Heart Rate</span>
                <Heart className="h-4 w-4 text-rose-500 fill-rose-500/20 animate-heartbeat-hero-light" />
              </div>
              <span className="text-[22px] font-black text-slate-900 block leading-none">
                72 <span className="text-xs font-semibold text-slate-400">BPM</span>
              </span>
              <svg viewBox="0 0 80 22" className="w-full mt-2" style={{ height: '22px' }}>
                <polyline
                  points="0,17 13,13 26,15 39,7 52,11 65,5 80,9"
                  fill="none" stroke="#f43f5e" strokeWidth="1.8"
                  strokeLinecap="round" strokeLinejoin="round"
                />
              </svg>
            </motion.div>

            {/* Widget 3 – Blood Pressure (mid-left) */}
            <motion.div
              animate={{ y: [0, -9, 0] }}
              transition={{ repeat: Infinity, duration: 4.2, ease: 'easeInOut' }}
              className="absolute top-1/2 -translate-y-1/2 left-0 sm:-left-8 light-glass-widget rounded-2xl p-3.5 text-slate-800 z-20"
              style={{ width: '154px' }}
            >
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Blood Pressure</span>
              <span className="text-[22px] font-black text-slate-900 mt-0.5 block leading-tight">120 / 80</span>
              <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1 mt-1">
                <CheckCircle className="h-3 w-3" /> Optimal Range
              </span>
            </motion.div>

            {/* Widget 4 – Rating (mid-right) */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut' }}
              className="absolute top-1/2 -translate-y-1/2 right-0 sm:-right-8 light-glass-widget rounded-2xl p-3.5 text-slate-800 w-32 z-20"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Rating</span>
              </div>
              <span className="text-[22px] font-black text-slate-900 block leading-none">98%</span>
              <span className="text-[9px] text-slate-500 mt-0.5 block">Verified Care</span>
              <div className="mt-2 h-1.5 rounded-full overflow-hidden bg-amber-100">
                <div className="h-full bg-amber-400 rounded-full progress-fill-hero-light" style={{ '--fill': '98%' } as React.CSSProperties} />
              </div>
            </motion.div>

            {/* Widget 5 – Stats footer (bottom center) */}
            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut' }}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 light-glass-widget rounded-2xl px-5 py-3.5 text-slate-800 grid grid-cols-3 gap-3 z-20"
              style={{ width: '295px' }}
            >
              <div className="text-center">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Doctors</span>
                <span className="text-lg font-black text-sky-600">30+</span>
              </div>
              <div className="text-center border-x border-slate-200/80">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Experience</span>
                <span className="text-lg font-black text-teal-600">15 Yrs</span>
              </div>
              <div className="text-center">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Patients</span>
                <span className="text-lg font-black text-sky-600">30k+</span>
              </div>
            </motion.div>

            {/* Emergency badge */}
            <motion.div
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
              className="absolute bottom-14 right-0 sm:-right-4 rounded-xl px-3 py-2 flex items-center gap-1.5 z-20 bg-rose-50/95 border border-rose-200 shadow-md shadow-rose-500/10"
            >
              <AlertCircle className="h-3.5 w-3.5 text-rose-500 animate-pulse" />
              <span className="text-[10px] font-extrabold text-rose-600 uppercase tracking-wider">Emergency 24/7</span>
            </motion.div>
          </div>
        </div>

        {/* ── STATS BAR + SEARCH ── */}
        <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-12 pt-2 relative z-10 space-y-4">

          {/* Stats pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {stats.slice(0, 4).map((stat, i) => (
              <div key={i} className="light-stat-pill rounded-2xl px-4 py-3.5 text-center">
                <span
                  className="text-2xl font-black block text-transparent bg-clip-text"
                  style={{ backgroundImage: 'linear-gradient(135deg, #0284c7, #0d9488)', WebkitBackgroundClip: 'text' }}
                >
                  {stat.value}
                </span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{stat.label}</span>
              </div>
            ))}
          </div>

          {/* Search bar */}
          <div className="light-search-bar rounded-2xl flex items-center gap-3 p-2">
            <div className="h-11 w-11 shrink-0 rounded-xl flex items-center justify-center bg-sky-50 border border-sky-100">
              <Search className="h-5 w-5 text-sky-600" />
            </div>
            <input
              type="text"
              value={heroSearch}
              onChange={(e) => {
                setHeroSearch(e.target.value);
                setServicesSearch(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              placeholder="Search doctors, clinical tests, procedures, ultrasound, blood panels..."
              className="flex-grow bg-transparent text-sm text-slate-800 outline-none placeholder-slate-400 py-2"
            />
            <button
              onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-6 h-11 shrink-0 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shadow-md shadow-sky-500/25"
            >
              Explore Services
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Shortcut pills */}
          <div className="flex flex-wrap gap-2 justify-center pt-1">
            {QUICK_SHORTCUTS.map((s, i) => (
              <button
                key={i}
                onClick={() => {
                  setSelectedCategory(s.key === 'pharmacy' ? 'all' : s.key);
                  document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="light-shortcut-chip flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold text-slate-600 cursor-pointer"
              >
                <s.icon className="h-3.5 w-3.5 text-sky-600" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default HeroSection;
