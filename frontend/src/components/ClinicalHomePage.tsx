import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck, Clock, ArrowRight, Activity,
  Star, Award, Stethoscope, ChevronRight, ChevronLeft, Phone,
  Mail, MapPin, CheckCircle, Send, Check,
  ChevronDown, AlertCircle, Calendar, QrCode, Microscope, Quote, Search
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { HomeContent } from '../services/homeContentService';
import { normalizeCategory } from './ClinicalServicesPage';
import { HeroSection } from './HeroSection';
import { formatLocalDateInput } from '../utils/formatters';

interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  specialization: string;
}

interface Service {
  _id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  duration?: string;
  preparation?: string;
}

interface Package {
  _id: string;
  name: string;
  price: number;
  description: string;
  validity_days: number;
  total_visits: number;
  services: any[];
  featured?: boolean;
}

interface ClinicalHomePageProps {
  doctors: Doctor[];
  services: Service[];
  packages: Package[];
  isDarkMode: boolean;
  homeContent?: HomeContent | null;
  onNavigateTab: (tab: 'services' | 'packages' | 'appointment' | 'card' | 'login', details?: any) => void;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  lab: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  imaging: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  ultrasound: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  consultation: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  procedure: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  injection: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

const TIME_SLOTS = [
  '09:00 AM', '10:30 AM', '11:45 AM', '02:00 PM', '03:30 PM', '05:00 PM'
];

export const ClinicalHomePage: React.FC<ClinicalHomePageProps> = ({
  doctors,
  services,
  packages,
  homeContent,
  onNavigateTab
}) => {
  // ── Search & Filter State
  const [heroSearch, setHeroSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [servicesSearch, setServicesSearch] = useState('');

  // ── Interactive Quick-Booking State
  const [bookingDept, setBookingDept] = useState('General Medicine');
  const [bookingDay, setBookingDay] = useState<'today' | 'tomorrow'>('today');
  const [bookingDate] = useState(() => formatLocalDateInput());
  const [selectedSlot, setSelectedSlot] = useState('09:00 AM');

  // ── Testimonials Carousel State
  const [testimonialIndex, setTestimonialIndex] = useState(0);

  // ── FAQ State
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  // ── Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ── Mouse Parallax Coordinates
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const x = (clientX - window.innerWidth / 2) / 45;
    const y = (clientY - window.innerHeight / 2) / 45;
    setParallax({ x, y });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  // ── Content Resolution with Fallbacks
  const hc = homeContent;
  const heroTitle = hc?.heroTitle || 'Healthcare That Puts';
  const heroHighlight = hc?.heroHighlight || 'Your Life';
  const heroTitleEnd = hc?.heroTitleEnd || 'First';
  const heroSubtitle = hc?.heroSubtitle || 'Experience compassionate care, advanced diagnostics, and expert medical professionals — all in one trusted clinic. Empower your health journey with our modern patient portal.';
  const heroBadge = hc?.heroBadge || 'Accredited Private Clinic in Addis Ababa';
  const trustBadges = hc?.trustBadges?.length ? hc.trustBadges : [
    'Advanced Laboratory', 'Digital Health Card', 'Same-Day Checkups', 'Certified Specialists'
  ];
  const stats = hc?.stats?.length ? hc.stats : [
    { label: 'Licensed Doctors', value: '30+' },
    { label: 'Clinical Services', value: '250+' },
    { label: 'Patients Served', value: '30,000+' },
    { label: 'Satisfaction Rate', value: '99%' },
    { label: 'Clinic Experience', value: '15+ Yrs' }
  ];
  const contactAddress = hc?.contactAddress || 'Bole Sub-City, Woreda 03, Addis Ababa, Ethiopia';
  const contactPhone = hc?.contactPhone || '+251 925 959 219';
  const contactEmailAddr = hc?.contactEmail || 'newlifemediumclinic@gmail.com';

  const testimonialsList = hc?.testimonials?.length ? hc.testimonials : [
    {
      quote: "New Life Clinic completely transformed my healthcare experience. The smart portal allowed me to register and generate my digital patient card in seconds, and the doctors were exceptionally thorough.",
      author: "Samuel Kebede",
      role: "Patient — General Medicine"
    },
    {
      quote: "As a working mother, convenience and precision are everything. Booking self-appointments for my children is seamless, and the pediatric team showed incredible warmth and expertise.",
      author: "Helen Tekle",
      role: "Patient — Pediatrics & Vaccination"
    },
    {
      quote: "I am thoroughly impressed by their automated laboratory and instant online test results. Zero waiting time and high-precision diagnostics under one modern roof.",
      author: "Dr. Nataniel Girma",
      role: "Consulting Physician"
    }
  ];

  const faqs = hc?.faqs?.length ? hc.faqs : [
    { question: 'How do I register as a new patient online?', answer: 'Click on "Self-Appointment" in the top navigation and select "No, I am a new patient" to complete registration in under two minutes. You can also visit "Get Patient Card" to instantly generate your digital barcode and QR ID card.' },
    { question: 'What privileges does the New Life Digital Patient Card offer?', answer: 'Your digital card securely stores your medical record number and QR code. Depending on your membership tier, it grants you direct discounts of up to 25% on diagnostics, zero-wait check-in kiosk access, and priority doctor scheduling.' },
    { question: 'How quickly are laboratory test results ready?', answer: 'Routine blood counts, urinalysis, and rapid screenings are completed within 45 to 60 minutes. Results are instantly accessible via your private patient portal and Telegram notification link.' },
    { question: 'Can I choose my specific specialist or physician?', answer: 'Yes! In the Self-Appointment booking wizard, you can review available physicians by medical department and pick your preferred time slot directly.' },
    { question: 'Do you offer emergency care and ambulance support?', answer: 'Yes, our clinic provides 24/7 emergency response, IV resuscitation, trauma management, and rapid dispatch across Addis Ababa. Call our emergency direct line at +251 925 959 219 anytime.' }
  ];

  const showPackages = hc?.showPackages !== false;
  const showFaq = hc?.showFaq !== false;
  const showContactForm = hc?.showContactForm !== false;

  // Auto-rotate testimonials every 7 seconds
  useEffect(() => {
    if (testimonialsList.length <= 1) return;
    const interval = setInterval(() => {
      setTestimonialIndex((prev) => (prev + 1) % testimonialsList.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [testimonialsList.length]);

  // Handle Quick Booking Teaser submit
  const handleQuickBookingSubmit = () => {
    let targetDate = bookingDate;
    if (bookingDay === 'today') {
      targetDate = formatLocalDateInput();
    } else if (bookingDay === 'tomorrow') {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      targetDate = formatLocalDateInput(d);
    }

    toast.success(`Selected ${bookingDept} for ${selectedSlot}. Continuing to confirmation...`);
    onNavigateTab('appointment', {
      department: bookingDept,
      timeSlot: selectedSlot,
      date: targetDate,
      reason: `Quick Booking for ${bookingDept} on ${targetDate} at ${selectedSlot}`
    });
  };

  // Filter services
  const filteredServices = services.filter((s) => {
    const sCat = normalizeCategory(s.category);
    const matchesCategory = selectedCategory === 'all'
      || sCat === selectedCategory.toLowerCase()
      || (selectedCategory === 'imaging' && (sCat === 'imaging' || sCat === 'ultrasound'))
      || (selectedCategory === 'procedure' && (sCat === 'procedure' || sCat === 'injection'));
    const query = (servicesSearch || heroSearch).toLowerCase().trim();
    const matchesSearch = !query || s.name.toLowerCase().includes(query) || (s.description && s.description.toLowerCase().includes(query));
    return matchesCategory && matchesSearch;
  });

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMessage) {
      toast.error('Please complete all contact fields.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      toast.success('Thank you! Our clinical reception will contact you shortly.');
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      setSubmitting(false);
    }, 1200);
  };

  // Use strictly the isolated clinic's doctor roster (no cross-tenant fallback)
  const displayDoctors = doctors;

  return (
    <div className="space-y-0 pb-10 sm:pb-20 font-sans bg-gradient-to-b from-[#FCFBF7] via-[#ffffff] to-[#F4F9F7] text-[#142A27] overflow-x-hidden">

      {/* ─── 1. WARM & TRUSTWORTHY CARE HERO SECTION ─────────────────────────── */}
      <HeroSection
        heroTitle={heroTitle}
        heroHighlight={heroHighlight}
        heroTitleEnd={heroTitleEnd}
        heroSubtitle={heroSubtitle}
        heroBadge={heroBadge}
        trustBadges={trustBadges}
        stats={stats}
        heroSearch={heroSearch}
        setHeroSearch={setHeroSearch}
        setServicesSearch={setServicesSearch}
        setSelectedCategory={setSelectedCategory}
        onNavigateTab={onNavigateTab}
        parallax={parallax}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      />

      {/* ─── 2. INTERACTIVE QUICK-BOOKING TIME SLOT SELECTOR ─────────────────── */}
      <section className="hidden md:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-30">
        <div className="p-6 md:p-8 rounded-3xl bg-white/95 border border-[#DFD9CB] shadow-[0_24px_60px_-15px_rgba(15,76,69,0.14)] backdrop-blur-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#EDE8DC]">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-600 animate-ping" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C45]">
                  Express Priority Reservation
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-black text-[#142A27] tracking-tight mt-1">
                Instant Care Booking — Pick a Specialty &amp; Slot
              </h2>
              <p className="text-xs text-[#566661] mt-0.5">
                Reserve your consultation with board-certified physicians in 60 seconds with no upfront fee.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[#E8F3EE] text-[#0F4C45] border border-[#C6E2D6] flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-[#0D9488]" />
                Zero Queue Waiting
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-6 items-end">
            {/* Step 1: Department Selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#566661] uppercase tracking-widest block">
                1. Select Department
              </label>
              <select
                value={bookingDept}
                onChange={(e) => setBookingDept(e.target.value)}
                className="w-full h-11 px-3.5 text-xs font-semibold rounded-xl border border-[#DDD7C8] bg-[#FAF8F3] text-[#142A27] outline-none focus:border-[#0F4C45] focus:bg-white transition-colors"
              >
                <option value="General Medicine">General Medicine</option>
                <option value="Pediatrics">Pediatrics & Child Care</option>
                <option value="Ultrasound">Ultrasound & Radiology</option>
                <option value="Laboratory">Laboratory Diagnostics</option>
                <option value="Gynecology">Gynecology & Obstetrics</option>
                <option value="Emergency">Urgent Care / Emergency</option>
              </select>
            </div>

            {/* Step 2: Date Selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#566661] uppercase tracking-widest block">
                2. Preferred Day
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setBookingDay('today')}
                  className={`h-11 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    bookingDay === 'today'
                      ? 'bg-[#0F4C45] text-white shadow-md shadow-[#0F4C45]/20'
                      : 'border border-[#DDD7C8] bg-[#FAF8F3] text-[#354844] hover:border-[#0F4C45]/50 hover:bg-[#E8F3EE]/60'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Today
                </button>
                <button
                  onClick={() => setBookingDay('tomorrow')}
                  className={`h-11 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    bookingDay === 'tomorrow'
                      ? 'bg-[#0F4C45] text-white shadow-md shadow-[#0F4C45]/20'
                      : 'border border-[#DDD7C8] bg-[#FAF8F3] text-[#354844] hover:border-[#0F4C45]/50 hover:bg-[#E8F3EE]/60'
                  }`}
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* Step 3: Time Slot Pills */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#566661] uppercase tracking-widest block">
                3. Choose Available Slot
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_SLOTS.slice(0, 3).map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setSelectedSlot(slot)}
                    className={`h-11 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      selectedSlot === slot
                        ? 'bg-[#0F4C45] text-white shadow-sm shadow-[#0F4C45]/20'
                        : 'border border-[#DDD7C8] bg-[#FAF8F3] text-[#354844] hover:border-[#0F4C45]/50 hover:bg-[#E8F3EE]/60'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Book CTA Button */}
            <div>
              <button
                onClick={handleQuickBookingSubmit}
                className="w-full h-11 rounded-xl text-xs font-bold bg-[#0F4C45] hover:bg-[#0B3B35] text-white shadow-lg shadow-[#0F4C45]/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Confirm &amp; Reserve Slot</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. WHY CHOOSE US: LIGHT AIRY BENTO GRID ─────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-20 space-y-5 sm:space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-block">
            Why New Life Clinic
          </span>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900">
            Next-Generation Medical Care Built Around You
          </h2>
          <p className="text-sm text-slate-600">
            We integrate accredited medical specialists with modern laboratory diagnostics and digital patient workflows to deliver calm, transparent healthcare.
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4 sm:gap-6">

          {/* Bento Card 1 (Large 8 Cols): Luminous Light Pastel Laboratory Card */}
          <div className="sm:col-span-2 md:col-span-8 rounded-3xl p-5 sm:p-8 bg-gradient-to-br from-sky-50 via-white to-teal-50 text-slate-900 border border-sky-200/80 relative overflow-hidden shadow-[0_20px_50px_-15px_rgba(14,165,233,0.16)] flex flex-col justify-between group">
            <div className="absolute -right-12 -top-12 w-72 h-72 bg-sky-200/35 rounded-full blur-3xl pointer-events-none group-hover:scale-125 transition-transform duration-700" />
            <div className="absolute -left-12 -bottom-12 w-60 h-60 bg-teal-200/30 rounded-full blur-3xl pointer-events-none" />
            <div className="space-y-4 relative z-10">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-500 flex items-center justify-center shadow-md shadow-sky-500/20">
                  <Microscope className="h-6 w-6 text-white" />
                </div>
                <span className="inline-block px-3.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-white/90 text-sky-700 border border-sky-200">
                  Accredited High-Throughput Diagnostic Facility
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black leading-snug text-slate-900">
                Automated Clinical Laboratory with 45-Minute Rapid Turnaround
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm max-w-xl leading-relaxed">
                Full-spectrum hematology (CBC), clinical biochemistry (LFT, RFT, Lipid, RBS), serology, and hormonal assays. Automated barcode specimen tracking eliminates human error with immediate digital delivery to your patient portal.
              </p>
            </div>
            <div className="pt-6 border-t border-sky-200/70 mt-6 grid grid-cols-3 gap-4 relative z-10 text-left">
              <div className="p-3.5 rounded-2xl bg-white/85 border border-sky-100 shadow-sm">
                <span className="block text-2xl font-black text-sky-600">45 Min</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Routine Test Results</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/85 border border-teal-100 shadow-sm">
                <span className="block text-2xl font-black text-teal-600">99.8%</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Diagnostic Precision</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/85 border border-sky-100 shadow-sm">
                <span className="block text-2xl font-black text-sky-600">250+</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase">Certified Lab Tests</span>
              </div>
            </div>
          </div>

          {/* Bento Card 2 (4 Cols): Digital Health Card */}
          <div className="md:col-span-4 rounded-3xl p-7 bg-white border border-slate-200/80 shadow-[0_14px_35px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between hover:border-emerald-300 hover:-translate-y-1 transition-all group">
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center">
                <QrCode className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                Smart Digital Patient Card & QR System
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your encrypted medical passport. Store clinical history, scan for express check-in, and enjoy up to 25% direct treatment discounts on tests.
              </p>
            </div>
            <div className="pt-6 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-600">Instant Telegram & PDF ID</span>
              <button
                onClick={() => onNavigateTab('card')}
                className="h-9 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[11px] font-bold transition-all cursor-pointer"
              >
                Claim Card
              </button>
            </div>
          </div>

          {/* Bento Card 3 (4 Cols): Zero-Wait Express Triage */}
          <div className="md:col-span-4 rounded-3xl p-7 bg-white border border-slate-200/80 shadow-[0_14px_35px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between hover:border-indigo-300 hover:-translate-y-1 transition-all">
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                Zero-Wait Express Triage
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Digital kiosk check-in and synchronized patient assignment. Average queue wait times under 15 minutes with real-time nurse vitals check.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Average Wait: &lt; 15 Mins
            </div>
          </div>

          {/* Bento Card 4 (4 Cols): 3D/4D Diagnostic Ultrasound */}
          <div className="md:col-span-4 rounded-3xl p-7 bg-white border border-slate-200/80 shadow-[0_14px_35px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between hover:border-amber-300 hover:-translate-y-1 transition-all">
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                3D/4D High-Definition Ultrasound
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Precision fetal tracking, abdominal organs, and pelvic ultrasound imaging interpreted by dedicated sonography radiologists.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-amber-600">Same-Day Digital Scans</span>
              <button
                onClick={() => onNavigateTab('appointment')}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Book Scan <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Bento Card 5 (4 Cols): 24/7 Multi-Disciplinary Emergency */}
          <div className="md:col-span-4 rounded-3xl p-7 bg-gradient-to-br from-rose-50/90 via-white to-orange-50/60 border border-rose-200/80 shadow-[0_14px_35px_-12px_rgba(244,63,94,0.12)] flex flex-col justify-between hover:border-rose-300 hover:-translate-y-1 transition-all">
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-rose-100/80 text-rose-600 border border-rose-200 flex items-center justify-center">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                24/7 Dedicated Clinical Emergency
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Continuous on-site medical doctors, minor surgery theater, wound care, and trauma management on call around the clock.
              </p>
            </div>
            <div className="pt-4 border-t border-rose-200/60 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-rose-600 truncate">Hotline: {contactPhone}</span>
              <a
                href={`tel:${contactPhone.replace(/\s/g, '')}`}
                className="h-8 px-3.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 shadow-sm shadow-rose-500/20"
              >
                <Phone className="h-3 w-3" /> Call
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* ─── 4. INTERACTIVE SERVICES & DIAGNOSTIC TESTS EXPLORER ─────────────── */}
      <section id="services-section" className="mt-10 sm:mt-24 py-8 sm:py-16 bg-gradient-to-b from-sky-50/50 via-white to-teal-50/30 border-y border-sky-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-white text-sky-700 border border-sky-200 shadow-sm inline-block">
                Clinical Directory
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Explore Our Medical Services & Diagnostic Tests
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Transparent pricing, clear preparation requirements, and instant online booking.
              </p>
            </div>

            {/* In-Section Live Search Input */}
            <div className="w-full md:w-72">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-500" />
                <input
                  type="text"
                  value={servicesSearch}
                  onChange={(e) => setServicesSearch(e.target.value)}
                  placeholder="Filter services..."
                  className="w-full h-11 pl-10 pr-3 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 outline-none focus:border-sky-500 shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Category Tab Pills */}
          <div className="flex gap-2 overflow-x-auto md:flex-wrap md:overflow-visible pb-3 border-b border-slate-200/70">
            {[
              { id: 'all', label: 'All Services' },
              { id: 'lab', label: 'Laboratory Diagnostics' },
              { id: 'imaging', label: 'Imaging & Ultrasound' },
              { id: 'consultation', label: 'Doctor Consultations' },
              { id: 'procedure', label: 'Procedures & Minor Surgery' },
              { id: 'injection', label: 'Injections & Nursing' }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-md shadow-sky-500/20'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-sky-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Services Cards Grid */}
          {filteredServices.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 max-md:[&>*:nth-child(n+5)]:hidden">
              {filteredServices.slice(0, 9).map((service) => {
                const catBadge = CATEGORY_COLORS[service.category.toLowerCase()] || CATEGORY_COLORS.lab;
                return (
                  <div
                    key={service._id}
                    className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-sky-500/10 hover:border-sky-300 transition-all flex flex-col justify-between group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${catBadge.bg} ${catBadge.text} border ${catBadge.border}`}>
                          {service.category}
                        </span>
                        <span className="text-base font-black text-slate-900">
                          {service.price} <span className="text-xs font-semibold text-slate-400">ETB</span>
                        </span>
                      </div>
                      <h4 className="text-base font-black text-slate-800 group-hover:text-sky-600 transition-colors">
                        {service.name}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {service.description || 'Standard high-precision diagnostic and clinical procedure performed by certified clinic specialists.'}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
                        <Clock className="h-3.5 w-3.5 text-teal-500" />
                        <span>{service.duration || 'Same-day report'}</span>
                      </div>
                      <button
                        onClick={() => {
                          onNavigateTab('appointment', {
                            reason: `Book service: ${service.name}`,
                            department: service.category.toLowerCase().includes('lab') ? 'Laboratory' : service.category.toLowerCase().includes('imaging') ? 'Ultrasound' : 'General Medicine'
                          });
                        }}
                        className="px-4 py-1.5 rounded-xl bg-sky-50 hover:bg-gradient-to-r hover:from-sky-500 hover:to-teal-500 hover:text-white text-sky-700 border border-sky-200 hover:border-transparent text-xs font-bold transition-all cursor-pointer"
                      >
                        Book Service
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-3xl bg-white border border-dashed border-slate-200 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800">
                {services.length === 0 ? 'No Clinical Services Published Yet' : 'No Matching Services Found'}
              </p>
              <p className="text-xs text-slate-500">
                {services.length === 0
                  ? 'This clinic has not added any public services or diagnostic tests yet.'
                  : 'Try clearing your search or selecting All Services.'}
              </p>
            </div>
          )}

          {/* View All Services Footer */}
          <div className="text-center pt-4">
            <button
              onClick={() => onNavigateTab('services')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs font-bold bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 transition-all shadow-md shadow-sky-500/10 cursor-pointer"
            >
              <span>
                {services.length > 0
                  ? `View All ${services.length} Services & Clinical Tests`
                  : 'Open Services Directory'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── 5. FEATURED DOCTORS & SPECIALISTS SHOWCASE ──────────────────────── */}
      {displayDoctors.length > 0 && (
      <section id="doctors-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-24 space-y-5 sm:space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200 inline-block">
              Clinical Team
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Meet Our Board-Certified Medical Specialists
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Experienced, dedicated medical practitioners committed to delivering patient-first excellence.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('appointment')}
            className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Schedule Specialist Consultation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-1">
          {displayDoctors.slice(0, 4).map((doc, idx) => (
            <div
              key={doc.id || idx}
              className="min-w-[230px] sm:min-w-0 snap-start shrink-0 sm:shrink p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-sky-500/10 hover:border-sky-300 transition-all flex flex-col justify-between text-center group"
            >
              <div className="space-y-4">
                {/* Doctor Avatar Badge */}
                <div className="relative mx-auto w-24 h-24 rounded-2xl overflow-hidden border-2 border-sky-200 bg-gradient-to-tr from-sky-50 via-white to-teal-50 flex items-center justify-center shadow-inner">
                  <Stethoscope className="h-10 w-10 text-sky-500 opacity-80 group-hover:scale-110 transition-transform duration-300" />
                  <span className="absolute bottom-1.5 right-1.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" title="Available Today" />
                </div>

                <div>
                  <h4 className="text-base font-black text-slate-900">
                    {doc.firstName} {doc.lastName}
                  </h4>
                  <p className="text-xs font-semibold text-sky-600 mt-0.5">
                    {doc.specialization}
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase tracking-wider">
                    {doc.role.toUpperCase()}
                  </span>
                </div>

                {/* Rating & Availability */}
                <div className="pt-1 flex items-center justify-center gap-1 text-xs text-amber-500 font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  <span>4.9</span>
                  <span className="text-[10px] text-slate-400 font-normal">(120+ reviews)</span>
                </div>
              </div>

              <div className="pt-6 mt-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    onNavigateTab('appointment', {
                      doctorId: doc.id,
                      reason: `Consultation with ${doc.firstName} ${doc.lastName} (${doc.specialization})`
                    });
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white text-xs font-bold transition-all shadow-md shadow-sky-500/15 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Book Consultation</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* ─── 6. 24/7 EMERGENCY & CRITICAL URGENT CARE BANNER (LIGHT EDITION) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-20">
        <div className="p-5 sm:p-8 md:p-10 rounded-3xl bg-gradient-to-r from-rose-50 via-white to-amber-50/70 border border-rose-200/90 shadow-[0_20px_50px_-15px_rgba(244,63,94,0.14)] relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-100/80 text-rose-700 border border-rose-200">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              24/7 Immediate Emergency Dispatch
            </div>
            <h3 className="text-xl sm:text-3xl font-black tracking-tight leading-tight text-slate-900">
              Medical Emergency in Addis Ababa? We Are Open 24/7.
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Immediate trauma care, acute cardiac & asthma stabilization, rapid fluid resuscitation, and ambulance transfer. Continuous clinical officers on duty in Bole Sub-City.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <a
              href={`tel:${contactPhone.replace(/\s/g, '')}`}
              className="px-7 h-12 rounded-full bg-gradient-to-r from-rose-500 to-red-500 hover:from-rose-600 hover:to-red-600 text-white font-extrabold text-xs tracking-wide shadow-lg shadow-rose-500/25 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
            >
              <Phone className="h-4 w-4 animate-bounce" />
              <span>Call Emergency: {contactPhone}</span>
            </a>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(contactAddress)}`}
              target="_blank"
              rel="noreferrer"
              className="px-6 h-12 rounded-full bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold text-xs transition-all flex items-center gap-2 shadow-sm"
            >
              <MapPin className="h-4 w-4" />
              <span>Get Directions</span>
            </a>
          </div>
        </div>
      </section>

      {/* ─── 7. 5-STEP PATIENT JOURNEY INTERACTIVE FLOW ──────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-24 space-y-6 sm:space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-block">
            Seamless Experience
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Your Healthcare Journey in 5 Simple Steps
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            From booking your first consultation to accessing digital lab reports on your phone.
          </p>
        </div>

        <div className="relative">
          {/* Subtle connecting timeline rail on desktop */}
          <div className="hidden lg:block absolute top-11 left-12 right-12 h-0.5 bg-gradient-to-r from-sky-200 via-teal-200 to-emerald-200 pointer-events-none" />

          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-5 gap-4 relative z-10 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-1">
            {[
              {
                step: '01',
                title: 'Book Online',
                desc: 'Select preferred doctor, specialty, or diagnostic package in under 60 seconds.',
                icon: Calendar
              },
              {
                step: '02',
                title: 'Express Check-In',
                desc: 'Scan your QR patient card at reception kiosk for immediate queue integration.',
                icon: QrCode
              },
              {
                step: '03',
                title: 'Doctor Consult',
                desc: 'Meet your dedicated physician for in-depth medical evaluation and vitals checking.',
                icon: Stethoscope
              },
              {
                step: '04',
                title: 'Same-Day Tests',
                desc: 'Get rapid laboratory or ultrasound scans performed immediately on-site.',
                icon: Activity
              },
              {
                step: '05',
                title: 'Digital Results',
                desc: 'Access verified lab results and electronic prescriptions straight from Telegram.',
                icon: ShieldCheck
              }
            ].map((j, idx) => (
              <div
                key={idx}
                className="min-w-[210px] sm:min-w-0 snap-start shrink-0 sm:shrink p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm relative space-y-3 group hover:border-sky-300 hover:shadow-lg hover:shadow-sky-500/10 hover:-translate-y-1 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-50 to-teal-50 border border-sky-200/70 text-sky-600 flex items-center justify-center">
                    <j.icon className="h-5 w-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-50 text-sky-600 border border-sky-100">
                    {j.step}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-900">
                  {j.title}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {j.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 8. PREVENTATIVE CARE & HEALTH PACKAGES ──────────────────────────── */}
      {showPackages && packages.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-24 space-y-5 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-2">
              <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block">
                Comprehensive Plans
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Health Packages & Checkup Plans
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Preventative health packages designed for long-term health tracking and savings.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('packages')}
              className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View all packages</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-1">
            {packages.slice(0, 3).map((pkg) => (
              <div
                key={pkg._id}
                className={`relative min-w-[260px] md:min-w-0 snap-start shrink-0 md:shrink p-5 md:p-7 rounded-3xl border flex flex-col justify-between gap-4 md:gap-6 transition-all ${
                  pkg.featured
                    ? 'border-sky-300 bg-gradient-to-b from-sky-50/80 via-white to-teal-50/50 shadow-xl shadow-sky-500/10'
                    : 'border-slate-200/80 bg-white hover:shadow-lg hover:border-sky-200'
                }`}
              >
                {pkg.featured && (
                  <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-sm">
                    Most Popular
                  </span>
                )}

                <div className="space-y-3">
                  <h4 className="font-extrabold text-lg text-slate-900">{pkg.name}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{pkg.description}</p>

                  <div className="py-4 border-y border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Validity Period</span>
                      <span className="font-semibold text-slate-800">{pkg.validity_days} Days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Included Visits</span>
                      <span className="font-semibold text-slate-800">{pkg.total_visits} Visits</span>
                    </div>
                  </div>

                  {/* Included Services Checklist */}
                  {pkg.services && pkg.services.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Included Tests:</span>
                      {pkg.services.slice(0, 3).map((svc: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                          <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">{typeof svc === 'string' ? svc : svc.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <div>
                    <span className="text-2xl font-black text-sky-600">{pkg.price}</span>
                    <span className="text-xs font-bold text-slate-400 ml-1">ETB</span>
                  </div>
                  <button
                    onClick={() => onNavigateTab('appointment', { reason: `Book Health Package: ${pkg.name}` })}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      pkg.featured
                        ? 'bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white shadow-md shadow-sky-500/20'
                        : 'bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200'
                    }`}
                  >
                    Select Plan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ─── 9. VERIFIED PATIENT TESTIMONIALS CAROUSEL ───────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-24 space-y-5 sm:space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-block">
            Verified Experiences
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            What Our Patients Say
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Real feedback from patients who trust New Life Clinic for their family healthcare.
          </p>
        </div>

        {/* Carousel Card */}
        <div className="max-w-4xl mx-auto relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={testimonialIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.35 }}
              className="p-8 md:p-12 rounded-3xl bg-gradient-to-br from-white via-sky-50/40 to-teal-50/30 border border-sky-100 shadow-[0_20px_50px_-15px_rgba(14,165,233,0.14)] text-center relative overflow-hidden"
            >
              <Quote className="h-12 w-12 text-sky-200/80 mx-auto mb-3" />
              <div className="flex justify-center gap-1 text-amber-400 mb-5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-amber-400" />
                ))}
              </div>

              <blockquote className="text-lg md:text-xl font-medium text-slate-700 italic leading-relaxed max-w-2xl mx-auto">
                “{testimonialsList[testimonialIndex].quote}”
              </blockquote>

              <div className="mt-6 space-y-1">
                <h4 className="text-sm font-black text-slate-900">
                  {testimonialsList[testimonialIndex].author}
                </h4>
                <p className="text-xs text-sky-600 font-semibold">
                  {testimonialsList[testimonialIndex].role}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Carousel Controls */}
          <div className="flex items-center justify-center gap-3 pt-6">
            <button
              onClick={() => setTestimonialIndex((prev) => (prev - 1 + testimonialsList.length) % testimonialsList.length)}
              className="h-9 w-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:bg-sky-500 hover:text-white hover:border-sky-500 transition-all cursor-pointer"
              aria-label="Previous Testimonial"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {testimonialsList.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setTestimonialIndex(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    testimonialIndex === i ? 'w-6 bg-sky-500' : 'w-2 bg-slate-300'
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => setTestimonialIndex((prev) => (prev + 1) % testimonialsList.length)}
              className="h-9 w-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:bg-sky-500 hover:text-white hover:border-sky-500 transition-all cursor-pointer"
              aria-label="Next Testimonial"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── 10. FAQ ACCORDION & QUICK CONTACT INQUIRY ───────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-24 pb-4 sm:pb-8 space-y-6 sm:space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">

          {/* FAQ Accordion (7 cols) */}
          {showFaq && (
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 inline-block">
                  Help & Answers
                </span>
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 mt-2">
                  Frequently Asked Questions
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Everything you need to know about registering, appointments, and diagnostic results.
                </p>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border overflow-hidden transition-all ${
                        isOpen
                          ? 'border-sky-300 bg-sky-50/40 shadow-md shadow-sky-500/5'
                          : 'border-slate-200/80 bg-white shadow-sm'
                      }`}
                    >
                      <button
                        onClick={() => setActiveFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between px-5 py-4 text-xs sm:text-sm font-bold text-left cursor-pointer hover:bg-sky-50/50 transition-colors gap-4"
                      >
                        <span className="text-slate-800">{faq.question}</span>
                        <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-sky-600' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <p className="px-5 pb-4 pt-2 text-xs text-slate-600 leading-relaxed border-t border-sky-100 bg-white/70">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Inquiry & Contact Card (5 cols) */}
          <div className={`${showFaq ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-6`}>
            {/* Quick Inquiry Form */}
            {showContactForm && (
              <form
                onSubmit={handleContact}
                className="p-7 rounded-3xl border border-sky-100 bg-white shadow-[0_20px_50px_-15px_rgba(14,165,233,0.14)] space-y-4"
              >
                <div>
                  <h4 className="text-base font-black text-slate-900">Quick Clinical Inquiry</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Send a message to our reception desk.</p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Full Name</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Abebe Bekele"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 bg-sky-50/30 text-slate-800 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Email or Phone</label>
                    <input
                      type="text"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="e.g. abebe@email.com or +251..."
                      className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 bg-sky-50/30 text-slate-800 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Your Inquiry</label>
                    <textarea
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Ask about tests, doctors, appointments, or packages..."
                      className="w-full p-3 text-xs rounded-xl border border-slate-200 bg-sky-50/30 text-slate-800 outline-none focus:border-sky-500 focus:bg-white transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white shadow-md shadow-sky-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Send Inquiry Message'}
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* Clinic Info Card */}
            <div className="p-6 rounded-3xl border border-slate-200/80 bg-white shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-slate-400 uppercase tracking-widest text-[9px] block">Location</span>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(contactAddress)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-slate-800 hover:text-sky-600 transition-colors"
                  >
                    {contactAddress}
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-slate-700 hover:text-sky-600">
                  <Phone className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span className="font-bold truncate">{contactPhone}</span>
                </a>
                <a href={`mailto:${contactEmailAddr}`} className="flex items-center gap-2 text-slate-700 hover:text-sky-600">
                  <Mail className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                  <span className="font-bold truncate">Email Us</span>
                </a>
              </div>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
};
