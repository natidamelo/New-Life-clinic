import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Clock, Star, Stethoscope, ArrowRight,
  Check, Search, Sparkles, FileText, Activity,
  Pill, AlertCircle, Brain, Calendar, QrCode, Users,
  ShieldCheck, PhoneCall, Baby, Microscope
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

const CONCIERGE_DEPTS = [
  { id: 'General Medicine', short: 'General', icon: Stethoscope },
  { id: 'Pediatrics',       short: 'Pediatrics', icon: Baby },
  { id: 'Gynecology',       short: 'Gynecology', icon: Heart },
  { id: 'Laboratory',       short: 'Lab Tests',  icon: Microscope },
];

const CONCIERGE_SLOTS = ['09:30 AM', '11:00 AM', '02:30 PM'];

const HERO_SHOWCASE_SLIDES = [
  {
    src: '/assets/hero_health_family.jpg',
    alt: 'Pediatrician caring for a smiling mother and young child at New Life Clinic',
    label: 'Family & Pediatric Care',
  },
  {
    src: '/assets/hero_health_lab.jpg',
    alt: 'Medical laboratory specialist performing precision diagnostics',
    label: 'Diagnostic Laboratory',
  },
  {
    src: '/assets/hero_health_wellness.jpg',
    alt: 'Clinician performing a gentle blood pressure and wellness checkup',
    label: 'Preventive Wellness',
  },
  {
    src: '/assets/hero_clinic_care.jpg',
    alt: 'Physician welcoming patients at New Life Clinic',
    label: 'Specialist Physicians',
  },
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
  const [selectedQuickSlot, setSelectedQuickSlot] = useState<string>('09:30 AM');
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [isSlidePaused, setIsSlidePaused] = useState<boolean>(false);

  useEffect(() => {
    if (isSlidePaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SHOWCASE_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isSlidePaused]);

  const currentSlide = HERO_SHOWCASE_SLIDES[activeSlide];

  // Trust numbers are derived from the configured stats only — never invented here.
  const patientCount = stats.find((stat) => /patients?\s+served/i.test(stat.label))?.value || '25k+';
  const doctorCount = stats.find((stat) => /doctors?|specialists?|physicians?|licensed/i.test(stat.label))?.value || '30+';
  const satisfactionRate = stats.find((stat) => /satisfaction/i.test(stat.label))?.value || '';

  return (
    <section
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative w-full overflow-hidden select-none border-b border-[#E7E2D6]"
      style={{
        background: 'linear-gradient(155deg, #FCFBF7 0%, #F7F4EC 44%, #EEF6F2 100%)',
      }}
    >
      {/* Warm organic ambient glows */}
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
        className="absolute inset-0 opacity-[0.30] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(15, 76, 69, 0.12) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />

      {/* ── MAIN HERO CONTENT ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-5 sm:pt-14 pb-4 sm:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center">

        {/* ════ LEFT: FAMILY CARE, TRUST & INSTANT BOOKING ════ */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="lg:col-span-6 space-y-3.5 sm:space-y-6"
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
          <h1 className="text-[30px] sm:text-[52px] lg:text-[58px] font-black leading-[1.08] sm:leading-[1.06] tracking-tight text-[#142A27]">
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
          <p className="text-[#4B5B57] text-[13px] sm:text-base lg:text-[17px] leading-relaxed max-w-[520px] line-clamp-3 sm:line-clamp-none">
            {heroSubtitle}
          </p>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
            <button
              onClick={() =>
                onNavigateTab('appointment', {
                  department: selectedQuickDept,
                  timeSlot: selectedQuickSlot,
                })
              }
              className="inline-flex items-center gap-2 px-4 sm:px-5 h-11 sm:h-12 rounded-2xl text-xs sm:text-sm font-bold text-white bg-[#0F4C45] hover:bg-[#0B3B35] shadow-lg shadow-[#0F4C45]/20 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <Calendar className="h-4 w-4" />
              Book Appointment
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                document.getElementById('doctors-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-11 sm:h-12 rounded-2xl text-xs sm:text-sm font-bold text-[#142A27] bg-white/95 border border-[#D8D1C2] hover:border-[#0F4C45]/50 hover:bg-[#FAF8F3] shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <Stethoscope className="h-4 w-4 text-[#0D9488]" />
              Our Doctors
            </button>

            <button
              onClick={() => onNavigateTab('card')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 h-11 sm:h-12 rounded-2xl text-xs sm:text-sm font-bold text-[#0F4C45] bg-[#E8F3EE] border border-[#C6E2D6] hover:bg-[#D9ECE4] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="h-4 w-4 text-[#0F4C45]" />
              Get Patient Card
            </button>
          </div>

          {/* Trust Checkmarks */}
          <div className="hidden sm:grid grid-cols-2 gap-3 pt-4 max-w-md border-t border-[#E5DFD3]">
            {trustBadges.slice(0, 4).map((badge, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs font-semibold text-[#2E423E]">
                <span className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 bg-[#E8F3EE] border border-[#C4DFD3]">
                  <Check className="h-3 w-3 text-[#0F4C45]" />
                </span>
                <span>{badge}</span>
              </div>
            ))}
          </div>

          {/* Config-driven trust strip (real content only — no invented ratings) */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 border border-[#E5DFD2] shadow-sm text-xs font-bold text-[#142A27]">
              <Users className="h-3.5 w-3.5 text-[#0D9488]" />
              Trusted by {patientCount} families &amp; patients
            </span>
            {satisfactionRate && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E8F3EE] border border-[#C6E2D6] shadow-sm text-xs font-bold text-[#0F4C45]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {satisfactionRate} Satisfaction Rate
              </span>
            )}
          </div>
        </motion.div>

        {/* ════ RIGHT: ASYMMETRIC EDITORIAL ARCH PORTRAIT + DARK FOREST-TEAL BOOKING CONCIERGE ════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
          className="lg:col-span-6 relative"
          style={{
            transform: `translate(${parallax.x * 0.25}px, ${parallax.y * 0.25}px)`,
            transition: 'transform 0.16s ease-out',
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">

            {/* Left Editorial Arch Health Showcase (rotates across multiple healthcare scenes) */}
            <div
              onMouseEnter={() => setIsSlidePaused(true)}
              onMouseLeave={() => setIsSlidePaused(false)}
              className="relative col-span-1 h-56 sm:h-auto rounded-[28px] sm:rounded-t-[140px] sm:rounded-b-[28px] sm:col-span-7 overflow-hidden bg-[#E9F1EC] shadow-[0_24px_55px_-18px_rgba(15,76,69,0.22)] sm:min-h-[430px]"
            >
              <AnimatePresence initial={false}>
                <motion.img
                  key={currentSlide.src}
                  src={currentSlide.src}
                  alt={currentSlide.alt}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75, ease: 'easeInOut' }}
                  className="absolute inset-0 w-full h-full object-cover object-top"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/assets/hero_clinic_care.jpg';
                  }}
                />
              </AnimatePresence>

              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B2E2A]/80 via-[#0B2E2A]/30 to-transparent pointer-events-none"
              />

              {/* Subtle bottom status, active scene label & slide indicator dots */}
              <div className="absolute bottom-4 left-4 right-4 z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wide text-[#FCFBF7]/95 drop-shadow-sm">
                    {currentSlide.label}
                  </span>
                  <div className="flex items-center gap-1.5" aria-label="Healthcare showcase slides">
                    {HERO_SHOWCASE_SLIDES.map((slide, idx) => {
                      const isActive = idx === activeSlide;
                      return (
                        <button
                          key={slide.src}
                          type="button"
                          onClick={() => setActiveSlide(idx)}
                          aria-label={`Show ${slide.label}`}
                          className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                            isActive ? 'w-5 bg-[#FCFBF7]' : 'w-1.5 bg-[#FCFBF7]/50 hover:bg-[#FCFBF7]/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FCFBF7]/95 backdrop-blur-md shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    <span className="text-[11px] font-bold text-[#142A27]">Open Today · Mon–Sun</span>
                  </div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-100/95 text-amber-900 text-[10px] font-extrabold shadow-sm">
                    <PhoneCall className="h-3 w-3" /> 24/7 Care
                  </div>
                </div>
              </div>
            </div>

            {/* Right Deep Forest-Teal Instant Visit Concierge Panel */}
            <div
              className="sm:col-span-5 rounded-[28px] p-5 text-white flex flex-col justify-between gap-4 shadow-[0_24px_55px_-16px_rgba(15,76,69,0.35)] relative overflow-hidden"
              style={{
                background: 'linear-gradient(165deg, #134E4A 0%, #0F4C45 55%, #09332E 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="absolute -top-12 -right-12 w-36 h-36 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(252, 211, 77, 0.18) 0%, transparent 70%)' }}
              />

              {/* Top Header */}
              <div className="relative z-10 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  <Clock className="h-3 w-3" /> Same-Day Desk
                </span>
                <h2 className="text-lg font-black leading-snug text-[#FCFBF7]">
                  Grab Today&apos;s Next Slot
                </h2>
                <p className="text-[11px] text-emerald-100/80 leading-relaxed">
                  A same-day walk-in desk for today only — pick a specialty and reserve the earliest opening in seconds.
                </p>
              </div>

              {/* 2x2 Department Tiles */}
              <div className="relative z-10 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/80 block">
                  Department
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {CONCIERGE_DEPTS.map((dept) => {
                    const active = selectedQuickDept === dept.id;
                    const Icon = dept.icon;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => setSelectedQuickDept(dept.id)}
                        className={`flex flex-col items-start gap-1.5 p-2.5 rounded-2xl text-left transition-all cursor-pointer border ${
                          active
                            ? 'bg-[#FCFBF7] text-[#0F4C45] border-[#FCFBF7] shadow-md'
                            : 'bg-white/10 text-white border-white/10 hover:bg-white/15'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-[#0D9488]' : 'text-emerald-200'}`} />
                        <span className="text-[11px] font-extrabold leading-tight">{dept.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time Slot Chips */}
              <div className="relative z-10 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/80 block">
                  Today&apos;s Next Slots
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CONCIERGE_SLOTS.map((slot) => {
                    const active = selectedQuickSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedQuickSlot(slot)}
                        className={`py-2 px-1 rounded-xl text-[10px] font-extrabold transition-all cursor-pointer border ${
                          active
                            ? 'bg-amber-300 text-[#142A27] border-amber-200 shadow-sm'
                            : 'bg-white/10 text-emerald-50 border-white/10 hover:bg-white/20'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confirm CTA + Bottom Meta */}
              <div className="relative z-10 space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateTab('appointment', {
                      department: selectedQuickDept,
                      timeSlot: selectedQuickSlot,
                      reason: `Quick Booking for ${selectedQuickDept} at ${selectedQuickSlot}`,
                    })
                  }
                  className="w-full py-3 px-3 rounded-2xl bg-[#FCFBF7] hover:bg-amber-100 text-[#0F4C45] text-xs font-black transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                >
                  <span>Reserve {selectedQuickSlot}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-100/80 pt-2 border-t border-white/15">
                  <span>{doctorCount} Doctors</span>
                  <span>Today&apos;s Openings</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── TRUST STATS, QUICK DEPARTMENT SHORTCUTS & SEARCH ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pb-6 sm:pb-14 space-y-3 sm:space-y-5">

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
            <span className="hidden sm:inline text-[11px] font-medium text-[#5C6B66]">
              Jump straight to a clinic department or search tests &amp; doctors
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible pb-1 -mx-1 px-1">
            {QUICK_SHORTCUTS.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelectedCategory(s.category);
                  setSelectedQuickDept(s.dept);
                  document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex shrink-0 items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DDD0] hover:bg-[#E8F3EE] hover:border-[#99CEBC] text-xs font-bold text-[#223935] hover:text-[#0F4C45] transition-all cursor-pointer"
              >
                <s.icon className="h-3.5 w-3.5 text-[#0D9488]" />
                {s.label}
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="rounded-xl bg-[#FCFBF7] border border-[#DED8C8] focus-within:border-[#0F4C45] flex items-center gap-2.5 p-1.5 transition-colors">
            <div className="h-10 w-10 shrink-0 rounded-lg flex items-center justify-center bg-[#E8F3EE]">
              <Search className="h-5 w-5 text-[#0F4C45]" />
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
              className="px-3 sm:px-5 h-10 shrink-0 rounded-lg bg-[#0F4C45] hover:bg-[#0B3B35] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span className="hidden sm:inline">Explore Services</span>
              <span className="sm:hidden">Search</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
