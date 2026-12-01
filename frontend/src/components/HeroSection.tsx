import React from 'react';
import {
  Heart, Clock, Star, Stethoscope, ArrowRight,
  Check, Search, Sparkles, FileText,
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
    <section
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative w-full overflow-hidden bg-[#FAFAFB] border-b border-slate-200/80 select-none"
    >
      {/* Ultra-subtle top ambient wash */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[540px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(14, 165, 233, 0.08), transparent 70%), radial-gradient(ellipse 50% 45% at 88% 12%, rgba(16, 185, 129, 0.06), transparent 70%)',
        }}
      />

      {/* ── MAIN EDITORIAL GRID ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pt-10 pb-10 lg:pt-16 lg:pb-12">

        {/* ════ LEFT: EDITORIAL COPY ════ */}
        <div className="lg:col-span-7 space-y-6 text-slate-950">

          {/* Minimal Live Badge */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-700 bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-semibold text-slate-800">{heroBadge}</span>
            <span className="h-3 w-px bg-slate-200" />
            <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" /> Open Now
            </span>
          </div>

          {/* Display Headline */}
          <div className="space-y-0.5">
            <h1 className="text-[42px] sm:text-[54px] lg:text-[62px] font-extrabold leading-[1.03] tracking-[-0.035em] text-slate-950">
              {heroTitle}
            </h1>
            <h1
              className="text-[42px] sm:text-[54px] lg:text-[62px] font-extrabold leading-[1.03] tracking-[-0.035em] text-transparent bg-clip-text"
              style={{
                backgroundImage: 'linear-gradient(95deg, #0284c7 0%, #0d9488 60%, #059669 100%)',
                WebkitBackgroundClip: 'text',
              }}
            >
              {heroHighlight}
            </h1>
            <h1 className="text-[42px] sm:text-[54px] lg:text-[62px] font-extrabold leading-[1.03] tracking-[-0.035em] text-slate-950">
              {heroTitleEnd}
            </h1>
          </div>

          {/* Subtitle */}
          <p className="text-slate-600 text-base lg:text-[17px] leading-[1.65] max-w-[520px] font-normal">
            {heroSubtitle}
          </p>

          {/* Minimal Action Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onNavigateTab('appointment')}
              className="h-12 px-6 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-semibold tracking-tight transition-all shadow-[0_1px_2px_rgba(15,23,42,0.1),0_8px_20px_-6px_rgba(15,23,42,0.28)] hover:-translate-y-0.5 cursor-pointer flex items-center gap-2"
            >
              <Calendar className="h-4 w-4 text-sky-400" />
              <span>Book Appointment</span>
              <ArrowRight className="h-4 w-4 opacity-80" />
            </button>

            <button
              onClick={() => {
                const el = document.getElementById('doctors-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="h-12 px-5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 hover:border-slate-300 text-sm font-semibold tracking-tight transition-all shadow-[0_1px_2px_rgba(15,23,42,0.04)] cursor-pointer flex items-center gap-2"
            >
              <Stethoscope className="h-4 w-4 text-sky-600" />
              <span>Find a Doctor</span>
            </button>

            <button
              onClick={() => onNavigateTab('card')}
              className="h-12 px-5 rounded-xl bg-white hover:bg-emerald-50/60 text-emerald-700 border border-slate-200/90 hover:border-emerald-300 text-sm font-semibold tracking-tight transition-all shadow-[0_1px_2px_rgba(15,23,42,0.04)] cursor-pointer flex items-center gap-2"
            >
              <QrCode className="h-4 w-4 text-emerald-600" />
              <span>Patient Card</span>
            </button>
          </div>

          {/* Clean Hairline Trust Indicators */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 pt-5 max-w-lg border-t border-slate-200/80">
            {trustBadges.slice(0, 4).map((badge, i) => (
              <div key={i} className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <span className="h-4 w-4 rounded-full bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 text-emerald-600 stroke-[2.5]" />
                </span>
                <span>{badge}</span>
              </div>
            ))}
          </div>

          {/* Minimalist Social Proof */}
          <div className="flex items-center gap-3.5 pt-1">
            <div className="flex -space-x-2">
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
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-[#FAFAFB]"
                />
              ))}
            </div>
            <div className="text-xs">
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
                <span className="ml-1 font-bold text-slate-900 tabular-nums">4.9</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 font-medium">30,000+ patients</span>
              </div>
            </div>
          </div>
        </div>

        {/* ════ RIGHT: APPLE/STRIPE HEALTH PORTRAIT CARD ════ */}
        <div
          className="lg:col-span-5 relative flex justify-center lg:justify-end items-center w-full"
          style={{
            transform: `translate(${parallax.x * 0.18}px, ${parallax.y * 0.18}px)`,
            transition: 'transform 0.18s ease-out',
          }}
        >
          <div className="relative w-full max-w-[430px]">
            <div className="rounded-[24px] bg-white p-2 border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_48px_-16px_rgba(15,23,42,0.10)]">
              <div className="relative h-[420px] sm:h-[460px] w-full rounded-[18px] overflow-hidden bg-slate-100">
                <img
                  src="/assets/hero_doctor.png"
                  alt="Professional Doctor at New Life Clinic"
                  className="w-full h-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=700&q=85';
                  }}
                />

                {/* Subtle bottom gradient for dock readability */}
                <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent pointer-events-none" />

                {/* Top Minimal Pills */}
                <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 z-10">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/92 backdrop-blur-md border border-white/80 shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-semibold text-slate-800">24/7 Care & Emergency</span>
                  </div>

                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-white/80 shadow-sm">
                    <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                    <span className="text-[11px] font-bold text-slate-900 tabular-nums">98%</span>
                    <span className="text-[10px] font-medium text-slate-500 hidden sm:inline">Verified</span>
                  </div>
                </div>

                {/* Docked Glass Stat & Availability Bar */}
                <div className="absolute bottom-3.5 inset-x-3.5 z-10 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.18)] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-sky-600">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>Next Available</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-950 truncate mt-0.5 tabular-nums">
                        09:30 AM Today · General Consultation
                      </p>
                    </div>
                    <button
                      onClick={() => onNavigateTab('appointment')}
                      className="shrink-0 px-3.5 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>Book</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 pt-2.5 border-t border-slate-200/80 text-center tabular-nums">
                    <div>
                      <span className="text-sm sm:text-base font-extrabold text-slate-950 block leading-tight">30+</span>
                      <span className="text-[10px] font-medium text-slate-500">Specialists</span>
                    </div>
                    <div className="border-x border-slate-200/80">
                      <span className="text-sm sm:text-base font-extrabold text-slate-950 block leading-tight">15 Yrs</span>
                      <span className="text-[10px] font-medium text-slate-500">Experience</span>
                    </div>
                    <div>
                      <span className="text-sm sm:text-base font-extrabold text-slate-950 block leading-tight">30k+</span>
                      <span className="text-[10px] font-medium text-slate-500">Patients</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MINIMAL STATS STRIP + COMMAND SEARCH ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-14 pt-2 space-y-5">

        {/* 4-column hairline stat strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 overflow-hidden">
          {stats.slice(0, 4).map((stat, i) => (
            <div key={i} className="px-5 py-4 text-center">
              <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 block tabular-nums">
                {stat.value}
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-0.5 block">
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Clean Command-Style Search Bar */}
        <div className="rounded-2xl bg-white border border-slate-200/90 focus-within:border-sky-500/70 focus-within:ring-4 focus-within:ring-sky-500/10 shadow-[0_2px_6px_rgba(15,23,42,0.03)] flex items-center gap-3 p-1.5 transition-all">
          <div className="h-10 w-10 shrink-0 rounded-xl flex items-center justify-center bg-slate-50 border border-slate-200/70 ml-0.5">
            <Search className="h-4 w-4 text-slate-500" />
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
            className="flex-grow bg-transparent text-sm text-slate-900 outline-none placeholder-slate-400 py-2"
          />
          <button
            onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-5 h-10 shrink-0 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
          >
            <span>Explore Services</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Minimal Shortcut Chips */}
        <div className="flex flex-wrap gap-2 justify-center">
          {QUICK_SHORTCUTS.map((s, i) => (
            <button
              key={i}
              onClick={() => {
                setSelectedCategory(s.key === 'pharmacy' ? 'all' : s.key);
                document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 hover:border-slate-300 hover:bg-slate-50 text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <s.icon className="h-3.5 w-3.5 text-sky-600" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
