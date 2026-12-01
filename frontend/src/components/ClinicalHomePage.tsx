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

  // Doctor roster (fallback if empty)
  const displayDoctors = doctors.length > 0 ? doctors : [
    { id: '1', firstName: 'DR', lastName: 'Natan', role: 'doctor', specialization: 'Internal & General Medicine' },
    { id: '2', firstName: 'Mahlet', lastName: 'Yohannes', role: 'imaging', specialization: 'Ultrasound & Radiology Specialist' },
    { id: '3', firstName: 'Semhal', lastName: 'Melaku', role: 'nurse', specialization: 'Senior Clinical Nursing' },
    { id: '4', firstName: 'Medina', lastName: 'Negash', role: 'lab', specialization: 'Chief Diagnostic Laboratory' }
  ];

  return (
    <div className="space-y-0 pb-20 font-sans bg-[#FAFAFB] text-slate-950 overflow-x-hidden">

      {/* ─── 1. APPLE / STRIPE HEALTH MINIMAL HERO ──────────────────────────────── */}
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

      {/* ─── 2. INTERACTIVE QUICK-BOOKING BAR ───────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-30">
        <div className="p-6 md:p-7 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_40px_-18px_rgba(15,23,42,0.10)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200/70">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-sky-600">
                  Express Reservation
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-extrabold text-slate-950 tracking-[-0.02em] mt-1">
                Instant Care Booking — Pick a Specialty & Slot
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Reserve your consultation with board-certified physicians in 60 seconds with no upfront fee.
              </p>
            </div>
            <span className="w-fit px-3 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-50/80 text-emerald-700 border border-emerald-200/80 flex items-center gap-1.5 shrink-0">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
              Zero Queue Waiting
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-5 items-end">
            {/* Step 1: Department Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">
                1. Department
              </label>
              <select
                value={bookingDept}
                onChange={(e) => setBookingDept(e.target.value)}
                className="w-full h-11 px-3.5 text-xs font-semibold rounded-xl border border-slate-200/90 bg-slate-50/70 text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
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
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">
                2. Preferred Day
              </label>
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100/80 border border-slate-200/70 gap-1">
                <button
                  onClick={() => setBookingDay('today')}
                  className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    bookingDay === 'today'
                      ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5 text-sky-600" />
                  Today
                </button>
                <button
                  onClick={() => setBookingDay('tomorrow')}
                  className={`h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    bookingDay === 'tomorrow'
                      ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* Step 3: Time Slot Pills */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">
                3. Available Slot
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_SLOTS.slice(0, 3).map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setSelectedSlot(slot)}
                    className={`h-11 rounded-xl text-[11px] font-semibold tabular-nums transition-all cursor-pointer ${
                      selectedSlot === slot
                        ? 'bg-slate-950 text-white shadow-sm'
                        : 'border border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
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
                className="w-full h-11 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Confirm & Reserve Slot</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. WHY CHOOSE US: MINIMAL BENTO GRID ──────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-sky-700 border border-slate-200/90 inline-block">
            Why New Life Clinic
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-950">
            Next-Generation Medical Care Built Around You
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            We integrate accredited medical specialists with modern laboratory diagnostics and digital patient workflows to deliver calm, transparent healthcare.
          </p>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

          {/* Bento Card 1 (Large 8 Cols): Laboratory */}
          <div className="md:col-span-8 rounded-2xl p-7 sm:p-8 bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200/70 text-sky-600 flex items-center justify-center">
                  <Microscope className="h-5 w-5" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-slate-50 text-slate-700 border border-slate-200/80">
                  Accredited High-Throughput Diagnostic Facility
                </span>
              </div>
              <h3 className="text-2xl sm:text-[28px] font-extrabold tracking-[-0.025em] leading-snug text-slate-950">
                Automated Clinical Laboratory with 45-Minute Rapid Turnaround
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm max-w-xl leading-relaxed">
                Full-spectrum hematology (CBC), clinical biochemistry (LFT, RFT, Lipid, RBS), serology, and hormonal assays. Automated barcode specimen tracking eliminates human error with immediate digital delivery to your patient portal.
              </p>
            </div>
            <div className="pt-6 border-t border-slate-200/80 mt-6 grid grid-cols-3 gap-4 text-left">
              <div className="p-3.5 rounded-xl bg-[#FAFAFB] border border-slate-200/80">
                <span className="block text-2xl font-extrabold text-slate-950 tabular-nums">45 Min</span>
                <span className="text-[11px] text-slate-500 font-medium">Routine Test Results</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAFAFB] border border-slate-200/80">
                <span className="block text-2xl font-extrabold text-slate-950 tabular-nums">99.8%</span>
                <span className="text-[11px] text-slate-500 font-medium">Diagnostic Precision</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAFAFB] border border-slate-200/80">
                <span className="block text-2xl font-extrabold text-slate-950 tabular-nums">250+</span>
                <span className="text-[11px] text-slate-500 font-medium">Certified Lab Tests</span>
              </div>
            </div>
          </div>

          {/* Bento Card 2 (4 Cols): Digital Health Card */}
          <div className="md:col-span-4 rounded-2xl p-7 bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors flex flex-col justify-between">
            <div className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                Smart Digital Patient Card & QR System
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your encrypted medical passport. Store clinical history, scan for express check-in, and enjoy up to 25% direct treatment discounts on tests.
              </p>
            </div>
            <div className="pt-5 mt-5 border-t border-slate-200/70 flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-700">Instant Telegram & PDF ID</span>
              <button
                onClick={() => onNavigateTab('card')}
                className="h-8 px-3.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Claim Card
              </button>
            </div>
          </div>

          {/* Bento Card 3 (4 Cols): Zero-Wait Express Triage */}
          <div className="md:col-span-4 rounded-2xl p-7 bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors flex flex-col justify-between">
            <div className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                Zero-Wait Express Triage
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Digital kiosk check-in and synchronized patient assignment. Average queue wait times under 15 minutes with real-time nurse vitals check.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-200/70 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Average Wait: &lt; 15 Mins</span>
            </div>
          </div>

          {/* Bento Card 4 (4 Cols): 3D/4D Diagnostic Ultrasound */}
          <div className="md:col-span-4 rounded-2xl p-7 bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors flex flex-col justify-between">
            <div className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center">
                <Award className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                3D/4D High-Definition Ultrasound
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Precision fetal tracking, abdominal organs, and pelvic ultrasound imaging interpreted by dedicated sonography radiologists.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-200/70 flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-700">Same-Day Digital Scans</span>
              <button
                onClick={() => onNavigateTab('appointment')}
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
              >
                <span>Book Scan</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Bento Card 5 (4 Cols): 24/7 Multi-Disciplinary Emergency */}
          <div className="md:col-span-4 rounded-2xl p-7 bg-white border border-rose-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-rose-300 transition-colors flex flex-col justify-between">
            <div className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200/80 flex items-center justify-center">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-950">
                24/7 Dedicated Clinical Emergency
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Continuous on-site medical doctors, minor surgery theater, wound care, and trauma management on call around the clock.
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-rose-100 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-600 truncate tabular-nums">Hotline: {contactPhone}</span>
              <a
                href={`tel:${contactPhone.replace(/\s/g, '')}`}
                className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0"
              >
                <Phone className="h-3 w-3" />
                <span>Call</span>
              </a>
            </div>
          </div>

        </div>
      </section>

      {/* ─── 4. INTERACTIVE SERVICES & DIAGNOSTIC TESTS EXPLORER ─────────────── */}
      <section id="services-section" className="mt-24 py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-slate-100 text-slate-700 inline-block">
                Clinical Directory
              </span>
              <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950">
                Explore Our Medical Services & Diagnostic Tests
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Transparent pricing, clear preparation requirements, and instant online booking.
              </p>
            </div>

            {/* In-Section Live Search Input */}
            <div className="w-full md:w-72">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={servicesSearch}
                  onChange={(e) => setServicesSearch(e.target.value)}
                  placeholder="Filter services..."
                  className="w-full h-10 pl-10 pr-3 text-xs rounded-xl border border-slate-200/90 bg-[#FAFAFB] text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Category Tab Pills */}
          <div className="flex flex-wrap gap-2 pb-4 border-b border-slate-200/70">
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
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-slate-950 text-white'
                    : 'bg-[#FAFAFB] border border-slate-200/80 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Services Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredServices.slice(0, 9).map((service) => {
              const catBadge = CATEGORY_COLORS[service.category.toLowerCase()] || CATEGORY_COLORS.lab;
              return (
                <div
                  key={service._id}
                  className="p-6 rounded-2xl bg-[#FAFAFB] border border-slate-200/80 hover:bg-white hover:border-slate-300 hover:shadow-[0_12px_30px_-14px_rgba(15,23,42,0.12)] transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider ${catBadge.bg} ${catBadge.text} border ${catBadge.border}`}>
                        {service.category}
                      </span>
                      <span className="text-base font-extrabold text-slate-950 tabular-nums">
                        {service.price} <span className="text-xs font-medium text-slate-400">ETB</span>
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                      {service.name}
                    </h4>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {service.description || 'Standard high-precision diagnostic and clinical procedure performed by certified clinic specialists.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-5 border-t border-slate-200/70 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{service.duration || 'Same-day report'}</span>
                    </div>
                    <button
                      onClick={() => {
                        onNavigateTab('appointment', {
                          reason: `Book service: ${service.name}`,
                          department: service.category.toLowerCase().includes('lab') ? 'Laboratory' : service.category.toLowerCase().includes('imaging') ? 'Ultrasound' : 'General Medicine'
                        });
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-950 text-slate-900 hover:text-white border border-slate-200/90 hover:border-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Book Service
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* View All Services Footer */}
          <div className="text-center pt-4">
            <button
              onClick={() => onNavigateTab('services')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-900 border border-slate-200/90 hover:border-slate-300 transition-all shadow-sm cursor-pointer"
            >
              <span>View All 250+ Services & Clinical Tests</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── 5. FEATURED DOCTORS & SPECIALISTS SHOWCASE ──────────────────────── */}
      <section id="doctors-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-teal-700 border border-slate-200/90 inline-block">
              Clinical Team
            </span>
            <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950">
              Meet Our Board-Certified Medical Specialists
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Experienced, dedicated medical practitioners committed to delivering patient-first excellence.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('appointment')}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer"
          >
            <span>Schedule Specialist Consultation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayDoctors.slice(0, 4).map((doc, idx) => (
            <div
              key={doc.id || idx}
              className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-[0_14px_32px_-16px_rgba(15,23,42,0.12)] transition-all flex flex-col justify-between text-center group"
            >
              <div className="space-y-4">
                <div className="relative mx-auto w-20 h-20 rounded-2xl border border-slate-200/80 bg-slate-50 flex items-center justify-center">
                  <Stethoscope className="h-8 w-8 text-sky-600 group-hover:scale-105 transition-transform" />
                  <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white" title="Available Today" />
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-950">
                    {doc.firstName} {doc.lastName}
                  </h4>
                  <p className="text-xs font-medium text-sky-600 mt-0.5">
                    {doc.specialization}
                  </p>
                  <span className="inline-block mt-2 text-[10px] font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 uppercase tracking-wider">
                    {doc.role.toUpperCase()}
                  </span>
                </div>

                <div className="pt-1 flex items-center justify-center gap-1 text-xs font-semibold text-slate-900 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>4.9</span>
                  <span className="text-[11px] text-slate-400 font-normal">(120+ reviews)</span>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-200/70">
                <button
                  onClick={() => {
                    onNavigateTab('appointment', {
                      doctorId: doc.id,
                      reason: `Consultation with ${doc.firstName} ${doc.lastName} (${doc.specialization})`
                    });
                  }}
                  className="w-full h-10 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Book Consultation</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── 6. 24/7 EMERGENCY CALLOUT BANNER ─────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="p-8 md:p-10 rounded-3xl bg-slate-950 text-white border border-slate-800 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span>24/7 Immediate Emergency Dispatch</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] leading-tight text-white">
              Medical Emergency in Addis Ababa? We Are Open 24/7.
            </h3>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Immediate trauma care, acute cardiac & asthma stabilization, rapid fluid resuscitation, and ambulance transfer. Continuous clinical officers on duty in Bole Sub-City.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full md:w-auto">
            <a
              href={`tel:${contactPhone.replace(/\s/g, '')}`}
              className="w-full sm:w-auto px-6 h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 tabular-nums"
            >
              <Phone className="h-4 w-4" />
              <span>Call Emergency: {contactPhone}</span>
            </a>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(contactAddress)}`}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto px-5 h-11 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2"
            >
              <MapPin className="h-4 w-4" />
              <span>Get Directions</span>
            </a>
          </div>
        </div>
      </section>

      {/* ─── 7. 5-STEP PATIENT JOURNEY ──────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-sky-700 border border-slate-200/90 inline-block">
            Seamless Experience
          </span>
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950">
            Your Healthcare Journey in 5 Simple Steps
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            From booking your first consultation to accessing digital lab reports on your phone.
          </p>
        </div>

        <div className="relative">
          <div className="hidden lg:block absolute top-11 left-12 right-12 h-px bg-slate-200 pointer-events-none" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 relative z-10">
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
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] relative space-y-3 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200/80 text-sky-600 flex items-center justify-center">
                    <j.icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-slate-400">
                    {j.step}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-950">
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
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-emerald-700 border border-slate-200/90 inline-block">
                Comprehensive Plans
              </span>
              <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950">
                Health Packages & Checkup Plans
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Preventative health packages designed for long-term health tracking and savings.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('packages')}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View all packages</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {packages.slice(0, 3).map((pkg) => (
              <div
                key={pkg._id}
                className={`relative p-7 rounded-2xl border flex flex-col justify-between gap-6 transition-all bg-white ${
                  pkg.featured
                    ? 'border-slate-950 ring-1 ring-slate-950 shadow-[0_16px_38px_-18px_rgba(15,23,42,0.18)]'
                    : 'border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300'
                }`}
              >
                {pkg.featured && (
                  <span className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-950 text-white">
                    Most Popular
                  </span>
                )}

                <div className="space-y-3">
                  <h4 className="font-bold text-lg text-slate-950 pr-20">{pkg.name}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{pkg.description}</p>

                  <div className="py-3.5 border-y border-slate-200/70 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Validity Period</span>
                      <span className="font-semibold text-slate-900 tabular-nums">{pkg.validity_days} Days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Included Visits</span>
                      <span className="font-semibold text-slate-900 tabular-nums">{pkg.total_visits} Visits</span>
                    </div>
                  </div>

                  {pkg.services && pkg.services.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Included Tests</span>
                      {pkg.services.slice(0, 3).map((svc: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{typeof svc === 'string' ? svc : svc.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-200/70">
                  <div>
                    <span className="text-2xl font-extrabold text-slate-950 tabular-nums">{pkg.price}</span>
                    <span className="text-xs font-medium text-slate-400 ml-1">ETB</span>
                  </div>
                  <button
                    onClick={() => onNavigateTab('appointment', { reason: `Book Health Package: ${pkg.name}` })}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                      pkg.featured
                        ? 'bg-slate-950 hover:bg-slate-800 text-white'
                        : 'bg-slate-100 hover:bg-slate-950 text-slate-900 hover:text-white'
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

      {/* ─── 9. VERIFIED PATIENT TESTIMONIALS ────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-sky-700 border border-slate-200/90 inline-block">
            Verified Experiences
          </span>
          <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-950">
            What Our Patients Say
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Real feedback from patients who trust New Life Clinic for their family healthcare.
          </p>
        </div>

        <div className="max-w-4xl mx-auto relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={testimonialIndex}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.3 }}
              className="p-8 md:p-12 rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-center relative overflow-hidden"
            >
              <Quote className="h-9 w-9 text-slate-200 mx-auto mb-3" />
              <div className="flex justify-center gap-1 text-amber-400 mb-5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>

              <blockquote className="text-base md:text-xl font-medium text-slate-800 leading-relaxed max-w-2xl mx-auto">
                “{testimonialsList[testimonialIndex].quote}”
              </blockquote>

              <div className="mt-6 space-y-0.5">
                <h4 className="text-sm font-bold text-slate-950">
                  {testimonialsList[testimonialIndex].author}
                </h4>
                <p className="text-xs text-slate-500 font-medium">
                  {testimonialsList[testimonialIndex].role}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-center gap-3 pt-5">
            <button
              onClick={() => setTestimonialIndex((prev) => (prev - 1 + testimonialsList.length) % testimonialsList.length)}
              className="h-9 w-9 rounded-full bg-white border border-slate-200/90 flex items-center justify-center text-slate-600 hover:bg-slate-950 hover:text-white hover:border-slate-950 transition-colors cursor-pointer"
              aria-label="Previous Testimonial"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {testimonialsList.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setTestimonialIndex(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    testimonialIndex === i ? 'w-6 bg-slate-950' : 'w-1.5 bg-slate-300'
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => setTestimonialIndex((prev) => (prev + 1) % testimonialsList.length)}
              className="h-9 w-9 rounded-full bg-white border border-slate-200/90 flex items-center justify-center text-slate-600 hover:bg-slate-950 hover:text-white hover:border-slate-950 transition-colors cursor-pointer"
              aria-label="Next Testimonial"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── 10. FAQ ACCORDION & QUICK CONTACT INQUIRY ───────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

          {showFaq && (
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-white text-sky-700 border border-slate-200/90 inline-block">
                  Help & Answers
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-slate-950 mt-2.5">
                  Frequently Asked Questions
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Everything you need to know about registering, appointments, and diagnostic results.
                </p>
              </div>

              <div className="space-y-2.5">
                {faqs.map((faq, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border overflow-hidden transition-colors bg-white ${
                        isOpen ? 'border-slate-300' : 'border-slate-200/90'
                      }`}
                    >
                      <button
                        onClick={() => setActiveFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between px-5 py-4 text-xs sm:text-sm font-semibold text-left cursor-pointer hover:bg-slate-50/60 transition-colors gap-4"
                      >
                        <span className="text-slate-900">{faq.question}</span>
                        <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-slate-900' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <p className="px-5 pb-4 pt-2.5 text-xs text-slate-600 leading-relaxed border-t border-slate-100">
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

          {/* Quick Inquiry & Contact Card */}
          <div className={`${showFaq ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-5`}>
            {showContactForm && (
              <form
                onSubmit={handleContact}
                className="p-7 rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4"
              >
                <div>
                  <h4 className="text-base font-bold text-slate-950">Quick Clinical Inquiry</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Send a message to our reception desk.</p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">Full Name</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Abebe Bekele"
                      className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200/90 bg-[#FAFAFB] text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">Email or Phone</label>
                    <input
                      type="text"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="e.g. abebe@email.com or +251..."
                      className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200/90 bg-[#FAFAFB] text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] block">Your Inquiry</label>
                    <textarea
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Ask about tests, doctors, appointments, or packages..."
                      className="w-full p-3 text-xs rounded-xl border border-slate-200/90 bg-[#FAFAFB] text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-xl text-xs font-semibold bg-slate-950 hover:bg-slate-800 text-white transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>{submitting ? 'Submitting...' : 'Send Inquiry Message'}</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* Clinic Info Card */}
            <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-50 text-sky-600 border border-slate-200/80 flex items-center justify-center shrink-0">
                  <MapPin className="h-4.5 w-4.5" />
                </div>
                <div className="text-xs">
                  <span className="font-semibold text-slate-400 uppercase tracking-[0.06em] text-[10px] block">Location</span>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(contactAddress)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-slate-900 hover:text-sky-600 transition-colors"
                  >
                    {contactAddress}
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200/70 text-xs">
                <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-slate-700 hover:text-sky-600">
                  <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="font-semibold truncate tabular-nums">{contactPhone}</span>
                </a>
                <a href={`mailto:${contactEmailAddr}`} className="flex items-center gap-2 text-slate-700 hover:text-sky-600">
                  <Mail className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                  <span className="font-semibold truncate">Email Us</span>
                </a>
              </div>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
};
