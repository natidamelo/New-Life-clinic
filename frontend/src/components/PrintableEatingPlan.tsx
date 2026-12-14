import React, { useState, useRef } from 'react';
import { 
  Heart,
  Activity,
  Flame,
  Leaf,
  Target,
  Scale,
  Droplet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Apple,
  Sunrise,
  Sun,
  Moon,
  Beef,
  Wheat,
  X,
  FileText,
  Printer,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Info,
  RefreshCw,
  Sparkles,
  Languages
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import eatingPlanService, { EatingPlanResponse } from '../services/eatingPlanService';
import { generatePDF, downloadPDF } from '../utils/pdfGenerator';

export type PrintLang = 'en' | 'am';

// Bilingual labels for the printed plan. Static headings/labels are translated;
// food names & meal descriptions come from the generated plan as-is.
const EN_LABELS = {
  heroTitle: 'Your Personalized Eating Plan',
  heroSub: 'Simple, everyday food choices made just for you',
  name: 'Name', mrn: 'MRN', age: 'Age', carePlan: 'Care Plan', generated: 'Generated',
  yrs: 'yrs',
  careGeriatric: 'Geriatric (60+)', carePediatric: 'Pediatric (<18)', careAdult: 'Adult',
  healthGlance: 'Your Health at a Glance',
  keepInMind: 'Health Points to Keep in Mind',
  dailyTargets: 'Your Daily Targets',
  foodsEnjoy: 'Foods to Enjoy More',
  foodsLess: 'Foods to Have Less',
  mealPlan7: 'Your 7-Day Meal Plan',
  goalsTitle: 'Goals of This Plan',
  limitAvoid: 'Things to Limit or Avoid',
  guidelinesTitle: 'Simple Guidelines',
  tipsTitle: 'Everyday Tips',
  safetyTitle: 'Please Read — Safety Notes',
  allergyFoods: 'Foods you are allergic to',
  medsCareful: 'Medicines to be careful with',
  bloodPressure: 'Blood Pressure', bloodSugar: 'Blood Sugar', weight: 'Weight', bmi: 'Body Mass Index',
  needsCare: 'Needs care', looksGood: 'Looks good',
  noteKeepSaltLow: 'Keep salt low',
  noteHealthyRange: 'In a healthy range',
  noteWatchSweet: 'Watch sweet foods',
  noteTrackWeekly: 'Track it weekly',
  noteSteadyWeight: 'Aim for steady weight',
  lastMeasured: 'Last measured',
  legendGood: 'Good', legendCare: 'Needs care',
  cHighBP: 'High Blood Pressure', cDiabetes: 'Diabetes', cHighChol: 'High Cholesterol', cObesity: 'Obesity',
  overallRisk: 'Overall risk level',
  riskLow: 'LOW', riskModerate: 'MODERATE', riskHigh: 'HIGH',
  caloriesPerDay: 'calories per day',
  energyRest: 'Energy your body needs at rest',
  energyNormal: 'Energy for a normal day',
  weightGoal: 'Your weight goal',
  goalLose: 'LOSE', goalMaintain: 'MAINTAIN', goalGain: 'GAIN',
  balancedFood: 'How your food is balanced',
  protein: 'Protein', carbs: 'Carbohydrates', fats: 'Healthy Fats',
  fillPlate: 'Fill Your Plate',
  plateVeg: '½ Plate — Vegetables & Fruits',
  plateGrain: '¼ Plate — Whole Grains',
  plateProt: '¼ Plate — Protein',
  waterTitle: 'Water to drink each day',
  cups: 'cups',
  breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack',
  days: { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' } as Record<string, string>,
  guidelineKeys: {
    calories: 'Calories', protein: 'Protein', carbohydrates: 'Carbohydrates', fats: 'Fats',
    fiber: 'Fiber', sodium: 'Sodium (Salt)', potassium: 'Potassium', calcium: 'Calcium',
  } as Record<string, string>,
};

const AM_LABELS: typeof EN_LABELS = {
  heroTitle: 'የእርስዎ የግል የአመጋገብ እቅድ',
  heroSub: 'ለእርስዎ ብቻ የተዘጋጁ ቀላል የዕለት ተዕለት የምግብ ምርጫዎች',
  name: 'ስም', mrn: 'የሕክምና መዝገብ ቁጥር', age: 'ዕድሜ', carePlan: 'የእንክብካቤ እቅድ', generated: 'የተዘጋጀበት',
  yrs: 'ዓመት',
  careGeriatric: 'የአረጋውያን (60+)', carePediatric: 'የሕፃናት (<18)', careAdult: 'የአዋቂዎች',
  healthGlance: 'የጤናዎ ሁኔታ በአጭሩ',
  keepInMind: 'ሊከታተሏቸው የሚገቡ የጤና ጉዳዮች',
  dailyTargets: 'የዕለት ዒላማዎችዎ',
  foodsEnjoy: 'ብዙ መመገብ ያለብዎት ምግቦች',
  foodsLess: 'ትንሽ መመገብ ያለብዎት ምግቦች',
  mealPlan7: 'የ7 ቀን የምግብ እቅድዎ',
  goalsTitle: 'የዚህ እቅድ ግቦች',
  limitAvoid: 'መገደብ ወይም መራቅ ያለብዎት',
  guidelinesTitle: 'ቀላል መመሪያዎች',
  tipsTitle: 'የዕለት ተዕለት ምክሮች',
  safetyTitle: 'እባክዎ ያንብቡ — የደኅንነት ማስታወሻዎች',
  allergyFoods: 'አለርጂ የሚያደርጉብዎት ምግቦች',
  medsCareful: 'ጥንቃቄ የሚያስፈልጋቸው መድኃኒቶች',
  bloodPressure: 'የደም ግፊት', bloodSugar: 'የደም ስኳር', weight: 'ክብደት', bmi: 'የሰውነት ክብደት መለኪያ',
  needsCare: 'ትኩረት ይፈልጋል', looksGood: 'ጥሩ ነው',
  noteKeepSaltLow: 'ጨው ይቀንሱ',
  noteHealthyRange: 'በጤናማ መጠን ነው',
  noteWatchSweet: 'ጣፋጭ ምግቦችን ይጠንቀቁ',
  noteTrackWeekly: 'በሳምንት ይመዝግቡ',
  noteSteadyWeight: 'የተረጋጋ ክብደት ይጠብቁ',
  lastMeasured: 'መጨረሻ የተለካው',
  legendGood: 'ጥሩ', legendCare: 'ትኩረት ይፈልጋል',
  cHighBP: 'ከፍተኛ የደም ግፊት', cDiabetes: 'የስኳር በሽታ', cHighChol: 'ከፍተኛ ኮሌስትሮል', cObesity: 'ውፍረት',
  overallRisk: 'አጠቃላይ የአደጋ ደረጃ',
  riskLow: 'ዝቅተኛ', riskModerate: 'መካከለኛ', riskHigh: 'ከፍተኛ',
  caloriesPerDay: 'ካሎሪ በቀን',
  energyRest: 'ሰውነትዎ በእረፍት ጊዜ የሚፈልገው ጉልበት',
  energyNormal: 'ለመደበኛ ቀን የሚያስፈልግ ጉልበት',
  weightGoal: 'የክብደት ግብዎ',
  goalLose: 'መቀነስ', goalMaintain: 'መጠበቅ', goalGain: 'መጨመር',
  balancedFood: 'ምግብዎ እንዴት ይመጣጠናል',
  protein: 'ፕሮቲን', carbs: 'ካርቦሃይድሬት', fats: 'ጤናማ ስብ',
  fillPlate: 'የምግብ ሳህንዎን ይሙሉ',
  plateVeg: 'ግማሽ — አትክልትና ፍራፍሬ',
  plateGrain: 'አንድ አራተኛ — ሙሉ እህል',
  plateProt: 'አንድ አራተኛ — ፕሮቲን',
  waterTitle: 'በቀን መጠጣት ያለብዎት ውሃ',
  cups: 'ብርጭቆ',
  breakfast: 'ቁርስ', lunch: 'ምሳ', dinner: 'እራት', snack: 'መክሰስ',
  days: { monday: 'ሰኞ', tuesday: 'ማክሰኞ', wednesday: 'ረቡዕ', thursday: 'ሐሙስ', friday: 'ዓርብ', saturday: 'ቅዳሜ', sunday: 'እሁድ' },
  guidelineKeys: {
    calories: 'ካሎሪ', protein: 'ፕሮቲን', carbohydrates: 'ካርቦሃይድሬት', fats: 'ስብ',
    fiber: 'ፋይበር', sodium: 'ሶዲየም (ጨው)', potassium: 'ፖታሲየም', calcium: 'ካልሲየም',
  },
};

const PRINT_I18N: Record<PrintLang, typeof EN_LABELS> = { en: EN_LABELS, am: AM_LABELS };

// Self-contained SVG illustrations (no network) so images ALWAYS show on the printout.
// Simple, high-contrast shapes that are easy to read for elderly patients.
const ILLUSTRATIONS = {
  hero: `
    <svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <rect width="360" height="200" rx="18" fill="#FFFFFF"/>
      <circle cx="150" cy="100" r="72" fill="#FFFFFF" stroke="#B9CDB6" stroke-width="5"/>
      <circle cx="150" cy="100" r="58" fill="#F7FAF3"/>
      <circle cx="120" cy="80" r="13" fill="#6FAE5E"/>
      <circle cx="140" cy="70" r="11" fill="#7FB069"/>
      <circle cx="116" cy="102" r="11" fill="#5C9E4E"/>
      <ellipse cx="172" cy="78" rx="15" ry="10" fill="#E8B84A"/>
      <ellipse cx="181" cy="97" rx="13" ry="9" fill="#D9A73B"/>
      <path d="M150 122 q24 -15 42 0 q-7 18 -21 20 q-17 0 -21 -20z" fill="#C1543F"/>
      <circle cx="112" cy="124" r="12" fill="#E4572E"/>
      <rect x="262" y="66" width="48" height="80" rx="9" fill="#EAF5FC" stroke="#9ECBE8" stroke-width="5"/>
      <rect x="269" y="96" width="34" height="44" rx="6" fill="#8EC9EC"/>
      <rect x="34" y="70" width="8" height="82" rx="4" fill="#A9B7A6"/>
      <rect x="25" y="58" width="6" height="20" rx="3" fill="#A9B7A6"/>
      <rect x="36" y="58" width="6" height="20" rx="3" fill="#A9B7A6"/>
      <rect x="47" y="58" width="6" height="20" rx="3" fill="#A9B7A6"/>
      <rect x="320" y="70" width="8" height="82" rx="4" fill="#A9B7A6"/>
      <path d="M320 66 q16 5 16 22 q0 11 -16 13z" fill="#C7D2C4"/>
    </svg>`,
  eat: `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <rect width="300" height="200" rx="16" fill="#FFFFFF"/>
      <circle cx="86" cy="120" r="30" fill="#6FAE5E"/>
      <circle cx="66" cy="104" r="16" fill="#7FB069"/>
      <circle cx="104" cy="102" r="15" fill="#5C9E4E"/>
      <path d="M150 132 q-42 -6 -42 -30 q0 -26 42 -22 q42 -4 42 22 q0 24 -42 30z" fill="#E4572E"/>
      <rect x="147" y="70" width="6" height="12" rx="3" fill="#7A5230"/>
      <path d="M150 74 q16 -14 30 -2 q-16 6 -30 2z" fill="#6FAE5E"/>
      <path d="M206 96 q40 6 46 40 q4 22 -12 22 q-16 0 -22 -22 q-6 -22 -12 -40z" fill="#F0A93B"/>
      <path d="M206 96 q40 8 44 34" fill="none" stroke="#D98C22" stroke-width="4"/>
      <rect x="150" y="150" width="52" height="16" rx="8" fill="#8EC9EC"/>
    </svg>`,
  avoid: `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <rect width="300" height="200" rx="16" fill="#FFFFFF"/>
      <path d="M150 34 L238 172 L62 172 Z" fill="#F6D64A" stroke="#C1543F" stroke-width="7" stroke-linejoin="round"/>
      <rect x="142" y="84" width="16" height="50" rx="8" fill="#8A3B2E"/>
      <circle cx="150" cy="150" r="10" fill="#8A3B2E"/>
    </svg>`,
};

interface PrintableEatingPlanProps {
  patientId: string;
  patientName: string;
  onClose: () => void;
}

const PrintableEatingPlan: React.FC<PrintableEatingPlanProps> = ({
  patientId,
  patientName,
  onClose
}) => {
  const [loading, setLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [eatingPlanData, setEatingPlanData] = useState<EatingPlanResponse | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [planType, setPlanType] = useState<'dash' | 'mediterranean' | 'diabetic' | 'heart' | 'balanced'>('dash');
  const [printLanguage, setPrintLanguage] = useState<PrintLang>('en');
  // Printed plans are cached per language. Amharic content (incl. all foods) is generated by the AI on demand.
  const planCacheRef = useRef<Partial<Record<PrintLang, EatingPlanResponse>>>({});

  // Selectable plan types (planType is forwarded to the generation API)
  const PLAN_TYPES: { key: typeof planType; label: string; tagline: string; icon: React.ReactNode }[] = [
    { key: 'dash', label: 'DASH Diet', tagline: 'Lowers blood pressure', icon: <Heart className="w-5 h-5" /> },
    { key: 'mediterranean', label: 'Mediterranean', tagline: 'Heart & brain health', icon: <Leaf className="w-5 h-5" /> },
    { key: 'diabetic', label: 'Diabetic-Friendly', tagline: 'Blood sugar control', icon: <Activity className="w-5 h-5" /> },
    { key: 'heart', label: 'Heart-Healthy', tagline: 'Cholesterol & lipids', icon: <Droplet className="w-5 h-5" /> },
    { key: 'balanced', label: 'Balanced', tagline: 'Everyday wellness', icon: <Apple className="w-5 h-5" /> },
  ];

  // Tab State for Weekly Meal Plan
  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const currentDayIndex = new Date().getDay(); // 0 is Sunday, 1 is Monday...
  const initialTab = daysOfWeek[currentDayIndex === 0 ? 6 : currentDayIndex - 1];
  const [activeTab, setActiveTab] = useState<string>(initialTab);

  // Generate (and cache) a plan in a given language. Used to stand up the Amharic printout.
  const fetchPlanInLanguage = async (lang: PrintLang): Promise<EatingPlanResponse | null> => {
    const cached = planCacheRef.current[lang];
    if (cached) return cached;
    try {
      setTranslating(true);
      const data = await eatingPlanService.generateEatingPlan(patientId, planType, lang);
      planCacheRef.current[lang] = data;
      if (lang === 'am' && data.isAIAvailable === false) {
        toast.error('Amharic content requires the AI service, which is currently unavailable.');
      }
      return data;
    } catch (error) {
      console.error('Error generating plan in language:', lang, error);
      toast.error(lang === 'am' ? 'Failed to prepare the Amharic plan' : 'Failed to generate eating plan');
      return null;
    } finally {
      setTranslating(false);
    }
  };

  const generateEatingPlan = async () => {
    try {
      setLoading(true);
      planCacheRef.current = {};
      const data = await eatingPlanService.generateEatingPlan(patientId, planType, printLanguage);
      planCacheRef.current[printLanguage] = data;
      setEatingPlanData(data);
      setShowPreview(true);
      toast.success('Eating plan generated successfully!');
    } catch (error) {
      console.error('Error generating eating plan:', error);
      toast.error('Failed to generate eating plan');
    } finally {
      setLoading(false);
    }
  };

  // Choose the print language. Amharic is prepared (fetched) in the background so it prints fully in Amharic.
  const handleLanguageChange = async (lang: PrintLang) => {
    setPrintLanguage(lang);
    if (!planCacheRef.current[lang]) {
      await fetchPlanInLanguage(lang);
    }
  };

  const handlePrint = async () => {
    if (!eatingPlanData) return;
    const data = planCacheRef.current[printLanguage] || (await fetchPlanInLanguage(printLanguage));
    if (!data) return;
    const content = generateHTMLContent(data, printLanguage);
    generatePDF({
      title: printLanguage === 'am' ? 'የግል የአመጋገብ እቅድ' : 'Personalized Eating Plan',
      patientName: data.patient?.name || 'Unknown Patient',
      patientId: data.patient?.patientId || 'Unknown ID',
      generatedDate: new Date(data.generatedAt || new Date()).toLocaleDateString(),
      content: content,
      lang: printLanguage
    });
  };

  const handleDownloadPDF = async () => {
    if (!eatingPlanData) return;
    const data = planCacheRef.current[printLanguage] || (await fetchPlanInLanguage(printLanguage));
    if (!data) return;
    const content = generateHTMLContent(data, printLanguage);
    downloadPDF({
      title: printLanguage === 'am' ? 'የግል የአመጋገብ እቅድ' : 'Personalized Eating Plan',
      patientName: data.patient?.name || 'Unknown Patient',
      patientId: data.patient?.patientId || 'Unknown ID',
      generatedDate: new Date(data.generatedAt || new Date()).toLocaleDateString(),
      content: content,
      lang: printLanguage
    }, `eating-plan-${data.patient?.patientId || 'unknown'}.pdf`);
  };

  // Helper to parse individual meal strings
  const parseMealString = (mealStr: string) => {
    let name = 'Meal';
    let calories = '';
    let description = mealStr || '';
    let note = '';

    if (!description) return { name, calories, description, note };

    // Extract bracketed note (e.g. "[No added salt]")
    const bracketMatch = description.match(/\[([^\]]+)\]/);
    if (bracketMatch) {
      note = bracketMatch[1];
      description = description.replace(/\[([^\]]+)\]/g, '').trim();
    }

    // Extract calorie badge e.g. "(320 cal)" or "(320 kcal)"
    const calMatch = description.match(/\((\d+)\s*(cal|kcal|calories)\)/i);
    if (calMatch) {
      calories = `${calMatch[1]} cal`;
      const index = calMatch.index || 0;
      name = description.substring(0, index).trim();
      description = description.substring(index + calMatch[0].length).trim();
      description = description.replace(/^[\s-:]+/, '');
    } else {
      const parts = description.split('-');
      if (parts.length > 1) {
        name = parts[0].trim();
        description = parts.slice(1).join('-').trim();
      }
    }

    return { name, calories, description, note };
  };

  // Health ranges checkers
  const getBPStatus = (bp: string) => {
    if (!bp || bp === 'Not measured') return { color: 'bg-sage', label: 'Normal', isFlagged: false };
    const parts = bp.split('/');
    const systolic = parseInt(parts[0]);
    const diastolic = parseInt(parts[1]);
    if (systolic >= 130 || diastolic >= 80) {
      return { color: 'bg-clay', label: 'Elevated', isFlagged: true };
    }
    return { color: 'bg-sage', label: 'Normal', isFlagged: false };
  };

  const getBSStatus = (bs: string) => {
    if (!bs || bs === 'Not measured') return { color: 'bg-sage', label: 'Normal', isFlagged: false };
    const val = parseInt(bs);
    if (val >= 100) {
      return { color: 'bg-clay', label: 'Elevated', isFlagged: true };
    }
    return { color: 'bg-sage', label: 'Normal', isFlagged: false };
  };

  const getBMIStatus = (bmi: string) => {
    if (!bmi || bmi === 'Not calculated') return { color: 'bg-sage', label: 'Normal', isFlagged: false };
    const val = parseFloat(bmi);
    if (val >= 25 || val < 18.5) {
      return { color: 'bg-clay', label: 'Flagged', isFlagged: true };
    }
    return { color: 'bg-sage', label: 'Normal', isFlagged: false };
  };

  const generateHTMLContent = (data: EatingPlanResponse, lang: PrintLang = 'en') => {
    const t = PRINT_I18N[lang];
    const { vitalSigns, conditions, eatingPlan, nutritionCalculations, allergyInfo, medicationInfo } = data;

    const statusText = (flagged: boolean) => (flagged ? t.needsCare : t.looksGood);

    const mealSlots: { key: 'breakfast' | 'lunch' | 'dinner' | 'snack'; label: string; icon: string }[] = [
      { key: 'breakfast', label: t.breakfast, icon: '🌅' },
      { key: 'lunch', label: t.lunch, icon: '☀️' },
      { key: 'dinner', label: t.dinner, icon: '🌙' },
      { key: 'snack', label: t.snack, icon: '🍎' },
    ];

    const weeklyMeals = Object.entries(eatingPlan.weeklyMealPlan || {}).map(([day, meals]) => {
      const rows = mealSlots.map(slot => `
        <div class="meal-line">
          <div class="meal-ico">${slot.icon}</div>
          <div class="meal-body">
            <div class="meal-label">${slot.label}</div>
            <div class="meal-text">${(meals as any)[slot.key] || '—'}</div>
          </div>
        </div>`).join('');
      const dayLabel = t.days[day.toLowerCase()] || day.charAt(0).toUpperCase() + day.slice(1);
      return `
        <div class="day-card">
          <div class="day-head">${dayLabel}</div>
          ${rows}
        </div>`;
    }).join('');

    const bpFlag = getBPStatus(vitalSigns.bloodPressure).isFlagged;
    const bsFlag = getBSStatus(vitalSigns.bloodSugar).isFlagged;
    const bmiFlag = getBMIStatus(vitalSigns.bmi).isFlagged;

    // Big, easy-to-read cards with a red/green "traffic light" status
    const statCard = (icon: string, value: string, unit: string, label: string, flagged: boolean, note: string) => `
      <div class="stat-card ${flagged ? 'warn' : 'good'}">
        <div class="stat-top">
          <span class="stat-ico">${icon}</span>
          <span class="stat-light ${flagged ? 'warn' : 'good'}"></span>
        </div>
        <div class="stat-value">${value}${unit ? `<span class="stat-unit">${unit}</span>` : ''}</div>
        <div class="stat-label">${label}</div>
        <div class="stat-pill ${flagged ? 'warn' : 'good'}">${statusText(flagged)}</div>
        ${note ? `<div class="stat-note">${note}</div>` : ''}
      </div>`;

    const macroBars = nutritionCalculations ? [
      { name: t.protein, icon: '🥩', grams: nutritionCalculations.macronutrients.protein.grams, pct: nutritionCalculations.macronutrients.protein.percentage, color: '#C1543F' },
      { name: t.carbs, icon: '🌾', grams: nutritionCalculations.macronutrients.carbohydrates.grams, pct: nutritionCalculations.macronutrients.carbohydrates.percentage, color: '#E8954A' },
      { name: t.fats, icon: '🥑', grams: nutritionCalculations.macronutrients.fats.grams, pct: nutritionCalculations.macronutrients.fats.percentage, color: '#2F5233' },
    ].map(m => `
      <div class="macro-row">
        <div class="macro-head">
          <span class="macro-name">${m.icon} ${m.name}</span>
          <span class="macro-val"><strong>${m.grams}g</strong> · ${m.pct}</span>
        </div>
        <div class="macro-track"><div class="macro-fill" style="width:${parseInt(m.pct) || 0}%;background:${m.color};"></div></div>
      </div>`).join('') : '';

    const riskKey = String(conditions.riskLevel || 'low').toLowerCase();
    const riskLabel = riskKey === 'high' ? t.riskHigh : riskKey === 'moderate' ? t.riskModerate : t.riskLow;

    const goalLabels: Record<string, string> = { lose: t.goalLose, maintain: t.goalMaintain, gain: t.goalGain };
    const weightGoalLabel = goalLabels[String(nutritionCalculations?.caloricNeeds?.weightGoal || '').toLowerCase()] || '';

    // Water cups visualization (one cup per recommended glass)
    const cupsNumbers = (String(nutritionCalculations?.hydrationNeeds?.cups || '').match(/\d+/g) || []).map(Number);
    const waterCups = cupsNumbers.length ? Math.min(Math.max(...cupsNumbers), 16) : 8;
    const cupsHtml = Array.from({ length: waterCups }).map(() => '<span class="cup">💧</span>').join('');

    // "Fill your plate" diagram (half vegetables, quarter grains, quarter protein)
    const plateHtml = `
      <div class="plate-wrap">
        <div class="plate">
          <span class="plate-tag veg">🥦</span>
          <span class="plate-tag grain">🌾</span>
          <span class="plate-tag prot">🐟</span>
        </div>
        <div class="plate-legend">
          <div class="pl-item"><span class="pl-dot veg"></span>${t.plateVeg}</div>
          <div class="pl-item"><span class="pl-dot grain"></span>${t.plateGrain}</div>
          <div class="pl-item"><span class="pl-dot prot"></span>${t.plateProt}</div>
        </div>
      </div>`;

    return `
      <div class="hero">
        <div class="hero-art">${ILLUSTRATIONS.hero}</div>
        <div class="hero-text">
          <div class="hero-title">${t.heroTitle}</div>
          <div class="hero-sub">${t.heroSub}</div>
        </div>
      </div>

      <div class="patient-bar">
        <div class="patient-item"><span class="patient-k">${t.name}</span><span class="patient-v">${data.patient.name || 'N/A'}</span></div>
        <div class="patient-item"><span class="patient-k">${t.mrn}</span><span class="patient-v">${data.patient.patientId || 'N/A'}</span></div>
        <div class="patient-item"><span class="patient-k">${t.age}</span><span class="patient-v">${data.patient.age || 'N/A'} ${t.yrs}</span></div>
        <div class="patient-item"><span class="patient-k">${t.carePlan}</span><span class="patient-v">${data.patient.age >= 60 ? t.careGeriatric : data.patient.age < 18 ? t.carePediatric : t.careAdult}</span></div>
        <div class="patient-item"><span class="patient-k">${t.generated}</span><span class="patient-v">${new Date(data.generatedAt || new Date()).toLocaleDateString()}</span></div>
      </div>

      <div class="sec-title"><span>🩺</span> ${t.healthGlance}</div>
      <div class="light-legend">
        <span><span class="dot green"></span> ${t.legendGood}</span>
        <span><span class="dot red"></span> ${t.legendCare}</span>
      </div>
      <div class="stat-grid">
        ${statCard('❤️', vitalSigns.bloodPressure, '', t.bloodPressure, bpFlag, bpFlag ? t.noteKeepSaltLow : t.noteHealthyRange)}
        ${statCard('🩸', vitalSigns.bloodSugar, vitalSigns.bloodSugar !== 'Not measured' ? 'mg/dL' : '', t.bloodSugar, bsFlag, bsFlag ? t.noteWatchSweet : t.noteHealthyRange)}
        ${statCard('⚖️', vitalSigns.weight, vitalSigns.weight !== 'Not measured' ? 'kg' : '', t.weight, false, t.noteTrackWeekly)}
        ${statCard('📏', vitalSigns.bmi, '', t.bmi, bmiFlag, bmiFlag ? t.noteSteadyWeight : t.noteHealthyRange)}
      </div>
      <div class="measure-note">${t.lastMeasured}: ${vitalSigns.measurementDate ? new Date(vitalSigns.measurementDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</div>

      <div class="sec-title"><span>⚠️</span> ${t.keepInMind}</div>
      <div class="cond-grid">
        <div class="cond-chip ${conditions.hypertension ? 'on' : 'off'}">${conditions.hypertension ? '⚠️' : '✅'} ${t.cHighBP}</div>
        <div class="cond-chip ${conditions.diabetes ? 'on' : 'off'}">${conditions.diabetes ? '⚠️' : '✅'} ${t.cDiabetes}</div>
        <div class="cond-chip ${conditions.highCholesterol ? 'on' : 'off'}">${conditions.highCholesterol ? '⚠️' : '✅'} ${t.cHighChol}</div>
        <div class="cond-chip ${conditions.obesity ? 'on' : 'off'}">${conditions.obesity ? '⚠️' : '✅'} ${t.cObesity}</div>
      </div>
      <div class="risk-banner ${riskKey === 'high' ? 'high' : 'ok'}">
        ${t.overallRisk}: <strong>${riskLabel}</strong>
      </div>

      ${nutritionCalculations ? `
      <div class="sec-title"><span>🔥</span> ${t.dailyTargets}</div>
      <div class="calorie-banner">
        <div class="calorie-main">
          <div class="calorie-num">${nutritionCalculations.caloricNeeds.targetCalories}</div>
          <div class="calorie-cap">${t.caloriesPerDay}</div>
        </div>
        <div class="calorie-side">
          <div class="calorie-row"><span>${t.energyRest}</span><strong>${nutritionCalculations.caloricNeeds.bmr} cal</strong></div>
          <div class="calorie-row"><span>${t.energyNormal}</span><strong>${nutritionCalculations.caloricNeeds.tdee} cal</strong></div>
          <div class="calorie-row"><span>${t.weightGoal}</span><strong>${weightGoalLabel}</strong></div>
        </div>
      </div>
      <div class="macro-box">
        <div class="macro-title">${t.balancedFood}</div>
        ${macroBars}
      </div>

      <div class="plate-callout">
        <div class="sec-title"><span>🍽️</span> ${t.fillPlate}</div>
        ${plateHtml}
      </div>

      <div class="water-band">
        <div class="water-head">💧 <strong>${t.waterTitle}</strong> — ${nutritionCalculations.hydrationNeeds.liters} (${nutritionCalculations.hydrationNeeds.cups})</div>
        <div class="water-cups">${cupsHtml}</div>
      </div>
      ` : ''}

      <div class="sec-title"><span>🥗</span> ${t.foodsEnjoy}</div>
      <div class="food-row eat">
        <div class="food-img">${ILLUSTRATIONS.eat}</div>
        <ul class="food-list eat">${(eatingPlan.foodsToEat || []).map(food => `<li>${food}</li>`).join('')}</ul>
      </div>

      <div class="sec-title"><span>🚫</span> ${t.foodsLess}</div>
      <div class="food-row avoid">
        <div class="food-img">${ILLUSTRATIONS.avoid}</div>
        <ul class="food-list avoid">${(eatingPlan.foodsToAvoid || []).map(food => `<li>${food}</li>`).join('')}</ul>
      </div>

      <div class="sec-title"><span>📅</span> ${t.mealPlan7}</div>
      <div class="week-grid">${weeklyMeals}</div>

      ${eatingPlan.goals?.length ? `
      <div class="sec-title"><span>🎯</span> ${t.goalsTitle}</div>
      <ul class="goal-list">${eatingPlan.goals.map(goal => `<li>${goal}</li>`).join('')}</ul>` : ''}

      ${eatingPlan.restrictions?.length ? `
      <div class="sec-title"><span>📌</span> ${t.limitAvoid}</div>
      <ul class="food-list avoid">${eatingPlan.restrictions.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}

      ${(allergyInfo?.hasAllergies || medicationInfo?.hasMedications) ? `
      <div class="safety-box">
        <div class="safety-title">⚠️ ${t.safetyTitle}</div>
        ${allergyInfo?.hasAllergies ? `
          <div class="safety-sub">${t.allergyFoods}</div>
          <div class="safety-text">${(allergyInfo.allergyList || []).join(', ')}</div>
          ${allergyInfo.restrictions?.length ? `<ul class="food-list avoid">${allergyInfo.restrictions.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}` : ''}
        ${medicationInfo?.hasMedications && medicationInfo.warnings?.length ? `
          <div class="safety-sub">${t.medsCareful}</div>
          <ul class="food-list avoid">${medicationInfo.warnings.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}
      </div>` : ''}

      ${Object.keys(eatingPlan.nutritionalGuidelines || {}).length ? `
      <div class="sec-title"><span>📋</span> ${t.guidelinesTitle}</div>
      <div class="guide-grid">
        ${Object.entries(eatingPlan.nutritionalGuidelines).map(([key, value]) => `
          <div class="guide-item">
            <div class="guide-k">${t.guidelineKeys[key.toLowerCase()] || key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).trim()}</div>
            <div class="guide-v">${value}</div>
          </div>`).join('')}
      </div>` : ''}

      ${eatingPlan.lifestyleRecommendations?.length ? `
      <div class="sec-title"><span>🌞</span> ${t.tipsTitle}</div>
      <ul class="goal-list">${eatingPlan.lifestyleRecommendations.map(rec => `<li>${rec}</li>`).join('')}</ul>` : ''}
    `;
  };

  const renderMealCard = (mealType: string, mealStr: string, icon: React.ReactNode) => {
    if (!mealStr) return null;
    const { name, calories, description, note } = parseMealString(mealStr);

    return (
      <div className="bg-white border border-sage/20 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 relative flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                {icon}
              </div>
              <span className="text-xs uppercase font-bold tracking-wider text-sage font-worksans">
                {mealType}
              </span>
            </div>
            {calories && (
              <span className="bg-sun text-linen font-bold font-worksans text-xs px-2.5 py-1 rounded-full shadow-sm tabular-nums">
                {calories}
              </span>
            )}
          </div>

          <h4 className="font-fraunces text-base font-bold text-ink mb-1.5 leading-snug">
            {name}
          </h4>

          <p className="text-sm text-ink/80 leading-relaxed font-worksans">
            {description}
          </p>
        </div>

        {note && (
          <div className="mt-3 inline-flex items-center gap-1 bg-sage/10 text-forest border border-sage/20 px-2.5 py-1 rounded-lg text-xs font-semibold w-fit font-worksans">
            <Info className="w-3.5 h-3.5" />
            <span>{note}</span>
          </div>
        )}
      </div>
    );
  };

  if (!showPreview || !eatingPlanData) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in">
        <div className="bg-linen rounded-2xl w-full max-w-lg shadow-2xl border border-sage/20 font-worksans text-ink overflow-hidden">
          {/* Header */}
          <div className="relative overflow-hidden bg-gradient-to-r from-forest to-sage p-6">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10" />
            <div className="absolute right-16 -bottom-8 h-20 w-20 rounded-full bg-white/10" />
            <div className="relative flex items-start gap-3">
              <div className="flex items-center justify-center h-11 w-11 rounded-xl bg-white/15 ring-1 ring-white/25 shrink-0">
                <Leaf className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold font-fraunces text-white leading-tight">
                  Generate Eating Plan
                </h3>
                <p className="text-xs text-white/85 mt-1">
                  A personalized nutrition plan built from vitals, conditions, allergies & medications.
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="ml-auto text-white/80 hover:text-white hover:bg-white/15 rounded-full p-1.5 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Patient chip */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-sage/10 border border-sage/25">
              <div className="w-10 h-10 rounded-full bg-forest/10 flex items-center justify-center text-forest shrink-0">
                <Heart className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink truncate">{patientName}</p>
                <p className="text-[11px] text-ink/60">Patient profile & latest vitals will be analyzed</p>
              </div>
            </div>

            {/* Plan type selection */}
            <div>
              <h4 className="text-xs uppercase font-bold tracking-widest text-sage mb-2 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-forest" /> Choose a plan type
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PLAN_TYPES.map(pt => {
                  const selected = planType === pt.key;
                  return (
                    <button
                      key={pt.key}
                      type="button"
                      onClick={() => setPlanType(pt.key)}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest ${
                        selected
                          ? 'bg-forest/10 border-forest/50 shadow-xs'
                          : 'bg-white border-sage/25 hover:border-sage/50 hover:bg-sage/5'
                      }`}
                    >
                      <span className={`flex items-center justify-center h-9 w-9 rounded-full shrink-0 ${selected ? 'bg-forest text-linen' : 'bg-forest/10 text-forest'}`}>
                        {pt.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-ink leading-tight truncate">{pt.label}</span>
                        <span className="block text-[11px] text-ink/55 leading-tight">{pt.tagline}</span>
                      </span>
                      {selected && <CheckCircle2 className="w-4 h-4 text-forest ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Info note */}
            <div className="flex items-start gap-2 text-[11px] text-ink/65 bg-linen border border-sage/25 rounded-xl p-3">
              <Info className="w-3.5 h-3.5 text-forest mt-0.5 shrink-0" />
              <span>
                The plan adapts sodium, carbohydrates, fats and portions to the patient's conditions and flags medication–food interactions.
              </span>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 px-4 py-2.5 border border-sage/30 rounded-full text-forest hover:bg-sage/10 font-semibold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={generateEatingPlan}
                disabled={loading}
                className="flex-1 px-4 py-2.5 bg-forest text-linen rounded-full hover:bg-forest/90 disabled:opacity-60 disabled:cursor-not-allowed font-semibold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest inline-flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Plan
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Destructure eating plan parameters
  const { vitalSigns, conditions, eatingPlan, nutritionCalculations, allergyInfo, medicationInfo } = eatingPlanData;
  const mealsForActiveDay = eatingPlan?.weeklyMealPlan?.[activeTab] || { breakfast: '', lunch: '', dinner: '', snack: '' };

  // Setup donut macro segments
  const radius = 45;
  const strokeWidth = 12;
  const circumference = radius * 2 * Math.PI;

  const proteinVal = parseInt(nutritionCalculations?.macronutrients?.protein?.percentage) || 25;
  const carbsVal = parseInt(nutritionCalculations?.macronutrients?.carbohydrates?.percentage) || 45;
  const fatsVal = parseInt(nutritionCalculations?.macronutrients?.fats?.percentage) || 30;

  const pDash = (proteinVal / 100) * circumference;
  const cDash = (carbsVal / 100) * circumference;
  const fDash = (fatsVal / 100) * circumference;

  // Hydration cup target representation
  const cupString = nutritionCalculations?.hydrationNeeds?.cups || '';
  const match = cupString.match(/\d+/g);
  const maxCups = match ? Math.max(...match.map(Number)) : 8;

  // Vital Signs statuses
  const bpStatus = getBPStatus(vitalSigns.bloodPressure);
  const bsStatus = getBSStatus(vitalSigns.bloodSugar);
  const bmiStatus = getBMIStatus(vitalSigns.bmi);

  const getGuidelineIconAndLabel = (key: string) => {
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes('calorie')) return { icon: <Flame className="w-4 h-4" />, label: 'Calories' };
    if (lowerKey.includes('protein')) return { icon: <Beef className="w-4 h-4" />, label: 'Protein' };
    if (lowerKey.includes('carb')) return { icon: <Wheat className="w-4 h-4" />, label: 'Carbs' };
    if (lowerKey.includes('fat')) return { icon: <Droplet className="w-4 h-4" />, label: 'Fats' };
    if (lowerKey.includes('fiber')) return { icon: <Leaf className="w-4 h-4" />, label: 'Fiber' };
    if (lowerKey.includes('sodium')) return { icon: <Activity className="w-4 h-4" />, label: 'Sodium' };
    return { icon: <FileText className="w-4 h-4" />, label: key.replace(/([A-Z])/g, ' $1').trim() };
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (index + 1) % daysOfWeek.length;
      setActiveTab(daysOfWeek[nextIndex]);
      setTimeout(() => {
        const nextBtn = document.getElementById(`tab-${daysOfWeek[nextIndex]}`);
        nextBtn?.focus();
      }, 0);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = (index - 1 + daysOfWeek.length) % daysOfWeek.length;
      setActiveTab(daysOfWeek[prevIndex]);
      setTimeout(() => {
        const prevBtn = document.getElementById(`tab-${daysOfWeek[prevIndex]}`);
        prevBtn?.focus();
      }, 0);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-linen rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-sage/20 font-worksans text-ink flex flex-col relative">
        
        {/* Header - Sticky */}
        <div className="sticky top-0 bg-linen border-b border-sage/20 p-6 z-30 flex flex-col">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <Leaf className="h-8 w-8 text-forest" />
              <div>
                <h2 className="text-2xl font-bold font-fraunces text-forest leading-none mb-1">
                  Personalized Eating Plan
                </h2>
                <p className="text-[10px] font-bold uppercase tracking-widest text-sage font-worksans">
                  New Life Clinic - Healthcare Center
                </p>
              </div>
            </div>
            
            <div className="flex space-x-2 items-center pr-10">
              {/* Print language toggle (choose before printing) */}
              <div
                role="group"
                aria-label="Print language"
                className="flex items-center gap-1 bg-white border border-sage/40 rounded-full p-0.5 shadow-xs"
              >
                {translating
                  ? <RefreshCw className="h-3.5 w-3.5 text-forest ml-2 mr-1 animate-spin" />
                  : <Languages className="h-3.5 w-3.5 text-forest ml-2 mr-0.5" />}
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  disabled={translating}
                  title="Show & print in English"
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait ${
                    printLanguage === 'en' ? 'bg-forest text-linen' : 'text-forest hover:bg-sage/10'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('am')}
                  disabled={translating}
                  title="Show & print everything in Amharic"
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait ${
                    printLanguage === 'am' ? 'bg-forest text-linen' : 'text-forest hover:bg-sage/10'
                  }`}
                >
                  አማርኛ
                </button>
              </div>
              <button
                onClick={() => setShowPreview(false)}
                title="Generate a different plan"
                className="flex items-center space-x-2 px-4 py-2 border border-sage/40 text-forest rounded-full hover:bg-sage/10 font-semibold text-xs transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New Plan</span>
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex items-center space-x-2 px-4 py-2 border border-forest text-forest rounded-full hover:bg-forest/5 font-semibold text-xs transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center space-x-2 px-4 py-2 bg-forest text-linen rounded-full hover:bg-forest/90 font-semibold text-xs transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
            </div>

            {/* Ghost Close (X) button pinned top-right */}
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-6 right-6 text-forest hover:bg-sage/10 rounded-full p-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Compact Info Row under Title */}
          <div className="mt-4 pt-3 border-t border-sage/20 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink/75 font-medium">
            <span className="font-bold text-sm text-ink font-worksans">{eatingPlanData.patient.name}</span>
            <span className="text-sage/40 font-normal">•</span>
            <span className="font-worksans">ID: {eatingPlanData.patient.patientId}</span>
            <span className="text-sage/40 font-normal">•</span>
            <span className="font-worksans">{eatingPlanData.patient.age || 'N/A'} years, {eatingPlanData.patient.gender}</span>
          </div>

          {/* Care Plan Badge under patient info row */}
          <div className="mt-3">
            {eatingPlanData.patient.age !== undefined && (
              <>
                {eatingPlanData.patient.age >= 60 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sage/10 text-forest border border-sage/35 shadow-xs font-worksans">
                    👵 Geriatric Care Plan (Age 60+)
                  </span>
                ) : eatingPlanData.patient.age < 18 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sage/10 text-forest border border-sage/35 shadow-xs font-worksans">
                    👶 Pediatric Care Plan (Age &lt; 18)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sage/10 text-forest border border-sage/35 shadow-xs font-worksans">
                    🧑 Adult Care Plan
                  </span>
                )}
              </>
            )}

            {eatingPlanData.isAIAvailable !== false && (
              <span className="ml-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sun/10 text-sun border border-sun/25 shadow-xs font-worksans animate-pulse">
                ✨ AI-Optimized Plan
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-8 overflow-y-auto flex-1 bg-linen/50">
          
          {/* Vital Signs Row */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase font-bold tracking-widest text-sage flex items-center gap-1.5 font-worksans">
              <Activity className="w-4 h-4 text-forest" />
              Current Vital Signs
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
              
              {/* BP Card */}
              <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start">
                  <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                    <Heart className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1 bg-linen px-2 py-0.5 rounded-full border border-sage/10">
                    <span className={`w-1.5 h-1.5 rounded-full ${bpStatus.color === 'bg-clay' ? 'bg-clay' : 'bg-sage'}`} />
                    <span className="text-[9px] uppercase font-bold text-ink/75 font-worksans tracking-wider">
                      {bpStatus.label}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xl font-bold font-worksans text-ink leading-none tabular-nums">
                    {vitalSigns.bloodPressure}
                  </p>
                  <p className="text-[10px] text-ink/50 mt-1.5 uppercase tracking-wider font-semibold font-worksans">Blood Pressure</p>
                </div>
              </div>

              {/* Blood Sugar Card */}
              <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start">
                  <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1 bg-linen px-2 py-0.5 rounded-full border border-sage/10">
                    <span className={`w-1.5 h-1.5 rounded-full ${bsStatus.color === 'bg-clay' ? 'bg-clay' : 'bg-sage'}`} />
                    <span className="text-[9px] uppercase font-bold text-ink/75 font-worksans tracking-wider">
                      {bsStatus.label}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xl font-bold font-worksans text-ink leading-none tabular-nums">
                    {vitalSigns.bloodSugar} {vitalSigns.bloodSugar !== 'Not measured' && <span className="text-xs font-normal font-worksans">mg/dL</span>}
                  </p>
                  <p className="text-[10px] text-ink/50 mt-1.5 uppercase tracking-wider font-semibold font-worksans">Blood Sugar</p>
                </div>
              </div>

              {/* Weight Card */}
              <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start">
                  <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1 bg-linen px-2 py-0.5 rounded-full border border-sage/10">
                    <span className="w-1.5 h-1.5 rounded-full bg-sage" />
                    <span className="text-[9px] uppercase font-bold text-ink/75 font-worksans tracking-wider font-semibold">Normal</span>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xl font-bold font-worksans text-ink leading-none tabular-nums">
                    {vitalSigns.weight} {vitalSigns.weight !== 'Not measured' && <span className="text-xs font-normal font-worksans">kg</span>}
                  </p>
                  <p className="text-[10px] text-ink/50 mt-1.5 uppercase tracking-wider font-semibold font-worksans">Weight</p>
                </div>
              </div>

              {/* BMI Card */}
              <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
                <div className="flex justify-between items-start">
                  <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1 bg-linen px-2 py-0.5 rounded-full border border-sage/10">
                    <span className={`w-1.5 h-1.5 rounded-full ${bmiStatus.color === 'bg-clay' ? 'bg-clay' : 'bg-sage'}`} />
                    <span className="text-[9px] uppercase font-bold text-ink/75 font-worksans tracking-wider">
                      {bmiStatus.label}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xl font-bold font-worksans text-ink leading-none tabular-nums">
                    {vitalSigns.bmi}
                  </p>
                  <p className="text-[10px] text-ink/50 mt-1.5 uppercase tracking-wider font-semibold font-worksans">Body Mass Index</p>
                </div>
              </div>

            </div>
            
            <p className="text-[10px] text-ink/45 font-worksans font-medium">
              Last Measured: {new Date(vitalSigns.measurementDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Medical Conditions & Risk Assessment Card */}
          <div className={`p-5 rounded-2xl border flex flex-col gap-4 shadow-xs ${
            conditions.riskLevel.toLowerCase() === 'high' ? 'bg-clay/10 border-clay/35' : 'bg-sage/10 border-sage/35'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className={`w-5 h-5 ${conditions.riskLevel.toLowerCase() === 'high' ? 'text-clay' : 'text-forest'}`} />
                <h3 className="font-fraunces text-base font-bold text-ink">
                  Risk Assessment:{" "}
                  <span className={`ml-1 capitalize font-worksans font-extrabold ${conditions.riskLevel.toLowerCase() === 'high' ? 'text-clay' : 'text-forest'}`}>
                    {conditions.riskLevel} Risk
                  </span>
                </h3>
              </div>

              {/* Trends as Inline Badges */}
              {conditions.trends && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold font-worksans text-ink/60 uppercase tracking-wider">Trends:</span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-sage/20 text-ink shadow-xs">
                    <span className="text-ink/50 font-medium">BP:</span>
                    {conditions.trends.bloodPressure === 'increasing' ? (
                      <TrendingUp className="w-3.5 h-3.5 text-clay" />
                    ) : conditions.trends.bloodPressure === 'decreasing' ? (
                      <TrendingDown className="w-3.5 h-3.5 text-forest" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-sage" />
                    )}
                    <span className="capitalize">{conditions.trends.bloodPressure}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-sage/20 text-ink shadow-xs">
                    <span className="text-ink/50 font-medium">Weight:</span>
                    {conditions.trends.weight === 'increasing' ? (
                      <TrendingUp className="w-3.5 h-3.5 text-sun" />
                    ) : conditions.trends.weight === 'decreasing' ? (
                      <TrendingDown className="w-3.5 h-3.5 text-forest" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-sage" />
                    )}
                    <span className="capitalize">{conditions.trends.weight}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Labeled Chips instead of check/x circles */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                conditions.hypertension 
                  ? 'bg-clay/10 text-clay border-clay/35' 
                  : 'bg-sage/10 text-forest border-sage/35'
              }`}>
                {conditions.hypertension ? (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-clay" />
                    Hypertension: Flagged
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                    Hypertension: Clear
                  </>
                )}
              </span>

              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                conditions.diabetes 
                  ? 'bg-clay/10 text-clay border-clay/35' 
                  : 'bg-sage/10 text-forest border-sage/35'
              }`}>
                {conditions.diabetes ? (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-clay" />
                    Diabetes: Flagged
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                    Diabetes: Clear
                  </>
                )}
              </span>

              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                conditions.highCholesterol 
                  ? 'bg-clay/10 text-clay border-clay/35' 
                  : 'bg-sage/10 text-forest border-sage/35'
              }`}>
                {conditions.highCholesterol ? (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-clay" />
                    High Cholesterol: Flagged
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                    High Cholesterol: Clear
                  </>
                )}
              </span>

              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                conditions.obesity 
                  ? 'bg-clay/10 text-clay border-clay/35' 
                  : 'bg-sage/10 text-forest border-sage/35'
              }`}>
                {conditions.obesity ? (
                  <>
                    <XCircle className="w-3.5 h-3.5 text-clay" />
                    Obesity: Flagged
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                    Obesity: Clear
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Nutrition plan stats + Donut Chart Grid */}
          {nutritionCalculations && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Stat Cards - Forest/Sage themed */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase font-bold tracking-widest text-sage flex items-center gap-1.5 font-worksans">
                  <Flame className="w-4 h-4 text-forest" />
                  Caloric & Goal Settings
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  
                  {/* BMR Card */}
                  <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex items-start gap-3 hover:shadow-md transition-all duration-200">
                    <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest mt-0.5 flex-shrink-0">
                      <Flame className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-ink/50 uppercase font-bold tracking-wider">BMR</p>
                      <p className="text-lg font-bold text-forest leading-none mt-1.5 tabular-nums font-worksans">
                        {nutritionCalculations.caloricNeeds.bmr}
                      </p>
                      <span className="text-[10px] text-ink/40 font-medium mt-0.5 block">cal/day</span>
                    </div>
                  </div>

                  {/* TDEE Card */}
                  <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex items-start gap-3 hover:shadow-md transition-all duration-200">
                    <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest mt-0.5 flex-shrink-0">
                      <Leaf className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-ink/50 uppercase font-bold tracking-wider">TDEE</p>
                      <p className="text-lg font-bold text-forest leading-none mt-1.5 tabular-nums font-worksans">
                        {nutritionCalculations.caloricNeeds.tdee}
                      </p>
                      <span className="text-[10px] text-ink/40 font-medium mt-0.5 block">cal/day</span>
                    </div>
                  </div>

                  {/* Target Calories Card */}
                  <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex items-start gap-3 hover:shadow-md transition-all duration-200">
                    <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest mt-0.5 flex-shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-ink/50 uppercase font-bold tracking-wider">Target</p>
                      <p className="text-lg font-bold text-forest leading-none mt-1.5 tabular-nums font-worksans">
                        {nutritionCalculations.caloricNeeds.targetCalories}
                      </p>
                      <span className="text-[10px] text-ink/40 font-medium mt-0.5 block">cal/day</span>
                    </div>
                  </div>

                  {/* Weight Goal Card */}
                  <div className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex items-start gap-3 hover:shadow-md transition-all duration-200">
                    <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest mt-0.5 flex-shrink-0">
                      <Scale className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] text-ink/50 uppercase font-bold tracking-wider">Weight Goal</p>
                      <p className="text-lg font-bold text-forest leading-none mt-1.5 capitalize font-worksans">
                        {nutritionCalculations.caloricNeeds.weightGoal}
                      </p>
                      <span className="text-[10px] text-ink/40 font-medium mt-0.5 block">goal status</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Macronutrient Donut chart */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase font-bold tracking-widest text-sage flex items-center gap-1.5 font-worksans">
                  <Beef className="w-4 h-4 text-forest" />
                  Macronutrient Breakdown
                </h3>
                <div className="bg-white border border-sage/20 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-around gap-6 h-fit sm:h-[180px]">
                  
                  {/* Plate Ring Arc (custom SVG donut) */}
                  <div className="relative w-28 h-28 flex items-center justify-center flex-shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke="#f3f4f6"
                        strokeWidth={strokeWidth}
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke="#2F5233" // Forest
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${pDash} ${circumference}`}
                        strokeDashoffset={circumference}
                        strokeLinecap="round"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke="#8BAA91" // Sage
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${cDash} ${circumference}`}
                        strokeDashoffset={circumference - pDash}
                        strokeLinecap="round"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="transparent"
                        stroke="#E8954A" // Sun
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${fDash} ${circumference}`}
                        strokeDashoffset={circumference - pDash - cDash}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-fraunces text-base font-bold text-ink leading-none">
                        {nutritionCalculations.caloricNeeds.targetCalories}
                      </span>
                      <span className="text-[9px] text-ink/50 uppercase font-bold tracking-wider mt-1">kcal</span>
                    </div>
                  </div>

                  {/* Legend Grid */}
                  <div className="flex-1 space-y-2.5 text-xs w-full">
                    {/* Protein */}
                    <div className="flex items-center justify-between border-b border-sage/10 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full bg-forest/10 flex items-center justify-center text-forest">
                          <Beef className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-bold text-ink leading-none">Protein</p>
                          <p className="text-[9px] text-ink/50 mt-0.5">{proteinVal}% ratio</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-ink leading-none tabular-nums font-worksans">{nutritionCalculations.macronutrients.protein.grams}g</p>
                        <p className="text-[9px] text-ink/50 mt-0.5 tabular-nums font-worksans">{nutritionCalculations.macronutrients.protein.calories} cal</p>
                      </div>
                    </div>

                    {/* Carbohydrates */}
                    <div className="flex items-center justify-between border-b border-sage/10 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full bg-sage/20 flex items-center justify-center text-forest">
                          <Wheat className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-bold text-ink leading-none">Carbs</p>
                          <p className="text-[9px] text-ink/50 mt-0.5">{carbsVal}% ratio</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-ink leading-none tabular-nums font-worksans">{nutritionCalculations.macronutrients.carbohydrates.grams}g</p>
                        <p className="text-[9px] text-ink/50 mt-0.5 tabular-nums font-worksans">{nutritionCalculations.macronutrients.carbohydrates.calories} cal</p>
                      </div>
                    </div>

                    {/* Fats */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full bg-sun/15 flex items-center justify-center text-sun">
                          <Droplet className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-bold text-ink leading-none">Fats</p>
                          <p className="text-[9px] text-ink/50 mt-0.5">{fatsVal}% ratio</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-ink leading-none tabular-nums font-worksans">{nutritionCalculations.macronutrients.fats.grams}g</p>
                        <p className="text-[9px] text-ink/50 mt-0.5 tabular-nums font-worksans">{nutritionCalculations.macronutrients.fats.calories} cal</p>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Daily Hydration Cup Targets */}
          {nutritionCalculations && (
            <div className="bg-white border border-sage/20 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                  <Droplet className="w-5 h-5 fill-blue-500" />
                </div>
                <div>
                  <h4 className="font-fraunces text-base font-bold text-ink leading-snug">Daily Hydration Target</h4>
                  <p className="text-xs text-ink/60 mt-0.5 font-worksans">Recommended liquid target intake for patient status</p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto justify-between sm:justify-end">
                <div className="flex gap-1 overflow-x-auto max-w-[200px] py-1">
                  {Array.from({ length: Math.min(maxCups, 10) }).map((_, idx) => (
                    <Droplet 
                      key={idx} 
                      className="w-5 h-5 text-blue-500 fill-blue-500 animate-pulse" 
                      style={{ animationDelay: `${idx * 150}ms` }} 
                    />
                  ))}
                </div>
                <div className="text-center sm:text-right font-worksans">
                  <p className="text-base font-bold text-blue-500 leading-none">{nutritionCalculations.hydrationNeeds.liters}</p>
                  <p className="text-[10px] text-ink/50 mt-1 uppercase font-bold tracking-wider">{nutritionCalculations.hydrationNeeds.cups}</p>
                </div>
              </div>
            </div>
          )}

          {/* Safety Warnings & Medication Interactions */}
          {(allergyInfo?.hasAllergies || medicationInfo?.hasMedications) && (
            <div className="bg-white border-l-4 border-clay rounded-2xl p-5 border border-sage/20 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-clay flex items-center gap-1.5 font-worksans">
                <AlertTriangle className="w-4 h-4 text-clay" />
                Important Safety Information
              </h3>
              
              {allergyInfo?.hasAllergies && (
                <div className="bg-linen rounded-xl p-4 border border-sage/15">
                  <h4 className="font-fraunces text-sm font-bold text-clay mb-2 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 text-clay" />
                    Food Allergies List
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {allergyInfo.allergyList.map((allergy, idx) => (
                      <span key={idx} className="bg-red-50 text-clay border border-clay/20 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                        {allergy}
                      </span>
                    ))}
                  </div>
                  {allergyInfo.restrictions.length > 0 && (
                    <ul className="space-y-1.5 text-xs text-ink/85 pl-1 font-worksans leading-relaxed">
                      {allergyInfo.restrictions.map((restriction, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-clay select-none font-bold">✗</span>
                          <span>{restriction}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {medicationInfo?.hasMedications && medicationInfo.warnings.length > 0 && (
                <div className="bg-linen rounded-xl p-4 border border-sage/15">
                  <h4 className="font-fraunces text-sm font-bold text-forest mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    Medication-Food Interactions
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {medicationInfo.medicationNames.map((med, idx) => (
                      <span key={idx} className="bg-sage/10 text-forest border border-sage/25 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                        {med}
                      </span>
                    ))}
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink/85 pl-1 font-worksans leading-relaxed">
                    {medicationInfo.warnings.map((warning, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-forest select-none font-bold">✓</span>
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* DASH Diet Overview, Goals, Restrictions & Foods Grid */}
          <div className="bg-white border border-sage/20 rounded-2xl p-6 shadow-xs space-y-6">
            <div className="border-b border-sage/10 pb-4">
              <h3 className="font-fraunces text-xl font-bold text-forest mb-2">
                {eatingPlan.planName}
              </h3>
              {/* Short highlighted note of Goals & Restrictions */}
              <div className="bg-linen p-4 rounded-xl border border-sage/20 text-xs text-ink/80 font-worksans leading-relaxed space-y-2">
                <p>
                  <strong className="text-forest">Goals:</strong> {eatingPlan.goals.join(', ')}
                </p>
                <p>
                  <strong className="text-clay">Restrictions:</strong> {eatingPlan.restrictions.join(', ')}
                </p>
              </div>
            </div>

            {/* Foods to Eat & Avoid two-column grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Foods to Eat */}
              <div className="bg-sage/5 border border-sage/35 shadow-xs p-5 rounded-2xl">
                <h4 className="text-sm font-bold font-fraunces text-forest mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest" />
                  Foods to Eat
                </h4>
                <ul className="space-y-2.5">
                  {eatingPlan.foodsToEat.map((food, index) => (
                    <li key={index} className="text-xs text-ink/95 flex items-start gap-2 font-worksans leading-normal">
                      <CheckCircle2 className="w-4 h-4 text-sage mt-0.5 flex-shrink-0" />
                      <span>{food}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Foods to Avoid */}
              <div className="bg-clay/5 border border-clay/35 shadow-xs p-5 rounded-2xl">
                <h4 className="text-sm font-bold font-fraunces text-clay mb-3 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-clay" />
                  Foods to Avoid
                </h4>
                <ul className="space-y-2.5">
                  {eatingPlan.foodsToAvoid.map((food, index) => (
                    <li key={index} className="text-xs text-ink/95 flex items-start gap-2 font-worksans leading-normal">
                      <XCircle className="w-4 h-4 text-clay mt-0.5 flex-shrink-0" />
                      <span>{food}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Weekly Meal Plan Day tab navigation */}
          <div className="bg-white border border-sage/20 rounded-2xl p-5 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-sage/10 pb-3">
              <h3 className="font-fraunces text-lg font-bold text-forest">Weekly Diet Schedule</h3>
              
              {/* Day Tab Pills */}
              <div role="tablist" aria-label="Weekly diet days" className="flex gap-1.5 overflow-x-auto pb-2 sm:pb-0 no-print max-w-full">
                {daysOfWeek.map((day, idx) => {
                  const isActive = activeTab === day;
                  return (
                    <button
                      key={day}
                      id={`tab-${day}`}
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={0}
                      onClick={() => setActiveTab(day)}
                      onKeyDown={(e) => handleKeyDown(e, idx)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-forest focus:ring-offset-2 ${
                        isActive
                          ? 'bg-forest text-linen shadow-xs'
                          : 'bg-linen text-forest hover:bg-sage/10 border border-sage/25'
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content for the tabs (omitted for space, assume same render as provided earlier) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderMealCard('Breakfast', mealsForActiveDay.breakfast, <Sunrise className="w-5 h-5" />)}
              {renderMealCard('Lunch', mealsForActiveDay.lunch, <Sun className="w-5 h-5" />)}
              {renderMealCard('Dinner', mealsForActiveDay.dinner, <Moon className="w-5 h-5" />)}
              {renderMealCard('Snack', mealsForActiveDay.snack, <Apple className="w-5 h-5" />)}
            </div>
          </div>

          {/* Nutritional Guidelines Cards */}
          <div className="space-y-3">
            <h3 className="text-xs uppercase font-bold tracking-widest text-sage flex items-center gap-1.5 font-worksans">
              <FileText className="w-4 h-4 text-forest" />
              Nutritional Targets
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 w-full">
              {Object.entries(eatingPlan.nutritionalGuidelines).map(([key, value]) => {
                const { icon, label } = getGuidelineIconAndLabel(key);
                return (
                  <div key={key} className="bg-white p-4 rounded-2xl border border-sage/20 shadow-xs flex flex-col justify-between hover:shadow-md transition-all duration-200">
                    <div className="w-8 h-8 rounded-full bg-forest/10 flex items-center justify-center text-forest flex-shrink-0">
                      {icon}
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-bold font-worksans text-ink leading-tight tabular-nums font-worksans">
                        {value}
                      </p>
                      <p className="text-[10px] text-ink/50 mt-1 uppercase tracking-wider font-semibold font-worksans">{label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lifestyle Recommendations Checklist */}
          <div className="bg-linen p-5 border border-sage/35 rounded-2xl shadow-sm">
            <h3 className="font-fraunces text-base font-bold text-forest mb-3 flex items-center gap-2">
              <Leaf className="w-4 h-4 text-forest" />
              Lifestyle Recommendations
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-ink/90 font-worksans">
              {eatingPlan.lifestyleRecommendations.map((recommendation, index) => (
                <li key={index} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-sage mt-0.5 flex-shrink-0" />
                  <span>{recommendation}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Footer Disclaimer */}
          <div className="bg-white/60 border border-sage/20 rounded-2xl p-4 text-center text-ink/65 font-worksans shadow-xs">
            <p className="text-xs font-semibold">
              Generated on {new Date(eatingPlanData.generatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })} by {eatingPlanData.generatedBy || 'System'}
            </p>
            <p className="text-[10px] text-ink/45 mt-1.5 italic leading-normal max-w-2xl mx-auto">
              This eating plan is personalized based on your current vital signs and medical conditions. 
              Please consult with your healthcare provider before making significant dietary changes.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PrintableEatingPlan;
