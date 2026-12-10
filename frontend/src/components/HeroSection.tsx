import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Heart, Clock, Star, Stethoscope, ArrowRight,
  Check, Search, Sparkles, FileText, Activity,
  Pill, AlertCircle, Brain, Calendar, QrCode, Users,
  ShieldCheck, PhoneCall, HeartHandshake
} from 'lucide-react';

const QUICK_SHORTCUTS = [
  { icon: Stethoscope, label: 'General Care', category: 'consultation', dept: 'General Medicine' },
  { icon: Users,       label: 'Pediatrics',   category: 'consultation', dept: 'Pediatrics' },
  { icon: Heart,       label: 'Cardiology',   category: 'consultation', dept: 'General Medicine' },
  { icon: Sparkles,    label: 'Dental',       category: 'procedure',    dept: 'General Medicine' },
  { icon: FileText,    label: 'Radiology',    category: 'imaging',      dept: 'Ultrasound' },
  { icon: Activity,    label: 'Laboratory',   category: 'lab',          dept: 'Laboratory' },
  { icon: Pill,        label: 'Pharmacy',     category: 'all',          dept: 'General Medicine' },
  { icon: AlertCircle, label: 'Emergency',    category: 'emergency',    dept: 'Emergency' },
  { icon: Brain,       label: 'Neurology',    category: 'consultation', dept: 'General Medicine' },
];

const QUICK_BOOK_DEPTS = [
  'General Medicine',
  'Pediatrics',
  'Gynecology',
  'Laboratory',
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
  const [selectedQuickDept, setSelectedQuickDept] = useState<string>('General Medicine');

  return (
    <section
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative w-full overflow-hidden select-none border-b border-[#E7E2D6]"
      style={{
        background: 'linear-gradient(155deg, #FCFBF7 0%, #F7F4EC 44%, #EEF6F2 100%)',
      }}
    >
      {/* Subtle warm organic ambient glows */}
      <div
        aria-hidden="true"
        className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.09) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 -right-20 w-[560px] h-[560px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(15, 118, 110, 0.11) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.35] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(15, 76, 69, 0.12) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />

      {/* ── MAIN HERO CONTENT ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-10 sm:pt-14 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

        {/* ════ LEFT: FAMILY CARE, TRUST & INSTANT BOOKING ════ */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="lg:col-span-6 space-y-6"
        >
          {/* Trust & Availability Pill */}
          <div className="inline-flex flex-wrap items-center gap-2.5 px-4 py-2 rounded-full bg-white/95 border border-[#DFD9CB] shadow-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
            </span>
            <span className="text-xs font-bold text-[#0F4C45]">{heroBadge}</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8F3EE] text-[#0F4C45] text-[10px] font-extrabold border border-[#C6E2D6]">
              <ShieldCheck className="h-3 w-3 text-[#0D9488]" /> Doctors Available Today
            </span>
          </div>

          {/* Warm Editorial Headline */}
          <h1 className="text-[40px] sm:text-[52px] lg:text-[60px] font-black leading-[1.06] tracking-tight text-[#142A27]">
            <span className="block">{heroTitle}</span>
            <span
              className="block text-transparent bg-clip-text"
              style={{
                backgroundImage: 'linear-gradient(100deg, #0F4C45 0%, #0D9488 58%, #B45309 100%)',
                WebkitBackgroundClip: 'text',
              }}
            >
              {heroHighlight}
            </span>
            <span className="block">{heroTitleEnd}</span>
          </h1>

          {/* Subtitle */}
          <p className="text-[#4B5B57] text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-[520px]">
            {heroSubtitle}
          </p>

          {/* Primary Actions: Instant Appointment Booking + Find Doctor + Patient Card */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => onNavigateTab('appointment', { department: selectedQuickDept })}
              className="inline-flex items-center gap-2.5 px-7 h-12 rounded-2xl text-sm font-bold text-white bg-[#0F4C45] hover:bg-[#0B3B35] shadow-lg shadow-[#0F4C45]/20 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <Calendar className="h-4 w-4" />
              Book Appointment Now
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                document.getElementById('doctors-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 h-12 rounded-2xl text-sm font-bold text-[#142A27] bg-white/95 border border-[#D8D1C2] hover:border-[#0F4C45]/50 hover:bg-[#FAF8F3] shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <Stethoscope className="h-4 w-4 text-[#0D9488]" />
              Meet Our Doctors
            </button>

            <button
              onClick={() => onNavigateTab('card')}
              className="inline-flex items-center gap-2 px-5 h-12 rounded-2xl text-sm font-bold text-[#0F4C45] bg-[#E8F3EE] border border-[#C6E2D6] hover:bg-[#D9ECE4] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              <QrCode className="h-4 w-4 text-[#0F4C45]" />
              Patient Card
            </button>
          </div>

          {/* Trust Checkmarks */}
          <div className="grid grid-cols-2 gap-3 pt-4 max-w-md border-t border-[#E5DFD3]">
            {trustBadges.slice(0, 4).map((badge, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs font-semibold text-[#2E423E]">
                <span className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 bg-[#E8F3EE] border border-[#C4DFD3]">
                  <Check className="h-3 w-3 text-[#0F4C45]" />
                </span>
                <span>{badge}</span>
              </div>
            ))}
          </div>

          {/* Family Trust & Social Proof */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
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
                  alt="Smiling patient"
                  className="h-9 w-9 rounded-full object-cover border-2 border-[#FCFBF7] shadow-sm"
                />
              ))}
            </div>
            <div className="text-xs leading-snug">
              <div className="flex items-center gap-1 font-bold text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
                <span className="ml-1 text-[#142A27] font-extrabold">4.9 / 5</span>
              </div>
              <span className="text-[#5B6B66]">Trusted by 30,000+ families &amp; patients</span>
            </div>
          </div>
        </motion.div>

        {/* ════ RIGHT: WARM DOCTOR PORTRAIT & LIVE AVAILABILITY CARD ════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
          className="lg:col-span-6 relative"
          style={{
            transform: `translate(${parallax.x * 0.3}px, ${parallax.y * 0.3}px)`,
            transition: 'transform 0.16s ease-out',
          }}
        >
          <div className="relative rounded-[28px] bg-white border border-[#E4DEC9] p-4 sm:p-5 shadow-[0_24px_60px_-20px_rgba(15,76,69,0.16)]">
            {/* Framed Portrait */}
            <div className="relative rounded-2xl overflow-hidden bg-[#EEF5F1] aspect-[4/3] sm:aspect-[16/11]">
              <img
                src="/assets/hero_doctor.png"
                alt="Compassionate physician at New Life Clinic"
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=900&q=80';
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0F4C45]/55 via-transparent to-transparent"
              />

              {/* Top-left Care Badge */}
              <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5DFD3] shadow-sm">
                <HeartHandshake className="h-3.5 w-3.5 text-[#0F4C45]" />
                <span className="text-[11px] font-bold text-[#142A27]">Family-Centered Care</span>
              </div>

              {/* Top-right Emergency Line Pill */}
              <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50/95 backdrop-blur-md border border-amber-200/90 shadow-sm">
                <PhoneCall className="h-3 w-3 text-amber-700" />
                <span className="text-[11px] font-extrabold text-amber-800">24/7 Urgent Care</span>
              </div>

              {/* Bottom caption over warm gradient */}
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3 text-white">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-bold text-emerald-100">
                    Same-Day Consultations
                  </p>
                  <p className="text-base sm:text-lg font-extrabold leading-tight">
                    30+ Specialists Ready to Care for You
                  </p>
                </div>
                <span className="shrink-0 px-3 py-1 rounded-full bg-emerald-500/90 text-white text-[11px] font-bold shadow">
                  Open Now
                </span>
              </div>
            </div>

            {/* Integrated Doctor Availability & Instant Slot Card */}
            <div className="mt-4 rounded-2xl bg-[#FAF8F3] border border-[#E6E0D3] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#0F4C45]" />
                  <span className="text-xs font-extrabold text-[#142A27]">
                    Quick Reserve — Today&apos;s Next Available Slot
                  </span>
                </div>
                <span className="text-[11px] font-bold text-[#0F4C45] bg-[#E6F3ED] px-2.5 py-0.5 rounded-full border border-[#C6E2D6]">
                  09:30 AM · Zero Wait
                </span>
              </div>

              {/* Department quick-select chips */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_BOOK_DEPTS.map((dept) => {
                  const active = selectedQuickDept === dept;
                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setSelectedQuickDept(dept)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0F4C45] text-white shadow-sm'
                          : 'bg-white text-[#354844] border border-[#DFD9CB] hover:border-[#0F4C45]/50'
                      }`}
                    >
                      {dept}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-4 text-[11px] text-[#566661] font-semibold">
                  <span>
                    <strong className="text-[#142A27]">15+ Yrs</strong> Serving Families
                  </span>
                  <span className="h-3 w-px bg-[#D7D1C3]" />
                  <span>
                    <strong className="text-[#142A27]">99%</strong> Patient Trust
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onNavigateTab('appointment', {
                      department: selectedQuickDept,
                      timeSlot: '09:30 AM',
                      reason: `Quick Booking for ${selectedQuickDept}`,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
                >
                  Reserve {selectedQuickDept}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── TRUST STATS, QUICK DEPARTMENT SHORTCUTS & SEARCH ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-14 space-y-5">

        {/* 4 Trust Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stats.slice(0, 4).map((stat, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white/90 border border-[#E5DFD2] px-4 py-3.5 text-center shadow-sm hover:border-[#0F4C45]/35 transition-colors"
            >
              <span className="text-2xl font-black block text-[#0F4C45]">{stat.value}</span>
              <span className="text-[11px] font-bold text-[#5C6B66] uppercase tracking-wide">
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Quick Department Shortcuts */}
        <div className="rounded-2xl bg-white/95 border border-[#E4DEC9] p-4 sm:p-5 shadow-sm space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F4C45]">
              Quick Department Shortcuts
            </span>
            <span className="text-[11px] font-medium text-[#5C6B66]">
              Jump straight to a clinic department or search tests &amp; doctors
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_SHORTCUTS.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelectedCategory(s.category);
                  setSelectedQuickDept(s.dept);
                  document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DDD0] hover:bg-[#E8F3EE] hover:border-[#99CEBC] text-xs font-bold text-[#223935] hover:text-[#0F4C45] transition-all cursor-pointer"
              >
                <s.icon className="h-3.5 w-3.5 text-[#0D9488]" />
                {s.label}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="rounded-xl bg-[#FCFBF7] border border-[#DED8C8] focus-within:border-[#0F4C45] flex items-center gap-2.5 p-1.5 transition-colors">
            <div className="h-10 w-10 shrink-0 rounded-lg flex items-center justify-center bg-[#E8F3EE]">
              <Search className="h-4.5 w-4.5 text-[#0F4C45]" />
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
              placeholder="Search doctors, family checkups, lab panels, ultrasound, pediatrics..."
              className="flex-grow bg-transparent text-sm text-[#142A27] outline-none placeholder-[#7A8782] py-1.5"
            />
            <button
              type="button"
              onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-5 h-10 shrink-0 rounded-lg bg-[#0F4C45] hover:bg-[#0B3B35] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              Explore Services
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
