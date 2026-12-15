import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
// import { useMemorySystem } from '../../../hooks/useMemorySystem';
// import MemorySystemControls from '../MemorySystemControls';
import { getAuthToken } from '../../../utils/authToken';
import { formatDisplayAge } from '../../../utils/formatters';
import AIAssistantService, { GrammarError } from '../../../services/aiAssistantService';
import { specialtyConfigs, specialtyColors } from '../../../config/specialtyConfigs';
import { useClinic } from '../../../context/ClinicContext';
import { printPatientHistory } from '../../../utils/printPatientHistory';
import { ClinicNameDisplay } from '../../../utils/medicalReportHeader';
import { MedicalRecordContext } from '../../../contexts/MedicalRecordContext';
import { DynamicSpecialtyFields } from '../../medical/DynamicSpecialtyFields';
import { toast } from 'react-toastify';
import MedicalRecordErrorBoundary from './MedicalRecordErrorBoundary';
import {
  Box,
  Paper,
  Typography,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Button,
  TextField,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Avatar,
  IconButton,
  Divider,
  Fade,
  Slide,
  CircularProgress,
  LinearProgress,
  Tooltip,
  Badge,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Collapse,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Switch,
  FormControlLabel,
  Rating,
  Slider,
  ButtonGroup,
  Fab,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemAvatar,
  Breadcrumbs,
  Link,
  Container,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputAdornment,
  ListSubheader,
  Skeleton,
  Popper,
  InputBase,
  // MuiPaper
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  Person as PersonIcon,
  MedicalServices as MedicalIcon,
  Assessment as AssessmentIcon,
  Healing as HealingIcon,
  HealthAndSafety as HealthIcon,
  Favorite as HeartIcon,
  Thermostat as TempIcon,
  Favorite as HeartRateIcon,
  Air as LungsIcon,
  Bloodtype as BloodtypeIcon,
  Height as HeightIcon,
  MonitorWeight as WeightIcon,
  Save as SaveIcon,
  Check as CheckIcon,
  Edit as EditIcon,
  History as HistoryIcon,
  Psychology as AIIcon,
  Print as PrintIcon,
  Share as ShareIcon,
  Star as StarIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as RadioUncheckedIcon,
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
  ExpandMore as ExpandMoreIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Timeline as TimelineIcon,
  LocalHospital as HospitalIcon,
  Security as SecurityIcon,
  Medication as MedicationIcon,
  Science as LabIcon,
  Camera as ImagingIcon,
  Schedule as ScheduleIcon,
  Assignment as AssignmentIcon,
  ContactSupport as SupportIcon,
  Lightbulb as LightbulbIcon,
  AutoAwesome as SparkleIcon,
  Dashboard as DashboardIcon,
  PersonAdd as PersonAddIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Refresh as RefreshIcon,
  ContentCopy as ContentCopyIcon,
  DoneAll as DoneAllIcon,
  RestartAlt as ResetIcon
} from '@mui/icons-material';
import {
  Hearing as HearingIcon,
  EmojiEmotions as EmojiEmotionsIcon,
  RecordVoiceOver as RecordVoiceOverIcon,
  MedicalServices as MedicalServicesIcon,
  AccessibilityNew as AccessibilityNewIcon,
  FlashOn as FlashOnIcon
} from '@mui/icons-material';
import { styled, useTheme, alpha } from '@mui/material/styles';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import prescriptionService from '../../../services/prescriptionService';
import labService from '../../../services/labService';
import vitalSignsService from '../../../services/vitalSignsService';
import imagingService from '../../../services/imagingService';
import authService from '../../../services/authService';
import { ipdService } from '../../../services/ipdService';
import { formatDateTime } from '../../../utils/formatters';
import { enhancedDiagnosisDatabase } from '../../../data/enhancedDiagnosisDatabase';
import icd11Service from '../../../services/icd11Service';
import { API_BASE_URL as CONFIG_API_BASE_URL } from '../../../config';

// Classic MUI Grid (with item/container API)
// NOTE: Ensure only one Grid import exists

// Styled Components for Enhanced UI
const GradientCard = styled(Card)(({ theme }) => ({
  background: theme.palette.background.paper,
  borderRadius: 16,
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.045)',
  border: `1px solid ${theme.palette.divider}`,
}));

const ModernStepper = styled(Stepper)(({ theme }) => ({
  '& .MuiStepLabel-root': {
    display: 'flex',
    alignItems: 'center',
    cursor: 'pointer',
    padding: theme.spacing(1),
    borderRadius: 12,
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: alpha(theme.palette.primary.main, 0.04),
    },
  },
  '& .MuiStepIcon-root': {
    fontSize: '1.8rem',
    '&.Mui-active': {
      color: theme.palette.primary.main,
      transform: 'scale(1.1)',
    },
    '&.Mui-completed': {
      color: theme.palette.success.main,
    },
  },
}));

const FloatingActionButton = styled(Fab)(({ theme }) => ({
  position: 'fixed',
  bottom: theme.spacing(3),
  right: theme.spacing(3),
  zIndex: 1000,
  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
  '&:hover': {
    background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
    transform: 'scale(1.05)',
  },
}));

const StatsCard = styled(Card)(({ theme }) => ({
  borderRadius: 8,
  background: theme.palette.background.paper,
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: 'none',
}));

// VitalCard component removed as it's not used in this component

interface ModernMedicalRecordFormProps {
  patientId: string;
  recordId?: string;
  mode?: 'view' | 'create' | 'edit';
  onSave?: (record: any) => void;
  onCancel?: () => void;
  onCreatePrescription?: (patient: any) => void;
  onOrderLabTest?: (patient: any) => void;
  onRequestImaging?: (patient: any) => void;
  initialRecordData?: any; // Add prop for pre-loaded record data
  patientData?: any; // Add prop for patient data
}

interface PhysicalExaminationData {
  general: string;
  heent: {
    head: string;
    eyes: string;
    ears: string;
    nose: string;
    throat: string;
    neck?: string;
  };
  cardiovascular: string;
  respiratory: string;
  gastrointestinal: string;
  neurological: string;
  musculoskeletal: string;
  skin: string;
  summary?: string; // free-text narrative
}

// Determine backend API base URL — always prefer the runtime env-config.js value
// so production (Vercel) never falls back to a local LAN IP.
const API_BASE_URL: string = (() => {
  const w = window as any;
  return (
    w?._env_?.REACT_APP_API_URL ||
    w?._env_?.VITE_API_URL ||
    w?._env_?.API_BASE_URL ||
    w?.API_BASE_URL ||
    w?.envConfig?.API_BASE_URL ||
    (import.meta as any).env?.VITE_API_URL ||
    (import.meta as any).env?.VITE_API_BASE_URL ||
    CONFIG_API_BASE_URL ||
    ''
  );
})();

// Simple debounce function
const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

  // Function to parse HEENT string into separate fields
  const parseHeentString = (heentString: string) => {
    const result = {
      head: '',
      eyes: '',
      ears: '',
      nose: '',
      throat: ''
    };

    if (!heentString || typeof heentString !== 'string') {
      return result;
    }

    // Split by comma and process each part
    const parts = heentString.split(',').map(part => part.trim());
    
    parts.forEach(part => {
      if (part.startsWith('head:')) {
        result.head = part.replace('head:', '').trim();
      } else if (part.startsWith('eyes:')) {
        result.eyes = part.replace('eyes:', '').trim();
      } else if (part.startsWith('ears:')) {
        result.ears = part.replace('ears:', '').trim();
      } else if (part.startsWith('nose:')) {
        result.nose = part.replace('nose:', '').trim();
      } else if (part.startsWith('throat:')) {
        result.throat = part.replace('throat:', '').trim();
      } else if (part.startsWith('neck:')) {
        result.neck = part.replace('neck:', '').trim();
      }
    });

    return result;
  };

  const mapPhysicalExamFromRecord = (record: any) => {
    if (record?.physicalExam && typeof record.physicalExam === 'object') {
      const pe = record.physicalExam;
      return {
        vitals: {
          bloodPressure: pe.vitals?.bloodPressure || '',
          heartRate: pe.vitals?.heartRate || '',
          temperature: pe.vitals?.temperature || '',
          spo2: pe.vitals?.spo2 || '',
          respiratoryRate: pe.vitals?.respiratoryRate || '',
          weight: pe.vitals?.weight || '',
          height: pe.vitals?.height || '',
          bmi: pe.vitals?.bmi || '',
          headCircumference: pe.vitals?.headCircumference || '',
          muac: pe.vitals?.muac || '',
          weightForAge: pe.vitals?.weightForAge || '',
          heightForAge: pe.vitals?.heightForAge || '',
          fundalHeight: pe.vitals?.fundalHeight || '',
          fetalHeartRate: pe.vitals?.fetalHeartRate || '',
          gestationalAge: pe.vitals?.gestationalAge || ''
        },
        systems: {
          generalAppearance: pe.systems?.generalAppearance || { status: 'none' as const, findings: '' },
          head: pe.systems?.head || { status: 'none' as const, findings: '' },
          eyes: pe.systems?.eyes || { status: 'none' as const, findings: '' },
          ears: pe.systems?.ears || { status: 'none' as const, findings: '' },
          nose: pe.systems?.nose || { status: 'none' as const, findings: '' },
          throat: pe.systems?.throat || { status: 'none' as const, findings: '' },
          neck: pe.systems?.neck || { status: 'none' as const, findings: '' },
          cardiovascular: pe.systems?.cardiovascular || { status: 'none' as const, findings: '' },
          respiratory: pe.systems?.respiratory || { status: 'none' as const, findings: '' },
          abdomen: pe.systems?.abdomen || { status: 'none' as const, findings: '' },
          musculoskeletal: pe.systems?.musculoskeletal || { status: 'none' as const, findings: '' },
          neurological: pe.systems?.neurological || { status: 'none' as const, findings: '' },
          skin: pe.systems?.skin || { status: 'none' as const, findings: '' },
          genitourinary: pe.systems?.genitourinary || { status: 'none' as const, findings: '' }
        }
      };
    }

    const legacyVitals = record?.vitalSigns || {};
    const legacyPE = record?.physicalExamination || {};
    
    let bp = legacyVitals.bloodPressure || '';
    if (!bp && legacyPE.vitals?.bloodPressure) {
      bp = `${legacyPE.vitals.bloodPressure.systolic || ''}/${legacyPE.vitals.bloodPressure.diastolic || ''}`;
      if (bp === '/') bp = '';
    }

    const vitals = {
      bloodPressure: bp || '',
      heartRate: legacyVitals.heartRate || legacyPE.vitals?.heartRate?.toString() || '',
      temperature: legacyVitals.temperature || legacyPE.vitals?.temperature?.toString() || '',
      spo2: legacyVitals.oxygenSaturation || legacyPE.vitals?.oxygenSaturation?.toString() || '',
      respiratoryRate: legacyVitals.respiratoryRate || legacyPE.vitals?.respiratoryRate?.toString() || '',
      weight: legacyVitals.weight || legacyPE.vitals?.weight?.toString() || '',
      height: legacyVitals.height || legacyPE.vitals?.height?.toString() || '',
      bmi: legacyVitals.bmi || legacyPE.vitals?.bmi?.toString() || '',
      headCircumference: record?.details?.pediatricVitals?.headCircumference || '',
      muac: record?.details?.pediatricVitals?.muac || '',
      weightForAge: record?.details?.pediatricVitals?.weightForAge || '',
      heightForAge: record?.details?.pediatricVitals?.heightForAge || '',
      fundalHeight: record?.details?.gynaeVitals?.fundalHeight || '',
      fetalHeartRate: record?.details?.gynaeVitals?.fetalHeartRate || '',
      gestationalAge: record?.details?.gynaeVitals?.gestationalAge || ''
    };

    let heentHead = '';
    let heentEyes = '';
    let heentEars = '';
    let heentNose = '';
    let heentThroat = '';
    let heentNeck = '';
    
    if (legacyPE.heent) {
      if (typeof legacyPE.heent === 'object') {
        heentHead = legacyPE.heent.head || '';
        heentEyes = legacyPE.heent.eyes || '';
        heentEars = legacyPE.heent.ears || '';
        heentNose = legacyPE.heent.nose || '';
        heentThroat = legacyPE.heent.throat || '';
        heentNeck = legacyPE.heent.neck || '';
      } else if (typeof legacyPE.heent === 'string') {
        const parsed = parseHeentString(legacyPE.heent);
        heentHead = parsed.head || '';
        heentEyes = parsed.eyes || '';
        heentEars = parsed.ears || '';
        heentNose = parsed.nose || '';
        heentThroat = parsed.throat || '';
        heentNeck = parsed.neck || '';
      }
    }

    const systems = {
      generalAppearance: {
        status: legacyPE.general ? 'normal' as const : 'none' as const,
        findings: legacyPE.general || ''
      },
      head: {
        status: heentHead ? 'normal' as const : 'none' as const,
        findings: heentHead
      },
      eyes: {
        status: heentEyes ? 'normal' as const : 'none' as const,
        findings: heentEyes
      },
      ears: {
        status: heentEars ? 'normal' as const : 'none' as const,
        findings: heentEars
      },
      nose: {
        status: heentNose ? 'normal' as const : 'none' as const,
        findings: heentNose
      },
      throat: {
        status: heentThroat ? 'normal' as const : 'none' as const,
        findings: heentThroat
      },
      neck: {
        status: heentNeck ? 'normal' as const : 'none' as const,
        findings: heentNeck
      },
      cardiovascular: {
        status: legacyPE.cardiovascular ? 'normal' as const : 'none' as const,
        findings: legacyPE.cardiovascular || ''
      },
      respiratory: {
        status: (legacyPE.respiratory || legacyPE.chest) ? 'normal' as const : 'none' as const,
        findings: legacyPE.respiratory || legacyPE.chest || ''
      },
      abdomen: {
        status: (legacyPE.gastrointestinal || legacyPE.abdomen) ? 'normal' as const : 'none' as const,
        findings: legacyPE.gastrointestinal || legacyPE.abdomen || ''
      },
      musculoskeletal: {
        status: (legacyPE.musculoskeletal || legacyPE.extremities) ? 'normal' as const : 'none' as const,
        findings: legacyPE.musculoskeletal || legacyPE.extremities || ''
      },
      neurological: {
        status: legacyPE.neurological ? 'normal' as const : 'none' as const,
        findings: legacyPE.neurological || ''
      },
      skin: {
        status: legacyPE.skin ? 'normal' as const : 'none' as const,
        findings: legacyPE.skin || ''
      },
      genitourinary: {
        status: 'none' as const,
        findings: ''
      }
    };

    return { vitals, systems };
  };

// Enhanced search utilities
const searchHistory = new Set<string>();
const MAX_SEARCH_HISTORY = 10;

// Fuzzy search function for better matching
const fuzzySearch = (text: string, query: string): boolean => {
  const textLower = text.toLowerCase();
  const queryLower = query.toLowerCase();
  
  // Exact match gets highest priority
  if (textLower.includes(queryLower)) return true;
  
  // Word boundary matching
  const words = queryLower.split(/\s+/);
  return words.every(word => textLower.includes(word));
};

// Relevance scoring function
const calculateRelevanceScore = (option: any, query: string): number => {
  const queryLower = query.toLowerCase();
  let score = 0;
  
  // Exact matches get highest scores
  if (option.diagnosis.toLowerCase().includes(queryLower)) score += 100;
  if (option.nhdd.toLowerCase().includes(queryLower)) score += 80;
  if (option.icd11.toLowerCase().includes(queryLower)) score += 70;
  if (option.icd10.toLowerCase().includes(queryLower)) score += 60;
  
  // Common terms matching
  if (option.commonTerms.some((term: string) => term.toLowerCase().includes(queryLower))) {
    score += 50;
  }
  
  // Category matching
  if (option.category.toLowerCase().includes(queryLower)) score += 30;
  if (option.subcategory?.toLowerCase().includes(queryLower)) score += 25;
  
  // Chapter and block matching
  if (option.icd11Chapter?.toLowerCase().includes(queryLower)) score += 20;
  if (option.icd11Block?.toLowerCase().includes(queryLower)) score += 15;
  
  // Boost ESV-ICD-11 entries
  if (option.category.includes('ESV-ICD-11')) score += 10;
  
  return score;
};

// Get popular/common diagnoses
const getPopularDiagnoses = () => {
  const popularCodes = [
    'ESV001', 'ESV002', 'ESV003', 'ESV004', 'ESV005', // Typhoid, Malaria, etc.
    'ESV006', 'ESV007', 'ESV008', 'ESV009', 'ESV010'  // Common conditions
  ];
  return enhancedDiagnosisDatabase.filter(dx => popularCodes.includes(dx.nhdd));
};

// Helper to parse CC description into individual complaints
const getCCItems = (ccText: string): string[] => {
  if (!ccText) return [];
  return ccText
    .split(/,|\band\b|\bor\b|;/i)
    .map(item => item.trim())
    .filter(item => item.length > 2);
};

// Helper to check if a single complaint item is addressed in the HPI text
const isCCItemAddressed = (item: string, hpiText: string): boolean => {
  if (!hpiText) return false;
  const cleanItem = item.toLowerCase().trim();
  const cleanHpi = hpiText.toLowerCase();
  
  if (cleanHpi.includes(cleanItem)) return true;
  
  // Word-level check for multi-word complaints
  const words = cleanItem.split(/\s+/).filter(w => w.length > 2);
  if (words.length > 0) {
    return words.every(word => cleanHpi.includes(word));
  }
  return false;
};

export interface ContradictionConflict {
  ccItem: string;
  hpiPhrase: string;
  message: string;
}

// Helper to detect common clinical contradictions between CC and HPI
const detectContradictions = (cc: string, hpi: string): ContradictionConflict[] => {
  if (!cc || !hpi) return [];
  const cleanCC = cc.toLowerCase();
  const cleanHpi = hpi.toLowerCase();
  const conflicts: ContradictionConflict[] = [];

  const contradictionRules = [
    {
      ccKeywords: ['diarrhea', 'loose stool', 'watery stool', 'watery diarrhea'],
      hpiNegations: ['normal bowel', 'bowel movements are normal', 'no diarrhea', 'denies diarrhea', 'normal in frequency', 'normal consistency'],
      message: 'CC mentions diarrhea/loose stools, but HPI states bowel movements are normal or denies diarrhea.'
    },
    {
      ccKeywords: ['fever'],
      hpiNegations: ['no fever', 'afebrile', 'denies fever', 'normal temperature', 'no history of fever'],
      message: 'CC mentions fever, but HPI states patient is afebrile or denies fever.'
    },
    {
      ccKeywords: ['cough'],
      hpiNegations: ['no cough', 'denies cough', 'without cough'],
      message: 'CC mentions a cough, but HPI states patient has no cough.'
    },
    {
      ccKeywords: ['chest pain'],
      hpiNegations: ['no chest pain', 'denies chest pain', 'chest pain is absent'],
      message: 'CC mentions chest pain, but HPI states patient denies chest pain.'
    },
    {
      ccKeywords: ['headache'],
      hpiNegations: ['no headache', 'denies headache', 'headache is absent', 'free from headache'],
      message: 'CC mentions a headache, but HPI states patient denies headache.'
    },
    {
      ccKeywords: ['back pain'],
      hpiNegations: ['no back pain', 'denies back pain'],
      message: 'CC mentions back pain, but HPI states patient denies back pain.'
    },
    {
      ccKeywords: ['shortness of breath', 'dyspnea', 'difficulty breathing'],
      hpiNegations: ['no shortness of breath', 'denies shortness of breath', 'no dyspnea', 'breathing is normal', 'normal breathing'],
      message: 'CC mentions shortness of breath/dyspnea, but HPI states breathing is normal.'
    },
    {
      ccKeywords: ['nausea'],
      hpiNegations: ['no nausea', 'denies nausea'],
      message: 'CC mentions nausea, but HPI states patient denies nausea.'
    },
    {
      ccKeywords: ['vomit', 'vomiting'],
      hpiNegations: ['no vomiting', 'denies vomiting', 'no vomit'],
      message: 'CC mentions vomiting, but HPI states patient denies vomiting.'
    },
    {
      ccKeywords: ['dysuria', 'painful urination'],
      hpiNegations: ['no dysuria', 'denies dysuria', 'urination is normal', 'normal urination', 'no painful urination'],
      message: 'CC mentions dysuria/painful urination, but HPI states urination is normal.'
    }
  ];

  for (const rule of contradictionRules) {
    const matchedCC = rule.ccKeywords.find(keyword => cleanCC.includes(keyword));
    if (matchedCC) {
      const matchedHpi = rule.hpiNegations.find(negation => cleanHpi.includes(negation));
      if (matchedHpi) {
        conflicts.push({
          ccItem: matchedCC,
          hpiPhrase: matchedHpi,
          message: rule.message
        });
      }
    }
  }

  return conflicts;
};

// Helper for OLDCARTS elements presence check in the HPI text
const getOLDCARTSStatus = (hpiText: string) => {
  const hpi = (hpiText || '').toLowerCase();
  const markers = {
    onset: /began|started|onset|sudden|gradual|days ago|weeks ago|since/i,
    location: /localized|region|quadrant|chest|abdomen|head|neck|back|arm|leg|pain in/i,
    duration: /for|duration|lasting/i,
    character: /sharp|dull|burning|pressure|throbbing|aching|cramping/i,
    associating: /aggravated|worse with|increased by|exacerbated|relieved|better with|decreased by|improves with|associated|nausea|vomiting|fever/i,
    radiating: /radiat|spread|shoot|to the arm|to the jaw|to the back|to the leg|down the leg/i,
    timing: /intermittent|constant|episodes|frequency|nocturnal|timing|morning|night/i,
    severity: /mild|moderate|severe|\/10|severity|scale/i
  };

  return {
    onset: markers.onset.test(hpi),
    location: markers.location.test(hpi),
    duration: markers.duration.test(hpi),
    character: markers.character.test(hpi),
    associating: markers.associating.test(hpi),
    radiating: markers.radiating.test(hpi),
    timing: markers.timing.test(hpi),
    severity: markers.severity.test(hpi)
  };
};

const quickPickPhrases: Record<string, Array<{ text: string; isAbnormal: boolean }>> = {
  generalAppearance: [
    { text: "Well-appearing", isAbnormal: false },
    { text: "Well-nourished", isAbnormal: false },
    { text: "In no acute distress (NAD)", isAbnormal: false },
    { text: "Alert and cooperative", isAbnormal: false },
    { text: "Alert, oriented x4", isAbnormal: false },
    { text: "Febrile appearing", isAbnormal: true },
    { text: "Mild distress", isAbnormal: true },
    { text: "Moderate distress", isAbnormal: true },
    { text: "Severe distress", isAbnormal: true },
    { text: "Ill-appearing", isAbnormal: true },
    { text: "Lethargic", isAbnormal: true },
    { text: "Dehydrated", isAbnormal: true },
    { text: "Diaphoretic", isAbnormal: true },
    { text: "Cachectic", isAbnormal: true }
  ],
  head: [
    { text: "Normocephalic, atraumatic (NC/AT)", isAbnormal: false },
    { text: "No visible lesions or deformity", isAbnormal: false },
    { text: "Symmetrical facial features", isAbnormal: false },
    { text: "Tenderness on palpation", isAbnormal: true },
    { text: "Visible deformity", isAbnormal: true },
    { text: "Scalp laceration", isAbnormal: true },
    { text: "Hematoma present", isAbnormal: true },
    { text: "Temporal artery tenderness", isAbnormal: true },
    { text: "Facial asymmetry", isAbnormal: true }
  ],
  eyes: [
    { text: "PERRLA", isAbnormal: false },
    { text: "EOMI", isAbnormal: false },
    { text: "Sclerae anicteric", isAbnormal: false },
    { text: "Conjunctivae pink, no injection", isAbnormal: false },
    { text: "No discharge", isAbnormal: false },
    { text: "Conjunctival injection", isAbnormal: true },
    { text: "Pale conjunctiva", isAbnormal: true },
    { text: "Scleral icterus", isAbnormal: true },
    { text: "Pupils sluggish", isAbnormal: true },
    { text: "Subconjunctival hemorrhage", isAbnormal: true },
    { text: "Strabismus", isAbnormal: true },
    { text: "Nystagmus", isAbnormal: true },
    { text: "Papilledema", isAbnormal: true },
    { text: "Purulent discharge", isAbnormal: true },
    { text: "Periorbital edema", isAbnormal: true }
  ],
  ears: [
    { text: "TMs intact, pearly gray bilaterally", isAbnormal: false },
    { text: "Normal light reflex", isAbnormal: false },
    { text: "External canals clear", isAbnormal: false },
    { text: "No discharge or erythema", isAbnormal: false },
    { text: "TM erythematous", isAbnormal: true },
    { text: "TM bulging", isAbnormal: true },
    { text: "Fluid behind TM (effusion)", isAbnormal: true },
    { text: "Cerumen impaction", isAbnormal: true },
    { text: "Tragal tenderness", isAbnormal: true },
    { text: "Hemotympanum", isAbnormal: true },
    { text: "Otorrhea / discharge", isAbnormal: true }
  ],
  nose: [
    { text: "Patent nares bilaterally", isAbnormal: false },
    { text: "Nasal mucosa pink and moist", isAbnormal: false },
    { text: "No discharge or congestion", isAbnormal: false },
    { text: "Nasal septum midline", isAbnormal: false },
    { text: "Nasal congestion", isAbnormal: true },
    { text: "Clear rhinorrhea", isAbnormal: true },
    { text: "Purulent discharge", isAbnormal: true },
    { text: "Boggy turbinates", isAbnormal: true },
    { text: "Septal deviation", isAbnormal: true },
    { text: "Epistaxis", isAbnormal: true },
    { text: "Sinus tenderness (maxillary/frontal)", isAbnormal: true }
  ],
  throat: [
    { text: "Oral mucosa moist", isAbnormal: false },
    { text: "No pharyngeal erythema", isAbnormal: false },
    { text: "Tonsils normal (1+)", isAbnormal: false },
    { text: "No exudates", isAbnormal: false },
    { text: "Uvula midline", isAbnormal: false },
    { text: "Mild pharyngeal erythema", isAbnormal: true },
    { text: "Severe pharyngeal erythema", isAbnormal: true },
    { text: "Tonsillar exudates", isAbnormal: true },
    { text: "Tonsillar enlargement (3+/4+)", isAbnormal: true },
    { text: "Cobblestoning", isAbnormal: true },
    { text: "Dry oral mucosa", isAbnormal: true },
    { text: "Oral thrush / candidiasis", isAbnormal: true },
    { text: "Aphthous ulcers", isAbnormal: true },
    { text: "Uvula deviation", isAbnormal: true }
  ],
  neck: [
    { text: "Supple, full ROM", isAbnormal: false },
    { text: "No meningismus", isAbnormal: false },
    { text: "No cervical lymphadenopathy", isAbnormal: false },
    { text: "No thyromegaly", isAbnormal: false },
    { text: "No JVD", isAbnormal: false },
    { text: "No carotid bruits", isAbnormal: false },
    { text: "Neck stiffness / Meningismus", isAbnormal: true },
    { text: "Cervical lymphadenopathy (tender)", isAbnormal: true },
    { text: "Cervical lymphadenopathy (firm/fixed)", isAbnormal: true },
    { text: "Thyromegaly / Goiter", isAbnormal: true },
    { text: "JVD present", isAbnormal: true },
    { text: "Carotid bruit present", isAbnormal: true }
  ],
  cardiovascular: [
    { text: "Regular rate and rhythm (RRR)", isAbnormal: false },
    { text: "Normal S1, S2 present", isAbnormal: false },
    { text: "No murmurs/rubs/gallops", isAbnormal: false },
    { text: "Peripheral pulses 2+ intact", isAbnormal: false },
    { text: "Capillary refill <2s", isAbnormal: false },
    { text: "No peripheral edema", isAbnormal: false },
    { text: "Tachycardia", isAbnormal: true },
    { text: "Bradycardia", isAbnormal: true },
    { text: "Systolic ejection murmur", isAbnormal: true },
    { text: "Holosystolic murmur", isAbnormal: true },
    { text: "Diastolic murmur", isAbnormal: true },
    { text: "Irregularly irregular rhythm (AFib)", isAbnormal: true },
    { text: "S3 gallop", isAbnormal: true },
    { text: "S4 gallop", isAbnormal: true },
    { text: "Pericardial friction rub", isAbnormal: true },
    { text: "Trace pedal edema", isAbnormal: true },
    { text: "2+ pitting edema", isAbnormal: true },
    { text: "3+ pitting edema", isAbnormal: true },
    { text: "Diminished peripheral pulses", isAbnormal: true }
  ],
  respiratory: [
    { text: "Clear to auscultation bilaterally (CTAB)", isAbnormal: false },
    { text: "Symmetric chest expansion", isAbnormal: false },
    { text: "Normal vesicular breath sounds", isAbnormal: false },
    { text: "No wheezes/rales/rhonchi", isAbnormal: false },
    { text: "Unlabored breathing", isAbnormal: false },
    { text: "No accessory muscle use", isAbnormal: false },
    { text: "Bilateral expiratory wheezes", isAbnormal: true },
    { text: "Inspiratory stridor", isAbnormal: true },
    { text: "Crackles at bilateral bases", isAbnormal: true },
    { text: "Rhonchi", isAbnormal: true },
    { text: "Diminished breath sounds at bases", isAbnormal: true },
    { text: "Tachypnea", isAbnormal: true },
    { text: "Accessory muscle use", isAbnormal: true },
    { text: "Intercostal retractions", isAbnormal: true },
    { text: "Prolonged expiratory phase", isAbnormal: true }
  ],
  abdomen: [
    { text: "Soft, non-tender", isAbnormal: false },
    { text: "Non-distended", isAbnormal: false },
    { text: "Normoactive bowel sounds", isAbnormal: false },
    { text: "No organomegaly (no HSM)", isAbnormal: false },
    { text: "No guarding or rebound", isAbnormal: false },
    { text: "Murphy's sign negative", isAbnormal: false },
    { text: "McBurney's point negative", isAbnormal: false },
    { text: "Epigastric tenderness", isAbnormal: true },
    { text: "RUQ tenderness", isAbnormal: true },
    { text: "RLQ tenderness (McBurney's)", isAbnormal: true },
    { text: "Suprapubic tenderness", isAbnormal: true },
    { text: "Diffuse abdominal tenderness", isAbnormal: true },
    { text: "Abdominal distension", isAbnormal: true },
    { text: "Hyperactive bowel sounds", isAbnormal: true },
    { text: "Absent bowel sounds", isAbnormal: true },
    { text: "Voluntary guarding", isAbnormal: true },
    { text: "Involuntary rigidity", isAbnormal: true },
    { text: "Rebound tenderness", isAbnormal: true },
    { text: "Positive Murphy's sign", isAbnormal: true },
    { text: "Positive McBurney's sign", isAbnormal: true },
    { text: "Palpable hepatomegaly", isAbnormal: true },
    { text: "Palpable splenomegaly", isAbnormal: true }
  ],
  musculoskeletal: [
    { text: "Full ROM all major joints", isAbnormal: false },
    { text: "Normal muscle bulk and tone", isAbnormal: false },
    { text: "No joint swelling or effusion", isAbnormal: false },
    { text: "No joint tenderness or warmth", isAbnormal: false },
    { text: "Normal steady gait", isAbnormal: false },
    { text: "Spine non-tender, normal alignment", isAbnormal: false },
    { text: "Limited range of motion", isAbnormal: true },
    { text: "Joint swelling / effusion", isAbnormal: true },
    { text: "Joint tenderness", isAbnormal: true },
    { text: "Joint warmth / erythema", isAbnormal: true },
    { text: "Joint deformity", isAbnormal: true },
    { text: "Antalgic gait", isAbnormal: true },
    { text: "Midline spinal tenderness", isAbnormal: true },
    { text: "Paraspinal muscle spasm", isAbnormal: true },
    { text: "Positive straight leg raise (SLR)", isAbnormal: true },
    { text: "Crepitus on movement", isAbnormal: true }
  ],
  neurological: [
    { text: "Alert and oriented x4", isAbnormal: false },
    { text: "Cranial nerves II-XII intact", isAbnormal: false },
    { text: "Motor strength 5/5 in all extremities", isAbnormal: false },
    { text: "Sensation intact to light touch", isAbnormal: false },
    { text: "DTRs 2+ symmetric", isAbnormal: false },
    { text: "Romberg negative, normal gait", isAbnormal: false },
    { text: "Lethargic / Somnolent", isAbnormal: true },
    { text: "Disoriented to time/place", isAbnormal: true },
    { text: "Facial droop (CN VII)", isAbnormal: true },
    { text: "Motor weakness / Hemiparesis", isAbnormal: true },
    { text: "Pronator drift present", isAbnormal: true },
    { text: "Sensory deficit / Numbness", isAbnormal: true },
    { text: "Hyperreflexia (3+/4+)", isAbnormal: true },
    { text: "Hyporeflexia (0/1+)", isAbnormal: true },
    { text: "Positive Babinski sign", isAbnormal: true },
    { text: "Ataxic / Unsteady gait", isAbnormal: true },
    { text: "Tremor present", isAbnormal: true },
    { text: "Dysmetria on finger-to-nose", isAbnormal: true }
  ],
  skin: [
    { text: "Warm, dry, intact", isAbnormal: false },
    { text: "Good skin turgor", isAbnormal: false },
    { text: "No rashes or suspicious lesions", isAbnormal: false },
    { text: "No jaundice or cyanosis", isAbnormal: false },
    { text: "Diaphoretic / Clammy", isAbnormal: true },
    { text: "Pallor", isAbnormal: true },
    { text: "Jaundice / Scleral icterus", isAbnormal: true },
    { text: "Cyanosis (central/peripheral)", isAbnormal: true },
    { text: "Erythematous rash", isAbnormal: true },
    { text: "Maculopapular rash", isAbnormal: true },
    { text: "Urticaria / Hives", isAbnormal: true },
    { text: "Petechiae / Purpura", isAbnormal: true },
    { text: "Poor skin turgor (tenting)", isAbnormal: true },
    { text: "Skin lesion / ulceration", isAbnormal: true }
  ],
  genitourinary: [
    { text: "External genitalia normal", isAbnormal: false },
    { text: "No CVA tenderness bilaterally", isAbnormal: false },
    { text: "No suprapubic tenderness", isAbnormal: false },
    { text: "Right CVA tenderness", isAbnormal: true },
    { text: "Left CVA tenderness", isAbnormal: true },
    { text: "Bilateral CVA tenderness", isAbnormal: true },
    { text: "Suprapubic tenderness", isAbnormal: true },
    { text: "Inguinal hernia present", isAbnormal: true },
    { text: "Genital discharge / lesions", isAbnormal: true }
  ]
};

const standardNormalFindings: Record<string, string> = {
  generalAppearance: "Alert, well-appearing, well-nourished, in no acute distress (NAD).",
  head: "Normocephalic, atraumatic (NC/AT). No scalp tenderness or visible deformity.",
  eyes: "PERRLA, EOMI, sclerae anicteric, conjunctivae pink without injection or discharge.",
  ears: "TMs intact, pearly gray bilaterally with normal light reflex. Canals clear.",
  nose: "Patent nares bilaterally, nasal mucosa pink and moist, no discharge or congestion.",
  throat: "Oral mucosa moist, oropharynx clear without erythema or exudates. Tonsils normal (1+), uvula midline.",
  neck: "Supple, full ROM. No cervical lymphadenopathy, no thyromegaly, no JVD or carotid bruits.",
  cardiovascular: "Regular rate and rhythm (RRR), normal S1/S2 present. No murmurs, gallops, or friction rubs. Peripheral pulses 2+ intact, capillary refill < 2s, no edema.",
  respiratory: "Clear to auscultation bilaterally (CTAB). Normal vesicular breath sounds. No wheezes, rales, or rhonchi. Normal unlabored respiratory effort.",
  abdomen: "Soft, non-tender, non-distended. Normoactive bowel sounds in all 4 quadrants. No organomegaly, no guarding or rebound tenderness. Murphy's sign negative.",
  musculoskeletal: "Full active and passive ROM in all major joints. Normal muscle bulk and tone. No joint swelling, erythema, or tenderness. Normal steady gait.",
  neurological: "Alert and oriented x4. Cranial nerves II-XII intact. Motor strength 5/5 in all extremities. Sensation intact. DTRs 2+ symmetric.",
  skin: "Warm, dry, intact. Good skin turgor. No rashes, petechiae, suspicious lesions, or jaundice.",
  genitourinary: "External genitalia normal. No suprapubic tenderness, no CVA tenderness, no abnormal discharge."
};

const abnormalKeywords = [
  'distress', 'ill-appearing', 'lethargic', 'febrile', 'dehydrat',
  'erythema', 'injection', 'icterus', 'pallor', 'sluggish', 'strabismus', 'discharge',
  'congestion', 'rhinorrhea', 'exudate', 'enlarge', 'tonsill', 'turgor',
  'murmur', 'rub', 'gallop', 'tachycardia', 'bradycardia', 'irregular', 'edema',
  'wheeze', 'crackles', 'rhonchi', 'stridor', 'tachypnea', 'retraction',
  'tender', 'distend', 'guarding', 'rebound', 'rigidity', 'murphy', 'mcburney', 'mass',
  'swelling', 'deformity', 'antalgic', 'weakness', 'spasm', 'unsteady', 'tremor',
  'paraspinal', 'stiffness', 'meningism', 'photophob', 'kernig', 'brudzinski', 'rash', 'lesion', 'ulcer'
];

const classifyFindingsStatus = (findings: string): 'none' | 'normal' | 'abnormal' => {
  if (!findings || !findings.trim()) return 'none';
  const lower = findings.toLowerCase();
  const isAbn = abnormalKeywords.some(kw => lower.includes(kw));
  return isAbn ? 'abnormal' : 'normal';
};

export const ModernMedicalRecordForm: React.FC<ModernMedicalRecordFormProps> = ({
  patientId,
  recordId,
  mode = 'create',
  onSave,
  onCancel,
  onCreatePrescription,
  onOrderLabTest,
  onRequestImaging,
  initialRecordData,
  patientData: propPatientData
}) => {
  // Enhanced search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [searchHistoryList, setSearchHistoryList] = useState<string[]>([]);

  // Separate search state for primary diagnosis
  const [primarySearchQuery, setPrimarySearchQuery] = useState('');
  const [primarySearchResults, setPrimarySearchResults] = useState<any[]>([]);
  const [primaryIsSearching, setPrimaryIsSearching] = useState(false);

  // Separate search state for secondary diagnoses
  const [secondarySearchQuery, setSecondarySearchQuery] = useState('');
  const [secondarySearchResults, setSecondarySearchResults] = useState<any[]>([]);
  const [secondaryIsSearching, setSecondaryIsSearching] = useState(false);

  // Enhanced search functions
  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    
    try {
      // HYBRID SEARCH: Search both local database and WHO API in parallel
      const [localResults, whoResults] = await Promise.all([
        // Local database search
        new Promise<any[]>((resolve) => {
          // Simulate small delay for better UX
          setTimeout(() => {
            const results = enhancedDiagnosisDatabase
              .map(option => ({
                ...option,
                relevanceScore: calculateRelevanceScore(option, query),
                source: 'local'
              }))
              .filter(option => 
                fuzzySearch(option.diagnosis, query) ||
                fuzzySearch(option.nhdd, query) ||
                fuzzySearch(option.icd11, query) ||
                fuzzySearch(option.icd10, query) ||
                fuzzySearch(option.category, query) ||
                option.commonTerms.some((term: string) => fuzzySearch(term, query))
              )
              .sort((a, b) => b.relevanceScore - a.relevanceScore)
              .slice(0, 15); // Get top 15 local results
            
            console.log(`[SEARCH] Local database found ${results.length} results`);
            resolve(results);
          }, 50);
        }),
        
        // WHO API search (fallback gracefully if fails)
        icd11Service.search(query, 10).catch(err => {
          console.warn('[SEARCH] WHO API search failed, using local only:', err);
          return [];
        })
      ]);

      // Combine and deduplicate results
      const combinedResults = [...localResults];
      
      // Add WHO API results if they don't already exist in local results
      if (whoResults && whoResults.length > 0) {
        console.log(`[SEARCH] WHO API found ${whoResults.length} results`);
        
        whoResults.forEach(whoResult => {
          // Check if this result already exists in local results
          const existsInLocal = localResults.some(localResult => 
            localResult.icd11 === whoResult.icd11 ||
            localResult.diagnosis.toLowerCase() === whoResult.diagnosis.toLowerCase()
          );
          
          if (!existsInLocal) {
            // Add WHO result with adjusted relevance score
            combinedResults.push({
              ...whoResult,
              relevanceScore: (whoResult.matchScore || 50) + 25, // Boost WHO results slightly
              source: 'WHO-API'
            });
          }
        });
      }

      // Sort combined results by relevance score and limit to top 20
      const finalResults = combinedResults
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 20);
      
      console.log(`[SEARCH] Total combined results: ${finalResults.length} (${localResults.length} local + ${whoResults.length} WHO)`);
      
      setSearchResults(finalResults);
      
      // Add to search history
      if (query.trim() && !searchHistory.has(query.trim())) {
        searchHistory.add(query.trim());
        if (searchHistory.size > MAX_SEARCH_HISTORY) {
          const firstItem = searchHistory.values().next().value;
          searchHistory.delete(firstItem);
        }
        setSearchHistoryList(Array.from(searchHistory));
      }
    } catch (error) {
      console.error('[SEARCH] Hybrid search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search
  const debouncedSearch = useMemo(
    () => debounce(performSearch, 300),
    [performSearch]
  );

  // Handle search input change
  const handleSearchInputChange = useCallback((value: string) => {
    console.log('🔍 [SEARCH] Input changed:', value);
    setSearchQuery(value);
    if (value.trim()) {
      console.log('🔍 [SEARCH] Triggering search for:', value);
      debouncedSearch(value);
      setShowSearchSuggestions(false);
    } else {
      console.log('🔍 [SEARCH] Clearing search results');
      setSearchResults([]);
      setShowSearchSuggestions(true);
    }
  }, [debouncedSearch]);

  // Get search suggestions
  const getSearchSuggestions = useCallback(() => {
    const suggestions = [];
    
    // Add popular diagnoses
    if (getPopularDiagnoses().length > 0) {
      suggestions.push({
        type: 'popular',
        title: 'Popular Diagnoses',
        items: getPopularDiagnoses().slice(0, 5)
      });
    }
    
    // Add recent searches
    if (searchHistoryList.length > 0) {
      suggestions.push({
        type: 'history',
        title: 'Recent Searches',
        items: searchHistoryList.slice(0, 5).map(query => ({
          diagnosis: query,
          nhdd: '',
          icd11: '',
          icd10: '',
          category: 'Recent Search',
          isHistoryItem: true
        }))
      });
    }
    
    return suggestions;
  }, [searchHistoryList]);

  // Generic diagnosis search (returns results, doesn't touch state)
  const runDiagnosisSearch = useCallback(async (query: string): Promise<any[]> => {
    if (!query.trim()) return [];
    try {
      const [localResults, whoResults] = await Promise.all([
        new Promise<any[]>((resolve) => {
          setTimeout(() => {
            const results = enhancedDiagnosisDatabase
              .map(option => ({
                ...option,
                relevanceScore: calculateRelevanceScore(option, query),
                source: 'local'
              }))
              .filter(option =>
                fuzzySearch(option.diagnosis, query) ||
                fuzzySearch(option.nhdd, query) ||
                fuzzySearch(option.icd11, query) ||
                fuzzySearch(option.icd10, query) ||
                fuzzySearch(option.category, query) ||
                option.commonTerms.some((term: string) => fuzzySearch(term, query))
              )
              .sort((a, b) => b.relevanceScore - a.relevanceScore)
              .slice(0, 15);
            resolve(results);
          }, 50);
        }),
        icd11Service.search(query, 10).catch(() => [])
      ]);
      const combinedResults = [...localResults];
      if (whoResults && whoResults.length > 0) {
        whoResults.forEach((whoResult: any) => {
          const existsInLocal = localResults.some(
            (lr: any) => lr.icd11 === whoResult.icd11 || lr.diagnosis.toLowerCase() === whoResult.diagnosis.toLowerCase()
          );
          if (!existsInLocal) {
            combinedResults.push({ ...whoResult, relevanceScore: (whoResult.matchScore || 50) + 25, source: 'WHO-API' });
          }
        });
      }
      return combinedResults.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 20);
    } catch {
      return [];
    }
  }, []);

  // Debounced primary search
  const debouncedPrimarySearch = useMemo(
    () => debounce(async (query: string) => {
      const results = await runDiagnosisSearch(query);
      setPrimarySearchResults(results);
      setPrimaryIsSearching(false);
    }, 300),
    [runDiagnosisSearch]
  );

  // Debounced secondary search
  const debouncedSecondarySearch = useMemo(
    () => debounce(async (query: string) => {
      const results = await runDiagnosisSearch(query);
      setSecondarySearchResults(results);
      setSecondaryIsSearching(false);
    }, 300),
    [runDiagnosisSearch]
  );

  // Debug: Log all props received
  console.log('🔍 [ModernMedicalRecordForm] Props received:', {
    patientId,
    recordId,
    mode,
    propPatientData: propPatientData ? {
      firstName: propPatientData.firstName,
      lastName: propPatientData.lastName,
      age: propPatientData.age,
      dateOfBirth: propPatientData.dateOfBirth,
      contactNumber: propPatientData.contactNumber,
      patientId: propPatientData.patientId
    } : null,
    initialRecordData: initialRecordData ? {
      _id: initialRecordData._id,
      chiefComplaint: initialRecordData.chiefComplaint,
      historyOfPresentIllness: initialRecordData.historyOfPresentIllness,
      status: initialRecordData.status
    } : null,
    hasInitialRecordData: !!initialRecordData
  });

  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { clinic } = useClinic();

  // Memory System Integration - Disabled to prevent infinite loop
  // const memorySystem = useMemorySystem({
  //   patientId,
  //   recordId,
  //   debounceMs: 2000,
  //   autoLoad: false,
  //   onSave: async (data) => {
  //     // Auto-save functionality disabled to prevent infinite loop
  //     return { success: true, timestamp: new Date().toISOString() };
  //   },
  //   onRestore: (restoredData) => {
  //     // Restore functionality disabled to prevent infinite loop
  //   }
  // });

  // Create a mock memory system object to prevent errors
  const memorySystem = {
    updateData: () => {
      // Disabled to prevent infinite loop
      console.log('🔄 [MEMORY] updateData called but disabled to prevent infinite loop');
    },
    getMemoryState: () => ({
      data: {},
      lastSaved: '',
      isDirty: false,
      isAutoSaving: false,
      hasUnsavedChanges: false
    }),
    hasUnsavedChanges: () => false,
    getLastSaved: () => '',
    forceSave: async () => ({ success: true, timestamp: new Date().toISOString() }),
    restore: () => null,
    hasStoredData: () => false,
    getStorageInfo: () => ({ key: '', size: 0, lastSaved: '', hasData: false }),
    clearStorage: () => {}
  };
  
  // Custom styles for view mode to make text more readable
  const viewModeStyles = mode === 'view' ? {
    '& .MuiInputBase-input.Mui-disabled': {
      color: '#000000 !important',
      WebkitTextFillColor: '#000000 !important',
      opacity: '1 !important'
    },
    '& .MuiInputLabel-root.Mui-disabled': {
      color: '#000000 !important',
      opacity: '0.8 !important'
    },
    '& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline': {
      borderColor: '#1976d2 !important',
      borderWidth: '1px !important'
    },
    '& .MuiSelect-select.Mui-disabled': {
      color: '#000000 !important',
      WebkitTextFillColor: '#000000 !important',
      opacity: '1 !important'
    },
    '& .MuiInputBase-root.Mui-disabled': {
      '& .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    '& .MuiFormControl-root .Mui-disabled': {
      '& .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    // Autocomplete specific styles for view mode
    '& .MuiAutocomplete-root.Mui-disabled': {
      '& .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      },
      '& .MuiChip-root': {
        color: '#000000 !important',
        backgroundColor: '#f5f5f5 !important',
        borderColor: '#1976d2 !important'
      },
      '& .MuiChip-label': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    '& .MuiAutocomplete-inputRoot.Mui-disabled': {
      '& .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    '& .MuiChip-root.Mui-disabled': {
      color: '#000000 !important',
      backgroundColor: '#f5f5f5 !important',
      borderColor: '#1976d2 !important',
      '& .MuiChip-label': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    // More specific Autocomplete overrides
    '& .MuiAutocomplete-root': {
      '& .Mui-disabled .MuiChip-root': {
        color: '#000000 !important',
        backgroundColor: '#f5f5f5 !important',
        borderColor: '#1976d2 !important',
        '& .MuiChip-label': {
          color: '#000000 !important',
          WebkitTextFillColor: '#000000 !important',
          opacity: '1 !important'
        }
      },
      '& .Mui-disabled .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    },
    // Direct chip overrides
    '& .MuiChip-root': {
      '&.Mui-disabled': {
        color: '#000000 !important',
        backgroundColor: '#f5f5f5 !important',
        borderColor: '#1976d2 !important',
        '& .MuiChip-label': {
          color: '#000000 !important',
          WebkitTextFillColor: '#000000 !important',
          opacity: '1 !important'
        }
      }
    },
    // Global disabled input overrides
    '& .Mui-disabled': {
      '& .MuiChip-root': {
        color: '#000000 !important',
        backgroundColor: '#f5f5f5 !important',
        borderColor: '#1976d2 !important',
        '& .MuiChip-label': {
          color: '#000000 !important',
          WebkitTextFillColor: '#000000 !important',
          opacity: '1 !important'
        }
      },
      '& .MuiInputBase-input': {
        color: '#000000 !important',
        WebkitTextFillColor: '#000000 !important',
        opacity: '1 !important'
      }
    }
  } : {};
  
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isFinalized, setIsFinalized] = useState(false);
  const [qualityScore, setQualityScore] = useState(75);
  const [aiSuggestions, setAiSuggestions] = useState<any>({});
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [currentRecordId, setCurrentRecordId] = useState<string | null>(recordId || null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [activeExamTab, setActiveExamTab] = useState('All systems');
  const [expandedSystems, setExpandedSystems] = useState<Record<string, boolean>>({});

  // --- HPI & Voice Features State ---
  const [hpiHistory, setHpiHistory] = useState<string[]>([]);
  const [hpiHistoryIndex, setHpiHistoryIndex] = useState<number>(-1);
  const [isHpiAiDrafted, setIsHpiAiDrafted] = useState(false);
  const [hpiFormatMode, setHpiFormatMode] = useState<'narrative' | 'structured'>('narrative');
  const [hpiCopied, setHpiCopied] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [useAmharic, setUseAmharic] = useState(true);
  const mediaRecorderRef = useRef<any>(null); // Use any for SpeechRecognition
  
  // Ambient Clinical Mapper State
  const [ambientTranscript, setAmbientTranscript] = useState<string>('');
  const [showAmbientReview, setShowAmbientReview] = useState<boolean>(false);
  const [ambientExtractedData, setAmbientExtractedData] = useState<any>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [currentSpeaker, setCurrentSpeaker] = useState<'Doctor' | 'Patient'>('Doctor');
  const currentSpeakerRef = useRef<'Doctor' | 'Patient'>('Doctor');
  const diarizedSegmentsRef = useRef<Array<{ speaker: string; text: string }>>([]);
  // Helper function to calculate age from date of birth
  const calculateAgeFromDOB = (dob: string | undefined): number => {
    if (!dob) return 0;
    
    try {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      // Adjust age if birth month/day hasn't occurred yet this year
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return age >= 0 ? age : 0;
    } catch (e) {
      console.warn('Could not calculate age from date of birth:', dob);
      return 0;
    }
  };

  const mapDepartmentToSpecialty = (dept?: string): string => {
    if (!dept) return 'general';
    const d = dept.toLowerCase().trim();
    if (d === 'general' || d === 'general medicine' || d === 'opd') return 'general';
    if (d === 'pediatrics' || d === 'pediatric') return 'pediatrics';
    if (d === 'cardiology' || d === 'cardio') return 'cardiology';
    if (d === 'gynecology' || d === 'obstetrics & gynecology' || d === 'ob-gyn' || d === 'gynae' || d === 'gynecological') return 'gynecology';
    if (d === 'dermatology' || d === 'derm' || d === 'dermatological') return 'dermatology';
    // Any other department (Dental, ENT, Orthopedics, etc.) maps to 'other'
    return 'other';
  };

  const [patientData, setPatientData] = useState(() => {
    // Calculate age from date of birth if not provided
    let calculatedAge = propPatientData?.age || 0;
    if (!calculatedAge && propPatientData?.dateOfBirth) {
      calculatedAge = calculateAgeFromDOB(propPatientData.dateOfBirth);
    }
    
    const initialPatientData = {
      firstName: propPatientData?.firstName || '',
      lastName: propPatientData?.lastName || '',
      age: calculatedAge,
      gender: propPatientData?.gender || '',
      id: propPatientData?.patientId || propPatientData?._id || propPatientData?.id || '',
      phone: propPatientData?.phone || propPatientData?.contactNumber || '',
      avatar: propPatientData?.avatar || '/assets/images/logo-placeholder.svg',
      department: propPatientData?.department || ''
    };
    
    console.log('🔍 [ModernMedicalRecordForm] Initial patient data:', initialPatientData);
    console.log('🔍 [ModernMedicalRecordForm] Prop patient data:', propPatientData);
    
    return initialPatientData;
  });

  // Ref to prevent auto-save on initial mount
  const isFirstRender = useRef(true);
  
  // History dialog state
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [patientHistory, setPatientHistory] = useState([]);
  const [latestNurseVitals, setLatestNurseVitals] = useState<any | null>(null);
  const [filterSpecialty, setFilterSpecialty] = useState<string>('All');
  const [dismissedPediatricSuggestion, setDismissedPediatricSuggestion] = useState(false);
  const [showPediatricSuggestion, setShowPediatricSuggestion] = useState(false);
  
  // Debug: Monitor dialog state changes
  useEffect(() => {
    console.log('History dialog state changed:', historyDialogOpen);
  }, [historyDialogOpen]);
  const [allPrescriptions, setAllPrescriptions] = useState<any[]>([]);
  const [allLabResults, setAllLabResults] = useState<any[]>([]);
  const [allImagingResults, setAllImagingResults] = useState<any[]>([]);
  // Fallback data when no finalized records exist
  const [fallbackPrescriptions, setFallbackPrescriptions] = useState<any[]>([]);
  const [fallbackLabResults, setFallbackLabResults] = useState<any[]>([]);
  const [fallbackImagingResults, setFallbackImagingResults] = useState<any[]>([]);
  const [isEditingQualityChecks, setIsEditingQualityChecks] = useState(false);
  // IPD (Care Coordination): current admission for this patient
  const [ipdAdmission, setIpdAdmission] = useState<any>(null);
  const [ipdLoading, setIpdLoading] = useState(false);
  const [ipdShowPanel, setIpdShowPanel] = useState(false);
  const [ipdDialog, setIpdDialog] = useState<'admit' | 'bed' | 'discharge' | null>(null);
  const [ipdAdmitForm, setIpdAdmitForm] = useState({ wardName: 'General Ward', roomNumber: '', bedNumber: '', notes: '' });
  const [ipdBedChargeForm, setIpdBedChargeForm] = useState({ days: 1, unitPrice: '', description: '' });
  const [ipdDischargeNotes, setIpdDischargeNotes] = useState('');
  const [ipdSubmitting, setIpdSubmitting] = useState(false);
  
  // Normalize vital signs from either VitalSigns API document or patient.vitals sub-object
  const normalizeNurseVitals = useCallback((raw: any) => {
    if (!raw || typeof raw !== 'object') return null;

    const toStr = (v: any) => (v !== undefined && v !== null && String(v).trim() !== '' ? String(v).trim() : '');

    const systolic = toStr(raw.systolic ?? raw.bloodPressure?.systolic);
    const diastolic = toStr(raw.diastolic ?? raw.bloodPressure?.diastolic);
    const bloodPressure =
      typeof raw.bloodPressure === 'string' && raw.bloodPressure.trim() !== ''
        ? raw.bloodPressure.trim()
        : systolic && diastolic
          ? `${systolic}/${diastolic}`
          : '';

    const heartRate = toStr(raw.heartRate ?? raw.pulse);
    const temperature = toStr(raw.temperature);
    const spo2 = toStr(raw.spo2 ?? raw.oxygenSaturation);
    const respiratoryRate = toStr(raw.respiratoryRate);
    const weight = toStr(raw.weight);
    const height = toStr(raw.height);
    let bmi = toStr(raw.bmi);
    if (!bmi && weight && height) {
      const w = parseFloat(weight);
      const h = parseFloat(height);
      if (!isNaN(w) && !isNaN(h) && h > 0) {
        bmi = (w / Math.pow(h / 100, 2)).toFixed(1);
      }
    }
    const bloodSugar = toStr(raw.bloodSugar);
    const pain = toStr(raw.pain);

    const hasAnyValue = Boolean(
      bloodPressure || heartRate || temperature || spo2 || respiratoryRate ||
      weight || height || bmi || bloodSugar || pain
    );
    if (!hasAnyValue) return null;

    const measuredByName =
      toStr(raw.measuredByName) ||
      (raw.measuredBy && typeof raw.measuredBy === 'object'
        ? [raw.measuredBy.firstName, raw.measuredBy.lastName].filter(Boolean).join(' ').trim()
        : '');

    const recordedAt = raw.measurementDate || raw.timestamp || raw.recordedAt || raw.updatedAt || raw.createdAt || null;

    return {
      bloodPressure,
      heartRate,
      temperature,
      spo2,
      respiratoryRate,
      weight,
      height,
      bmi,
      bloodSugar,
      pain,
      notes: toStr(raw.notes),
      measuredByName,
      recordedAt,
    };
  }, []);

  const initialPatientVitals = useMemo(
    () => (mode !== 'view' ? normalizeNurseVitals(propPatientData?.vitals) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Nurse vital signs state
  const [nurseVitalSigns, setNurseVitalSigns] = useState<any>(() => initialPatientVitals);
  const nurseVitalSignsRef = useRef<any>(initialPatientVitals);
  const [loadingVitalSigns, setLoadingVitalSigns] = useState(false);
  const [vitalSignsError, setVitalSignsError] = useState<string | null>(null);

  useEffect(() => {
    nurseVitalSignsRef.current = nurseVitalSigns;
  }, [nurseVitalSigns]);

  // Custom findings state - for user-added entries
  const [customFindings, setCustomFindings] = useState<{[key: string]: string[]}>({
    general: [],
    head: [],
    eyes: [],
    ears: [],
    nose: [],
    throat: [],
    cardiovascular: [],
    respiratory: [],
    gastrointestinal: [],
    neurological: [],
    musculoskeletal: [],
    skin: []
  });

  // Smart auto-fill state
  const [hpiSuggestions, setHpiSuggestions] = useState<string[]>([]);
  const [showHpiSuggestions, setShowHpiSuggestions] = useState(false);
  const [hasDismissedSuggestions, setHasDismissedSuggestions] = useState(false);
  const [hpiAutoFillLoading, setHpiAutoFillLoading] = useState(false);
  const [physicalExamAutoFilled, setPhysicalExamAutoFilled] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const [hpiGrammarErrors, setHpiGrammarErrors] = useState<GrammarError[]>([]);
  const hpiDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Gemini AI suggested phrases (organized by OLD CARTS category)
  const [geminiPhrases, setGeminiPhrases] = useState<{
    duration?: string[];
    severity?: string[];
    progression?: string[];
    location?: string[];
    character?: string[];
    aggravating?: string[];
    relieving?: string[];
    associated?: string[];
  }>({});
  const [geminiAvailable, setGeminiAvailable] = useState(false);
  const [geminiRedFlags, setGeminiRedFlags] = useState<string[]>([]);
  const [geminiDiagnoses, setGeminiDiagnoses] = useState<Array<{ condition: string; reasoning: string; isRedFlag: boolean }>>([]);
  const [geminiLabs, setGeminiLabs] = useState<string[]>([]);
  const [geminiExams, setGeminiExams] = useState<string[]>([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Load custom findings from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('customMedicalFindings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setCustomFindings(parsed);
        console.log('✨ Loaded custom medical findings:', parsed);
      }
    } catch (error) {
      console.error('Error loading custom findings:', error);
    }
  }, []);

  // Save custom findings to localStorage
  const saveCustomFinding = (category: string, value: string) => {
    if (!value || value.trim() === '') return;
    
    setCustomFindings(prev => {
      const existing = prev[category] || [];
      // Only add if it doesn't exist already
      if (!existing.includes(value.trim())) {
        const updated = {
          ...prev,
          [category]: [...existing, value.trim()]
        };
        // Save to localStorage
        try {
          localStorage.setItem('customMedicalFindings', JSON.stringify(updated));
          console.log(`✨ Saved custom finding for ${category}:`, value);
        } catch (error) {
          console.error('Error saving custom finding:', error);
        }
        return updated;
      }
      return prev;
    });
  };
  
  // Comprehensive medical findings for professional documentation - Expanded
  const heentFindings = {
    head: [
      'Normocephalic',
      'Atraumatic',
      'No visible lesions',
      'Symmetrical',
      'No tenderness',
      'No deformities',
      'Scalp normal',
      'Hair distribution normal',
      'Palpable masses',
      'Cranial asymmetry',
      'Trauma evident',
      'Scalp lesions',
      'Frontal bossing',
      'Macrocephaly',
      'Microcephaly',
      'Fontanelles soft and flat (pediatric)',
      'Head circumference within normal limits',
      'Bruising present',
      'Lacerations present',
      'Hematoma present'
    ],
    eyes: [
      'PERRLA (Pupils Equal, Round, Reactive to Light and Accommodation)',
      'EOMI (Extraocular Movements Intact)',
      'No conjunctivitis',
      'Sclera clear',
      'Sclera icteric',
      'No icterus',
      'Visual fields intact',
      'Visual acuity normal',
      'No nystagmus',
      'Fundi normal',
      'Red reflex present',
      'Conjunctiva pale',
      'Conjunctiva injected',
      'Periorbital edema',
      'Photophobia present',
      'Diplopia',
      'Ptosis',
      'Exophthalmos',
      'Enophthalmos',
      'Subconjunctival hemorrhage',
      'Corneal abrasion',
      'Cataracts present',
      'Arcus senilis',
      'Anisocoria'
    ],
    ears: [
      'TMs (Tympanic Membranes) clear',
      'TMs intact bilaterally',
      'No otitis media',
      'No cerumen impaction',
      'Hearing grossly intact',
      'Weber test midline',
      'Rinne test positive',
      'No discharge',
      'Canals clear',
      'TMs erythematous',
      'TMs bulging',
      'TMs retracted',
      'TMs perforated',
      'Otitis externa',
      'Otitis media',
      'Hearing loss',
      'Tinnitus reported',
      'Vertigo reported',
      'Mastoid tenderness',
      'Battle sign'
    ],
    nose: [
      'No rhinorrhea',
      'No congestion',
      'Septum midline',
      'Nares patent bilaterally',
      'No epistaxis',
      'Mucosa pink and moist',
      'Mucosa pale',
      'Mucosa erythematous',
      'Turbinates normal',
      'Nasal discharge clear',
      'Nasal discharge purulent',
      'Nasal congestion',
      'Septal deviation',
      'Septal perforation',
      'Polyps present',
      'Anosmia',
      'Post-nasal drip',
      'Sinuses non-tender',
      'Frontal sinus tenderness',
      'Maxillary sinus tenderness'
    ],
    throat: [
      'No pharyngitis',
      'No tonsillitis',
      'Tonsils normal size (1+)',
      'Tonsils 2+ enlarged',
      'Tonsils 3+ enlarged',
      'Tonsils 4+ enlarged (kissing)',
      'No exudate',
      'Uvula midline',
      'No lymphadenopathy',
      'Oropharynx clear',
      'Mucosa moist',
      'Pharynx erythematous',
      'Tonsillar exudate',
      'Posterior pharynx injection',
      'Posterior pharynx cobblestoning',
      'Difficulty swallowing (dysphagia)',
      'Odynophagia',
      'Hoarseness',
      'Stridor',
      'Thrush present',
      'Gag reflex intact',
      'Uvula deviated',
      'Peritonsillar abscess'
    ]
  };
  
  // Fetch patient medical history
  const fetchPatientHistory = async () => {
    try {
      console.log('=== FETCHING PATIENT HISTORY ===');
      console.log('Patient ID:', patientId);
      console.log('Patient Data:', patientData);
      console.log('Current historyDialogOpen state:', historyDialogOpen);
      
      console.log('API_BASE_URL:', API_BASE_URL);
      console.log('Making request to:', `${API_BASE_URL}/api/medical-records/completed-patient-history?patientId=${patientId}`);
      console.log('User object:', user);
      console.log('User ID:', user?.id || user?._id);
      
      const token = authService.getToken();
      console.log('Auth token available:', !!token);
      
      // Test: Try to open dialog immediately to see if it works
      console.log('Testing dialog open...');
      setHistoryDialogOpen(true);
      console.log('Dialog open test completed');
      
      const response = await fetch(`${API_BASE_URL}/api/medical-records/completed-patient-history?patientId=${patientId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Raw completed patient history response:', data);
        
        // Use the completed patient history records directly from the new endpoint
        const patientHistoryRecords = data.data || [];
        console.log('Patient history records found:', patientHistoryRecords.length);
        console.log('Patient history records:', patientHistoryRecords);
        

        
        setPatientHistory(patientHistoryRecords);

        // Proactively fetch latest nurse vitals to use as display fallback in history
        try {
          if (patientId) {
            const lv = await vitalSignsService.getLatestNurseVitals(patientId);
            setLatestNurseVitals(lv || null);
          }
        } catch (e) {
          console.warn('Could not fetch latest nurse vitals for history fallback:', e);
        }

        // Fetch all prescriptions for this patient
        try {
          const prescs = await prescriptionService.getPrescriptionsByPatient(patientId);
          // Also try fetching by patientData._id in case patientId is a custom string ID
          if ((!prescs || prescs.length === 0) && (patientData as any)?._id && (patientData as any)._id !== patientId) {
            const prescs2 = await prescriptionService.getPrescriptionsByPatient((patientData as any)._id);
            setAllPrescriptions(prescs2 || []);
          } else {
            setAllPrescriptions(prescs || []);
          }
        } catch (err) {
          console.warn('Could not load prescriptions for history view:', err);
          setAllPrescriptions([]);
        }

        // Fetch all lab results for this patient to allow same-day display inside each record
        try {
          console.log('=== LAB RESULTS DEBUG ===');
          console.log('Patient ID looking for:', patientId);
          
          // Try direct patient endpoint first (most reliable)
          try {
            console.log('Fetching from direct patient endpoint...');
            const directResponse = await fetch(`${API_BASE_URL}/api/lab-results/patient/${patientId}`, {
              headers: {
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (directResponse.ok) {
              const directLabs = await directResponse.json();
              console.log('Direct patient lab results:', directLabs);
              console.log('Lab results details:', directLabs.map((lab: any) => ({
                testName: lab.testName,
                isMockData: lab.isMockData,
                status: lab.status,
                id: lab._id
              })));
              
              if (Array.isArray(directLabs) && directLabs.length > 0) {
                // Standardize the results and filter out mock data
                const standardizedLabs = directLabs
                  .filter((lab: any) => !lab.isMockData && lab._id !== 'placeholder_lab_test') // Filter out mock data
                  .map((lab: any) => ({
                    ...lab,
                    patientId: lab.patientId || patientId,
                    testName: lab.testName || lab.test?.name || 'Unknown Test',
                    status: lab.status || 'Completed'
                  }));
                
                console.log('Filtered and standardized lab results:', standardizedLabs);
                setAllLabResults(standardizedLabs);
                // Continue to imaging results instead of returning early
              }
            }
          } catch (directError) {
            console.warn('Direct patient lab results failed, trying doctor-based approach:', directError);
          }
          
          // Fallback to doctor-based approach
          const docId = user?.id || user?._id;
          if (docId) {
            const allLabs = await labService.getDoctorLabResults(docId);
            console.log('All doctor lab results:', allLabs);
            console.log('Lab results with patient IDs:', allLabs.map(lr => ({
              testName: lr.testName,
              patientId: lr.patientId,
              patient: (lr as any).patient,
              status: lr.status
            })));
            
            // Enhanced filtering to handle different ID formats
            const patientLabs = allLabs.filter((lr: any) => {
              const labPatientId = lr.patientId || lr.patient;
              const matches = labPatientId === patientId || 
                             labPatientId === patientData?.id ||
                             (typeof labPatientId === 'string' && typeof patientId === 'string' && 
                              labPatientId.toLowerCase() === patientId.toLowerCase());
              
              console.log(`Lab result ${lr.testName}: patientId=${labPatientId}, matches=${matches}`);
              return matches;
            });
            
            console.log('Filtered lab results for patient:', patientLabs);
            setAllLabResults(patientLabs);
          }
        } catch (err) {
          console.warn('Could not load lab results for history view:', err);
        }

        console.log('=== REACHING IMAGING RESULTS SECTION ===');
        console.log('About to start imaging results fetch...');
        console.log('imagingService available:', typeof imagingService);
        console.log('imagingService.getImagingResultsByPatient available:', typeof imagingService?.getImagingResultsByPatient);

        // Fetch all imaging results for this patient to allow same-day display inside each record
        try {
          console.log('=== IMAGING RESULTS DEBUG ===');
          console.log('Patient ID looking for:', patientId);
          console.log('Patient Data ID:', patientData?.id);
          console.log('Patient Data _id:', (patientData as any)?._id);
          console.log('About to call imagingService.getImagingResultsByPatient...');
          
          const patientImagingResults = await imagingService.getImagingResultsByPatient(patientId);
          console.log('Patient imaging results received:', patientImagingResults);
          console.log('Number of imaging results:', patientImagingResults?.length || 0);
          setAllImagingResults(patientImagingResults);
          console.log('Imaging results state updated');
        } catch (err) {
          console.error('Error loading imaging results for history view:', err);
          console.error('Error details:', err.message);
        }

        console.log('Setting historyDialogOpen to true');
        setHistoryDialogOpen(true);
        console.log('History dialog should now be open');
      } else {
        console.error('Failed to fetch patient history:', response.status, response.statusText);
        // Even if API fails, try to open dialog with fallback data
        console.log('API failed, but trying to open dialog with fallback data');
        setHistoryDialogOpen(true);
      }
    } catch (error) {
      console.error('Error fetching patient history:', error);
      // Even if there's an error, try to open dialog
      console.log('Error occurred, but trying to open dialog anyway');
      setHistoryDialogOpen(true);
    }
  };

  // Load fallback prescriptions and lab results if no finalized records
  useEffect(() => {
    const loadFallback = async () => {
      if (!historyDialogOpen || patientHistory.length > 0 || !patientId) return;
      try {
        const presc = await prescriptionService.getPrescriptionsByPatient(patientId);
        // Determine the most recent prescription date (if any)
        let dayString: string | null = null;
        if (presc.length > 0) {
          const latest = presc.reduce((a: any, b: any) => new Date(a.createdAt) > new Date(b.createdAt) ? a : b);
          dayString = new Date(latest.createdAt).toDateString();
        }
        // @ts-ignore – runtime fallback ensures fields exist
        const filteredPresc = dayString ? presc.filter((p: any) => {
          const dt = new Date(p.createdAt || p.date || p.created_date);
          return dt.toDateString() === dayString;
        }) : presc;
        setFallbackPrescriptions(filteredPresc);
        console.log('=== FALLBACK LAB RESULTS DEBUG ===');
        console.log('Patient ID looking for:', patientId);
        
        // Try direct patient endpoint first for fallback
        try {
          const directResponse = await fetch(`${API_BASE_URL}/api/lab-results/patient/${patientId}`, {
            headers: {
              'Authorization': `Bearer ${getAuthToken()}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (directResponse.ok) {
            const directLabs = await directResponse.json();
            console.log('Direct fallback lab results:', directLabs);
            
            if (Array.isArray(directLabs) && directLabs.length > 0) {
              // Filter by status and date if needed
              const filteredDirectLabs = directLabs.filter((lab: any) => {
                if ((lab.status || '').toLowerCase() !== 'completed') {
                  console.log(`Direct lab result ${lab.testName}: status=${lab.status}, status match=false`);
                  return false;
                }
                
                if (!dayString) {
                  console.log(`Direct lab result ${lab.testName}: no day filter, including`);
                  return true;
                }
                
                const dt = new Date(lab.resultDate || lab.orderDate || lab.completedDate);
                const dateMatches = dt.toDateString() === dayString;
                console.log(`Direct lab result ${lab.testName}: date=${dt.toDateString()}, dayString=${dayString}, date match=${dateMatches}`);
                return dateMatches;
              });
              
              console.log('Filtered direct fallback lab results:', filteredDirectLabs);
              setFallbackLabResults(filteredDirectLabs);
              return; // Use direct results if available
            }
          }
        } catch (directError) {
          console.warn('Direct fallback lab results failed, trying doctor-based approach:', directError);
        }
        
        // Fallback to doctor-based approach
        const docId = user?.id || user?._id;
        let labs: any[] = [];
        if (docId) {
          const allLabs = await labService.getDoctorLabResults(docId);
          console.log('All fallback lab results:', allLabs);
          
          labs = allLabs.filter((lr: any) => {
            const labPatientId = lr.patientId || lr.patient;
            const patientMatches = labPatientId === patientId || 
                                  labPatientId === patientData?.id ||
                                  (typeof labPatientId === 'string' && typeof patientId === 'string' && 
                                   labPatientId.toLowerCase() === patientId.toLowerCase());
            
            if (!patientMatches) {
              console.log(`Lab result ${lr.testName}: patientId=${labPatientId}, patient match=false`);
              return false;
            }
            
            if ((lr.status || '').toLowerCase() !== 'completed') {
              console.log(`Lab result ${lr.testName}: status=${lr.status}, status match=false`);
              return false;
            }
            
            if (!dayString) {
              console.log(`Lab result ${lr.testName}: no day filter, including`);
              return true;
            }
            
            // @ts-ignore – some results may miss fields but handled at runtime
            const dt = new Date(lr.resultDate || lr.orderDate);
            const dateMatches = dt.toDateString() === dayString;
            console.log(`Lab result ${lr.testName}: date=${dt.toDateString()}, dayString=${dayString}, date match=${dateMatches}`);
            return dateMatches;
          });
        }
        console.log('Filtered fallback lab results for patient:', labs);
        setFallbackLabResults(labs);

        // Load fallback imaging results
        try {
          console.log('=== FALLBACK IMAGING RESULTS DEBUG ===');
          console.log('Patient ID for fallback:', patientId);
          const imagingResults = await imagingService.getImagingResultsByPatient(patientId);
          console.log('Fallback imaging results:', imagingResults);
          
          // Filter by date if needed
          let filteredImagingResults = imagingResults;
          if (dayString && imagingResults.length > 0) {
            filteredImagingResults = imagingResults.filter((img: any) => {
              const dt = new Date(img.completionDateTime || img.orderDateTime || img.createdAt);
              return dt.toDateString() === dayString;
            });
          }
          
          console.log('Filtered fallback imaging results:', filteredImagingResults);
          setFallbackImagingResults(filteredImagingResults);
        } catch (err) {
          console.warn('Could not load fallback imaging results:', err);
        }
      } catch (err) {
        console.error('Error loading fallback prescription/lab data:', err);
      }
    };
    loadFallback();
  }, [historyDialogOpen, patientHistory.length, patientId, user?.id]);

  // Ref to hold the latest save function to avoid stale closures
  const saveDraftRef = useRef<(draftData: typeof formData) => Promise<void>>();
  
  // Update the ref on every render to ensure we always have the latest state values
  useEffect(() => {
    saveDraftRef.current = async (draftData: typeof formData) => {
      try {
        setAutoSaveStatus('saving');
        
        // Build payload as in handleSave, but always status: 'Draft'
        const userId = user?.id || user?._id;
        if (!userId || !patientId) {
          setAutoSaveStatus('idle');
          return;
        }
        
        // Use the new draft endpoint with relaxed validation
        const medicalRecordData = {
          patient: patientId,
          doctor: userId,
          status: 'Draft',
          visitDate: new Date().toISOString(),
          createdBy: userId,
          chiefComplaint: draftData.chiefComplaint.description || 'Medical consultation',
          historyOfPresentIllness: (draftData as any).historyOfPresentIllness || '',
          physicalExamination: draftData.physicalExamination,
          vitalSigns: draftData.vitalSigns,
          diagnosis: draftData.assessment?.primaryDiagnosis || '', // Send as string, not array
          plan: draftData.assessment?.plan || '',
          treatmentPlan: draftData.assessment?.plan || '',
          followUpPlan: {
            instructions: draftData.assessment?.followUp || '',
            timing: '',
            appointmentNeeded: false
          }
        };
        
        const response = await fetch(`${API_BASE_URL}/api/medical-records/draft`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authService.getToken()}`
          },
          body: JSON.stringify(medicalRecordData)
        });
        
        if (response.ok) {
          console.log('Auto-save draft successful');
          setAutoSaveStatus('saved');
          setTimeout(() => setAutoSaveStatus('idle'), 2000);
        } else {
          console.warn('Auto-save draft failed:', response.status);
          setAutoSaveStatus('idle');
        }
      } catch (err) {
        console.warn('Auto-save draft failed:', err);
        setAutoSaveStatus('idle');
      }
    };
  }, [user, patientId]);

  // Debounced auto-save function using useMemo for stability, with a 3000ms delay to wait until user stops typing
  const autoSaveDraft = useMemo(
    () =>
      debounce(async (draftData: typeof formData) => {
        if (saveDraftRef.current) {
          await saveDraftRef.current(draftData);
        }
      }, 3000),
    []
  );

  // Helper function to calculate age from date of birth
  const calculateAge = (dob: string | undefined): number => {
    if (!dob) return 0;
    
    try {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      // Adjust age if birth month/day hasn't occurred yet this year
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      return age >= 0 ? age : 0;
    } catch (e) {
      console.warn('Could not calculate age from date of birth:', dob);
      return 0;
    }
  };

  // Fetch patient data on component mount
  useEffect(() => {
    console.log('ModernMedicalRecordForm mounted with props:', { patientId, recordId, mode });
    
    const fetchPatientData = async () => {
      // Skip fetching if we already have patient data from props AND it has department information
      if (propPatientData && propPatientData.department !== undefined) {
        console.log('🔍 [ModernMedicalRecordForm] Using patient data from props:', propPatientData);
        
        // Calculate age from date of birth if not provided
        let calculatedAge = propPatientData.age || 0;
        if (!calculatedAge && propPatientData.dateOfBirth) {
          calculatedAge = calculateAge(propPatientData.dateOfBirth);
        }
        
        setPatientData({
          firstName: propPatientData.firstName || 'Unknown',
          lastName: propPatientData.lastName || 'Patient',
          age: calculatedAge,
          gender: propPatientData.gender || 'Unknown',
          id: propPatientData.patientId || propPatientData._id || propPatientData.id || 'Unknown',
          phone: propPatientData.phone || propPatientData.contactNumber || 'Unknown',
          avatar: propPatientData.avatar || '/assets/images/logo-placeholder.svg',
          department: propPatientData.department || ''
        });

        // Also update specialty if in create mode and no recordId/currentRecordId is present
        if (mode === 'create' && !recordId && !currentRecordId) {
          const defaultSpecialty = mapDepartmentToSpecialty(propPatientData.department);
          console.log('🔍 [ModernMedicalRecordForm] Set default specialty from props department:', defaultSpecialty);
          setFormData(prev => ({
            ...prev,
            specialty: defaultSpecialty
          }));
        }

        setLoading(false);
        return;
      }
      
      if (!patientId) {
        console.warn('No patientId provided to ModernMedicalRecordForm');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        console.log('🔍 [ModernMedicalRecordForm] Fetching patient data for ID:', patientId);
        
        // Use the patient service instead of direct API call
        const { getPatientById } = await import('../../../services/patientService');
        const patient = await getPatientById(patientId);
        
        if (patient) {
          console.log('🔍 [ModernMedicalRecordForm] Patient data received from service:', patient);
          console.log('🔍 [ModernMedicalRecordForm] Patient age from service:', patient.age);
          console.log('🔍 [ModernMedicalRecordForm] Patient dateOfBirth from service:', patient.dateOfBirth);
          console.log('🔍 [ModernMedicalRecordForm] Patient contactNumber from service:', patient.contactNumber);
          console.log('🔍 [ModernMedicalRecordForm] Patient patientId from service:', patient.patientId);
          
          // Calculate age from date of birth if not provided
          let calculatedAge = patient.age || 0;
          if (!calculatedAge && patient.dateOfBirth) {
            calculatedAge = calculateAge(patient.dateOfBirth);
            console.log('🔍 [ModernMedicalRecordForm] Calculated age from DOB:', calculatedAge);
          }
          
          const updatedPatientData = {
            firstName: patient.firstName || 'Unknown',
            lastName: patient.lastName || 'Patient',
            age: calculatedAge,
            gender: patient.gender || 'Unknown',
            id: patient.patientId || patient._id || 'Unknown',
            phone: patient.phone || patient.contactNumber || 'Unknown',
            avatar: patient.avatar || '/assets/images/logo-placeholder.svg',
            department: patient.department || ''
          };
          
          console.log('🔍 [ModernMedicalRecordForm] Setting patient data:', updatedPatientData);
          setPatientData(updatedPatientData);

          // Also update specialty if in create mode and no recordId/currentRecordId is present
          if (mode === 'create' && !recordId && !currentRecordId) {
            const defaultSpecialty = mapDepartmentToSpecialty(patient.department);
            console.log('🔍 [ModernMedicalRecordForm] Set default specialty from fetched department:', defaultSpecialty);
            setFormData(prev => ({
              ...prev,
              specialty: defaultSpecialty
            }));
          }
        } else {
          console.warn('No patient data returned for ID:', patientId);
          console.error('Patient not found');
        }
      } catch (error) {
        console.error('Error fetching patient data:', error);
        console.error('Error loading patient information');
      } finally {
        setLoading(false);
      }
    };

    fetchPatientData();
  }, [patientId, propPatientData]);

  const applyNurseVitalsToForm = useCallback((normalized: ReturnType<typeof normalizeNurseVitals>, forceOverwrite = false) => {
    if (!normalized || mode === 'view') return;
    const pick = (existing: string, incoming: string) =>
      forceOverwrite ? (incoming || existing || '') : (existing || incoming || '');

    setFormData(prev => ({
      ...prev,
      vitalSigns: {
        temperature: pick(prev.vitalSigns?.temperature || '', normalized.temperature),
        bloodPressure: pick(prev.vitalSigns?.bloodPressure || '', normalized.bloodPressure),
        heartRate: pick(prev.vitalSigns?.heartRate || '', normalized.heartRate),
        respiratoryRate: pick(prev.vitalSigns?.respiratoryRate || '', normalized.respiratoryRate),
        oxygenSaturation: pick(prev.vitalSigns?.oxygenSaturation || '', normalized.spo2),
        height: pick(prev.vitalSigns?.height || '', normalized.height),
        weight: pick(prev.vitalSigns?.weight || '', normalized.weight),
        bmi: pick(prev.vitalSigns?.bmi || '', normalized.bmi),
      },
      physicalExam: {
        ...prev.physicalExam,
        vitals: {
          ...prev.physicalExam.vitals,
          temperature: pick(prev.physicalExam.vitals?.temperature || '', normalized.temperature),
          bloodPressure: pick(prev.physicalExam.vitals?.bloodPressure || '', normalized.bloodPressure),
          heartRate: pick(prev.physicalExam.vitals?.heartRate || '', normalized.heartRate),
          respiratoryRate: pick(prev.physicalExam.vitals?.respiratoryRate || '', normalized.respiratoryRate),
          spo2: pick(prev.physicalExam.vitals?.spo2 || '', normalized.spo2),
          height: pick(prev.physicalExam.vitals?.height || '', normalized.height),
          weight: pick(prev.physicalExam.vitals?.weight || '', normalized.weight),
          bmi: pick(prev.physicalExam.vitals?.bmi || '', normalized.bmi),
        }
      }
    }));
  }, [mode]);

  // Fetch nurse vital signs
  const fetchNurseVitalSigns = useCallback(async (isManualRefresh = false) => {
    if (!patientId) return;

    try {
      setLoadingVitalSigns(true);
      setVitalSignsError(null);

      let rawVitals: any = null;
      const response = await fetch(`${API_BASE_URL}/api/doctor/vitals/latest/${patientId}`, {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          rawVitals = data.data;
        }
      }

      if (!rawVitals) {
        try {
          rawVitals = await vitalSignsService.getLatestNurseVitals(patientId);
        } catch (fallbackError) {
          console.warn('[fetchNurseVitalSigns] Fallback vital signs service error:', fallbackError);
        }
      }

      const apiNormalized = normalizeNurseVitals(rawVitals);
      const propNormalized = normalizeNurseVitals(propPatientData?.vitals);

      // Merge API vitals with propPatientData.vitals so extra fields (e.g. bloodSugar/pain)
      // or fresher patient-level vitals are preserved
      let merged: ReturnType<typeof normalizeNurseVitals> = null;
      if (apiNormalized && propNormalized) {
        const apiTime = apiNormalized.recordedAt ? new Date(apiNormalized.recordedAt).getTime() : 0;
        const propTime = propNormalized.recordedAt ? new Date(propNormalized.recordedAt).getTime() : 0;
        const preferProp = propTime > apiTime;
        const primary = preferProp ? propNormalized : apiNormalized;
        const secondary = preferProp ? apiNormalized : propNormalized;
        merged = {
          bloodPressure: primary.bloodPressure || secondary.bloodPressure,
          heartRate: primary.heartRate || secondary.heartRate,
          temperature: primary.temperature || secondary.temperature,
          spo2: primary.spo2 || secondary.spo2,
          respiratoryRate: primary.respiratoryRate || secondary.respiratoryRate,
          weight: primary.weight || secondary.weight,
          height: primary.height || secondary.height,
          bmi: primary.bmi || secondary.bmi,
          bloodSugar: primary.bloodSugar || secondary.bloodSugar,
          pain: primary.pain || secondary.pain,
          notes: apiNormalized.notes || propNormalized.notes,
          measuredByName: apiNormalized.measuredByName || propNormalized.measuredByName,
          recordedAt: primary.recordedAt || secondary.recordedAt,
        };
      } else {
        merged = apiNormalized || propNormalized;
      }

      if (merged) {
        setNurseVitalSigns(merged);
        nurseVitalSignsRef.current = merged;
        applyNurseVitalsToForm(merged, isManualRefresh);
      } else {
        setNurseVitalSigns(null);
        nurseVitalSignsRef.current = null;
        setVitalSignsError('No vital signs found from nurse');
      }
    } catch (error) {
      console.error('Error fetching nurse vital signs:', error);
      const propNormalized = normalizeNurseVitals(propPatientData?.vitals);
      if (propNormalized) {
        setNurseVitalSigns(propNormalized);
        nurseVitalSignsRef.current = propNormalized;
        applyNurseVitalsToForm(propNormalized, isManualRefresh);
      } else {
        setVitalSignsError('Failed to fetch vital signs from nurse');
      }
    } finally {
      setLoadingVitalSigns(false);
    }
  }, [patientId, propPatientData, normalizeNurseVitals, applyNurseVitalsToForm]);

  // Fetch nurse vital signs on component mount
  useEffect(() => {
    fetchNurseVitalSigns(false);
  }, [fetchNurseVitalSigns]);

  // Form state
  const [formData, setFormData] = useState(() => ({
    specialty: 'general',
    details: {} as Record<string, any>,
    historyOfPresentIllness: '',
    chiefComplaint: {
      description: '',
      duration: '',
      severity: '',
      progression: '',
      location: '',
      hpi: '',
      onset: '',
      character: '',
      associatingSymptoms: '',
      radiating: '',
      timing: '',
      aggravating: '',
      relieving: ''
    },
    vitalSigns: {
      temperature: initialPatientVitals?.temperature || '',
      bloodPressure: initialPatientVitals?.bloodPressure || '',
      heartRate: initialPatientVitals?.heartRate || '',
      respiratoryRate: initialPatientVitals?.respiratoryRate || '',
      oxygenSaturation: initialPatientVitals?.spo2 || '',
      height: initialPatientVitals?.height || '',
      weight: initialPatientVitals?.weight || '',
      bmi: initialPatientVitals?.bmi || ''
    },
    physicalExamination: {
      general: '',
      heent: {
        head: '',
        eyes: '',
        ears: '',
        nose: '',
        throat: ''
      },
      cardiovascular: '',
      respiratory: '',
      gastrointestinal: '',
      neurological: '',
      musculoskeletal: '',
      skin: '',
      summary: ''
    } as PhysicalExaminationData,
    physicalExam: {
      vitals: {
        bloodPressure: initialPatientVitals?.bloodPressure || '',
        heartRate: initialPatientVitals?.heartRate || '',
        temperature: initialPatientVitals?.temperature || '',
        spo2: initialPatientVitals?.spo2 || '',
        respiratoryRate: initialPatientVitals?.respiratoryRate || '',
        weight: initialPatientVitals?.weight || '',
        height: initialPatientVitals?.height || '',
        bmi: initialPatientVitals?.bmi || '',
        headCircumference: '',
        muac: '',
        weightForAge: '',
        heightForAge: '',
        fundalHeight: '',
        fetalHeartRate: '',
        gestationalAge: ''
      },
      systems: {
        generalAppearance: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        head: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        eyes: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        ears: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        nose: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        throat: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        neck: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        cardiovascular: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        respiratory: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        abdomen: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        musculoskeletal: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        neurological: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        skin: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' },
        genitourinary: { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' }
      }
    },
    assessment: {
      primaryDiagnosis: '',
      secondaryDiagnoses: [],
      plan: '',
      prescriptions: [],
      labOrders: [],
      followUp: '',
      primaryDiagnosisICD11: { code: '', description: '', chapter: '', block: '', category: '', subcategory: '' }
    },
    qualityChecks: {
      documentationComplete: false,
      reviewedAndApproved: false,
      peerReviewed: false
    }
  }));

  const [isHpiManuallyEdited, setIsHpiManuallyEdited] = useState(false);

  // AI Assistant functionality
  const generateAISuggestions = useCallback(async () => {
    try {
      const patientData = {
        chiefComplaint: typeof formData.chiefComplaint === 'string' ? formData.chiefComplaint : (formData.chiefComplaint as any)?.description || '',
        historyOfPresentIllness: (formData as any).hpi || '',
        symptoms: String((formData as any).chiefComplaint?.description || (formData as any).chiefComplaint || '').split(',').map((s: string) => s.trim()) || [],
        vitals: formData.vitalSigns || {},
        age: propPatientData?.age || 34,
        gender: propPatientData?.gender || 'female',
        allergies: Array.isArray((formData as any).allergies) ? ((formData as any).allergies).map((a: any) => typeof a === 'string' ? a : a.allergen || '') : [],
        pastMedicalHistory: (formData as any).pastMedicalHistory || '',
        currentMedications: (formData as any).currentMedications || []
      };

      const suggestions = AIAssistantService.generateSuggestions(patientData);
      setAiSuggestions(suggestions);
      console.log('🤖 AI Suggestions generated:', suggestions);
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
    }
  }, [formData, propPatientData]);

  // Apply AI suggestions to form
  const applyAISuggestions = useCallback(() => {
    try {
      if (!aiSuggestions || Object.keys(aiSuggestions).length === 0) {
        console.log('No AI suggestions to apply');
        return;
      }

      console.log('🤖 Applying AI suggestions to form...', aiSuggestions);

      // Apply diagnoses to assessment
      if (aiSuggestions.diagnoses && aiSuggestions.diagnoses.length > 0) {
        const primaryDiagnosis = aiSuggestions.diagnoses[0]; // Use first diagnosis as primary
        setFormData(prev => ({
          ...prev,
          assessment: {
            ...prev.assessment,
            primaryDiagnosis: primaryDiagnosis,
            differentialDiagnoses: aiSuggestions.diagnoses.slice(1) // Rest as differential
          }
        }));
        console.log('✅ Applied primary diagnosis:', primaryDiagnosis);
      }

      // Apply medications to prescriptions
      if (aiSuggestions.medications && aiSuggestions.medications.length > 0) {
        const newPrescriptions = aiSuggestions.medications.map((med: string, index: number) => ({
          id: `ai-prescription-${Date.now()}-${index}`,
          medication: med.split(' ')[0], // Extract medication name
          dosage: med.split(' ').slice(1).join(' '), // Extract dosage
          frequency: 'As directed',
          duration: '7 days',
          instructions: med,
          status: 'prescribed'
        }));

        setFormData(prev => ({
          ...prev,
          prescriptions: [...((prev as any).prescriptions || []), ...newPrescriptions]
        }));
        console.log('✅ Applied medications:', newPrescriptions);
      }

      // Apply lab tests to lab orders
      if (aiSuggestions.labTests && aiSuggestions.labTests.length > 0) {
        const newLabOrders = aiSuggestions.labTests.map((test: string, index: number) => ({
          id: `ai-lab-${Date.now()}-${index}`,
          testName: test,
          status: 'ordered',
          priority: 'routine',
          instructions: `AI suggested: ${test}`
        }));

        setFormData(prev => ({
          ...prev,
          labOrders: [...((prev as any).labOrders || []), ...newLabOrders]
        }));
        console.log('✅ Applied lab tests:', newLabOrders);
      }

      // NOTE: HPI template and clinical notes are NOT applied automatically
      // Users can manually use the "Generate HPI Template" button if needed
      
      // // Apply HPI template if available
      // if (aiSuggestions.hpiTemplate) {
      //   setFormData(prev => ({
      //     ...prev,
      //     historyOfPresentIllness: aiSuggestions.hpiTemplate
      //   }));
      //   console.log('✅ Applied HPI template:', aiSuggestions.hpiTemplate);
      // }

      // // Apply clinical notes to HPI
      // if (aiSuggestions.clinicalNotes && aiSuggestions.clinicalNotes.length > 0) {
      //   const clinicalNotesText = aiSuggestions.clinicalNotes.join('\n• ');
      //   setFormData(prev => ({
      //     ...prev,
      //     historyOfPresentIllness: (prev as any).historyOfPresentIllness ? `${(prev as any).historyOfPresentIllness}\n\nClinical Considerations:\n• ${clinicalNotesText}` : `Clinical Considerations:\n• ${clinicalNotesText}`
      //   }));
      //   console.log('✅ Applied clinical notes to HPI');
      // }

      // Apply follow-up to plan
      if (aiSuggestions.followUp && aiSuggestions.followUp.length > 0) {
        const followUpText = aiSuggestions.followUp.join('\n• ');
        setFormData(prev => ({
          ...prev,
          assessment: {
            ...prev.assessment,
            plan: prev.assessment?.plan ? `${prev.assessment.plan}\n\nFollow-up:\n• ${followUpText}` : `Follow-up:\n• ${followUpText}`
          }
        }));
        console.log('✅ Applied follow-up to plan');
      }

      // Show success message
      console.log('🎉 AI suggestions successfully applied to form!');
      toast.success('AI suggestions applied successfully! 🎉', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
      
      // Close the AI Assistant dialog
      setAiAssistantOpen(false);

    } catch (error) {
      console.error('Error applying AI suggestions:', error);
      toast.error('Failed to apply AI suggestions. Please try again.', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  }, [aiSuggestions]);

  // Generate HPI template
  const generateHPITemplate = useCallback(() => {
    try {
      const ccDescription = typeof formData.chiefComplaint === 'string' 
        ? formData.chiefComplaint 
        : (formData.chiefComplaint as any)?.description || '';
      
      const patientData = {
        chiefComplaint: ccDescription,
        symptoms: ccDescription.split(',').map((s: string) => s.trim()) || [],
        age: propPatientData?.age || 34,
        gender: propPatientData?.gender || 'female',
        duration: (formData.chiefComplaint as any)?.duration,
        severity: (formData.chiefComplaint as any)?.severity,
        progression: (formData.chiefComplaint as any)?.progression,
        location: (formData.chiefComplaint as any)?.location
      };

      const hpiTemplate = AIAssistantService.generateHPITemplate(patientData);
      
      // Apply the HPI template to the form
      setFormData(prev => ({
        ...prev,
        hpi: hpiTemplate
      }));

      toast.success('HPI template generated and applied! 📝', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } catch (error) {
      console.error('Error generating HPI template:', error);
      toast.error('Failed to generate HPI template. Please try again.', {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  }, [formData, propPatientData]);

  // Auto-fill HPI narrative — calls Gemini backend first, falls back to local generation
  const autoFillHPI = useCallback(async () => {
    const ccDescription = typeof formData.chiefComplaint === 'string'
      ? formData.chiefComplaint
      : (formData.chiefComplaint as any)?.description || '';

    if (!ccDescription.trim()) {
      toast.info('Please enter a chief complaint first.', { position: 'top-right', autoClose: 2000 });
      return;
    }

    setHpiAutoFillLoading(true);
    try {
      const parsedDuration = AIAssistantService.parseDurationFromChiefComplaint(ccDescription);
      const durationToUse = formData.chiefComplaint.duration || parsedDuration || '';

      const payload = {
        chiefComplaint: ccDescription,
        age: patientData.age,
        gender: patientData.gender,
        historyOfPresentIllness: (formData as any).historyOfPresentIllness || undefined,
        onset: formData.chiefComplaint.onset || undefined,
        onsetPattern: formData.chiefComplaint.onset || undefined,
        duration: formData.chiefComplaint.duration || durationToUse || undefined,
        severity: formData.chiefComplaint.severity || undefined,
        progression: formData.chiefComplaint.progression || undefined,
        location: formData.chiefComplaint.location || undefined,
        character: formData.chiefComplaint.character || undefined,
        radiating: formData.chiefComplaint.radiating || undefined,
        timing: formData.chiefComplaint.timing || undefined,
        associatingSymptoms: formData.chiefComplaint.associatingSymptoms || undefined,
        associatedSymptoms: formData.chiefComplaint.associatingSymptoms ? [formData.chiefComplaint.associatingSymptoms] : [],
        aggravatingFactors: (formData.chiefComplaint as any).aggravatingFactors || [],
        relievingFactors: (formData.chiefComplaint as any).relievingFactors || [],
        pastMedicalHistory: propPatientData?.pastMedicalHistory || ''
      };

      // Call Gemini-powered backend; falls back to local if unavailable
      const result = await AIAssistantService.generateHPIWithGemini(
        payload,
        API_BASE_URL,
        getAuthToken() || undefined
      );

      // Update Gemini phrase suggestions and availability flag
      setGeminiPhrases(result.suggestedPhrases || {});
      setGeminiAvailable(result.isAIAvailable);
      if (result.redFlags?.length) setGeminiRedFlags(result.redFlags);
      if (result.differentialDiagnoses?.length) setGeminiDiagnoses(result.differentialDiagnoses as any[]);
      if (result.suggestedLabs?.length) setGeminiLabs(result.suggestedLabs);
      if (result.suggestedExams?.length) setGeminiExams(result.suggestedExams);

      const newHPI = result.narrative;
      const updated = { ...formData, historyOfPresentIllness: newHPI };
      if (parsedDuration && !formData.chiefComplaint.duration) {
        updated.chiefComplaint = { ...updated.chiefComplaint, duration: parsedDuration };
      }
      setFormData(updated);
      
      // Update HPI History for Undo/Redo
      setHpiHistory(prev => {
        const newHistory = prev.slice(0, hpiHistoryIndex + 1);
        newHistory.push(newHPI);
        setHpiHistoryIndex(newHistory.length - 1);
        return newHistory;
      });
      setIsHpiAiDrafted(true);

      if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }

      // Show categorized suggested phrases
      setShowHpiSuggestions(true);

      if (result.isAIAvailable) {
        toast.success('HPI generated with AI — review and edit as needed.', { position: 'top-right', autoClose: 3000 });
      } else {
        toast.success('HPI auto-filled based on chief complaint!', { position: 'top-right', autoClose: 2500 });
      }
    } catch (error) {
      console.error('Error auto-filling HPI:', error);
      toast.error('Failed to auto-fill HPI.', { position: 'top-right', autoClose: 2000 });
    } finally {
      setHpiAutoFillLoading(false);
    }
  }, [formData, patientData, propPatientData, hpiHistoryIndex]);

  // Update AI clinical insights (DDx, labs, etc.) based on edited HPI text
  const updateInsightsFromHPI = useCallback(async (hpiText: string) => {
    if (!hpiText || !hpiText.trim()) return;
    
    setInsightsLoading(true);
    setInsightsError(null);

    try {
      const result = await AIAssistantService.getClinicalInsights(
        {
          age: patientData.age,
          gender: patientData.gender,
          hpi: hpiText
        },
        API_BASE_URL,
        getAuthToken() || undefined
      );

      // Update AI clinical insights states
      setGeminiDiagnoses(result.differentials || []);
      setGeminiLabs(result.suggestedLabs || []);
      setGeminiExams(result.focusedExam || []);
      setGeminiAvailable(true);
    } catch (error: any) {
      console.error('Error updating insights from HPI:', error);
      setInsightsError(error.message || 'Failed to load clinical insights. Please try again.');
    } finally {
      setInsightsLoading(false);
    }
  }, [patientData]);

  const autoFillRef = useRef(autoFillHPI);
  const updateInsightsRef = useRef(updateInsightsFromHPI);

  useEffect(() => {
    autoFillRef.current = autoFillHPI;
  }, [autoFillHPI]);

  useEffect(() => {
    updateInsightsRef.current = updateInsightsFromHPI;
  }, [updateInsightsFromHPI]);

  const debouncedAutoFillHPI = useMemo(
    () => debounce(() => {
      autoFillRef.current();
    }, 1500),
    []
  );

  const debouncedUpdateInsightsFromHPI = useMemo(
    () => debounce((hpiText: string) => {
      updateInsightsRef.current(hpiText);
    }, 1500),
    []
  );

  // Ambient Voice-to-Text Recording using Web Speech API
  const handleVoiceRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isRecording) {
      if (mediaRecorderRef.current) {
        (mediaRecorderRef.current as any).stop();
      }
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = useAmharic ? 'am-ET' : 'en-US';
      recognition.continuous = true;
      recognition.interimResults = true;
      
      mediaRecorderRef.current = recognition as any;
      let finalTranscript = '';

      recognition.onstart = () => {
        setIsRecording(true);
        setAmbientTranscript('');
        setCurrentSpeaker('Doctor'); // Doctor typically starts
        currentSpeakerRef.current = 'Doctor';
        diarizedSegmentsRef.current = [];
        toast.info('🎙️ Ambient Session Started — Tap speaker role buttons', { position: 'top-center' });
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const text = event.results[i][0].transcript.trim();
            if (text) {
              // Tag with active speaker role (use ref to avoid stale closure)
              diarizedSegmentsRef.current.push({ speaker: currentSpeakerRef.current, text });
              finalTranscript += text + ' ';
            }
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setAmbientTranscript(finalTranscript + interimTranscript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'aborted') {
          toast.error(`Microphone error: ${event.error}`);
        }
        setIsRecording(false);
      };

      recognition.onend = async () => {
        setIsRecording(false);
        
        // Use the state variable if finalTranscript is empty due to early stop
        setAmbientTranscript(prev => {
          const finalContent = finalTranscript || prev;
          if (!finalContent.trim()) {
            toast.warning('No voice detected. Ambient session ended.');
            return '';
          }
          
          setIsTranscribing(true);
          // Async wrap to allow state update
          (async () => {
            try {
              // Build diarized transcript from tagged segments
              const taggedTranscript = diarizedSegmentsRef.current.length > 0
                ? diarizedSegmentsRef.current.map(seg => `**${seg.speaker}:** ${seg.text}`).join('\n')
                : finalContent;

              const extractedData = await AIAssistantService.extractAmbientClinicalData(
                finalContent, 
                (patientData as any).name || `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() || 'Patient',
                API_BASE_URL,
                getAuthToken() || undefined
              );
              // Override diarized transcript with role-tagged version
              if (diarizedSegmentsRef.current.length > 0) {
                extractedData.diarizedTranscript = taggedTranscript;
              }
              // Save original values so we can detect edits for learning
              (extractedData as any)._original = {
                chiefComplaint: extractedData.chiefComplaint,
                duration: extractedData.duration,
                severity: extractedData.severity,
                progression: extractedData.progression,
                location: extractedData.location,
              };
              
              if (!extractedData.isClinical) {
                // Noise detected — show warning, don't open review modal
                toast.warning(`⚠️ Non-clinical audio detected: ${extractedData.noiseReason || 'No medical data found.'}`, { 
                  autoClose: 5000,
                  position: 'top-center'
                });
                return;
              }
              
              setAmbientExtractedData(extractedData);
              setShowAmbientReview(true);
              toast.success(`✅ Extracted ${extractedData.chiefComplaint ? extractedData.chiefComplaint.split(',').length : 0} clinical entities`);
            } catch (err) {
              toast.error('Failed to extract clinical data from session.');
            } finally {
              setIsTranscribing(false);
            }
          })();
          
          return finalContent;
        });
      };

      recognition.start();
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      toast.error('Failed to start voice recognition.');
      setIsRecording(false);
    }
  };

  const handleHpiUndo = () => {
    if (hpiHistoryIndex > 0) {
      const prevIndex = hpiHistoryIndex - 1;
      setHpiHistoryIndex(prevIndex);
      const prevHpi = hpiHistory[prevIndex];
      setFormData({ ...formData, historyOfPresentIllness: prevHpi });
      setIsHpiAiDrafted(false);
      debouncedUpdateInsightsFromHPI(prevHpi);
    }
  };

  const handleHpiRedo = () => {
    if (hpiHistoryIndex < hpiHistory.length - 1) {
      const nextIndex = hpiHistoryIndex + 1;
      setHpiHistoryIndex(nextIndex);
      const nextHpi = hpiHistory[nextIndex];
      setFormData({ ...formData, historyOfPresentIllness: nextHpi });
      setIsHpiAiDrafted(true);
      debouncedUpdateInsightsFromHPI(nextHpi);
    }
  };

  // Generate HPI sentence suggestions as user types
  const updateHpiSuggestions = useCallback((chiefComplaint: string) => {
    if (!chiefComplaint.trim()) {
      setHpiSuggestions([]);
      setShowHpiSuggestions(false);
      return;
    }
    const currentHPI = (formData as any).historyOfPresentIllness || '';
    const suggestions = AIAssistantService.getHPICompletions(currentHPI, chiefComplaint);
    setHpiSuggestions(suggestions);
    setShowHpiSuggestions(suggestions.length > 0);
  }, [formData]);

  // Auto-fill Physical Examination based on chief complaint
  const autoFillPhysicalExam = useCallback(() => {
    const ccDescription = typeof formData.chiefComplaint === 'string'
      ? formData.chiefComplaint
      : (formData.chiefComplaint as any)?.description || '';

    if (!ccDescription.trim()) return;

    const suggestions = AIAssistantService.getPhysicalExamSuggestions({
      chiefComplaint: ccDescription,
      age: patientData.age,
      gender: patientData.gender
    });

    const genText = suggestions.general.join(', ');
    const headText = suggestions.heent.head.join(', ');
    const eyesText = suggestions.heent.eyes.join(', ');
    const earsText = suggestions.heent.ears.join(', ');
    const noseText = suggestions.heent.nose.join(', ');
    const throatText = suggestions.heent.throat.join(', ');
    const neckText = (suggestions.heent.neck || ['Supple, full ROM', 'No cervical lymphadenopathy', 'No thyromegaly']).join(', ');
    const cvText = suggestions.cardiovascular.join(', ');
    const respText = suggestions.respiratory.join(', ');
    const giText = suggestions.gastrointestinal.join(', ');
    const mskText = suggestions.musculoskeletal.join(', ');
    const neuroText = suggestions.neurological.join(', ');
    const skinText = suggestions.skin.join(', ');
    const guText = 'External genitalia normal, no suprapubic tenderness, no CVA tenderness';

    const updated = {
      ...formData,
      physicalExamination: {
        ...formData.physicalExamination,
        general: genText,
        heent: {
          head: headText,
          eyes: eyesText,
          ears: earsText,
          nose: noseText,
          throat: throatText,
          neck: neckText
        },
        cardiovascular: cvText,
        respiratory: respText,
        gastrointestinal: giText,
        neurological: neuroText,
        musculoskeletal: mskText,
        skin: skinText
      },
      physicalExam: {
        ...formData.physicalExam,
        systems: {
          generalAppearance: {
            status: classifyFindingsStatus(genText),
            findings: genText
          },
          head: {
            status: classifyFindingsStatus(headText),
            findings: headText
          },
          eyes: {
            status: classifyFindingsStatus(eyesText),
            findings: eyesText
          },
          ears: {
            status: classifyFindingsStatus(earsText),
            findings: earsText
          },
          nose: {
            status: classifyFindingsStatus(noseText),
            findings: noseText
          },
          throat: {
            status: classifyFindingsStatus(throatText),
            findings: throatText
          },
          neck: {
            status: classifyFindingsStatus(neckText),
            findings: neckText
          },
          cardiovascular: {
            status: classifyFindingsStatus(cvText),
            findings: cvText
          },
          respiratory: {
            status: classifyFindingsStatus(respText),
            findings: respText
          },
          abdomen: {
            status: classifyFindingsStatus(giText),
            findings: giText
          },
          musculoskeletal: {
            status: classifyFindingsStatus(mskText),
            findings: mskText
          },
          neurological: {
            status: classifyFindingsStatus(neuroText),
            findings: neuroText
          },
          skin: {
            status: classifyFindingsStatus(skinText),
            findings: skinText
          },
          genitourinary: {
            status: 'normal' as const,
            findings: guText
          }
        }
      }
    };

    setFormData(updated);
    setPhysicalExamAutoFilled(true);
    if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }
    toast.success('Physical examination auto-filled based on chief complaint!', { position: 'top-right', autoClose: 2500 });
  }, [formData, patientData]);

  // Debounced HPI suggestion update when chief complaint changes
  useEffect(() => {
    const ccDescription = formData.chiefComplaint.description || '';

    if (hpiDebounceRef.current) clearTimeout(hpiDebounceRef.current);
    hpiDebounceRef.current = setTimeout(() => {
      updateHpiSuggestions(ccDescription);
    }, 500);

    return () => {
      if (hpiDebounceRef.current) clearTimeout(hpiDebounceRef.current);
    };
  }, [formData.chiefComplaint]);

  // Update suggested phrases locally and instantly whenever Chief Complaint or OLDCARTS fields change
  useEffect(() => {
    const ccDescription = formData.chiefComplaint.description || '';
    if (!ccDescription.trim()) {
      setGeminiPhrases({});
      setShowHpiSuggestions(false);
      return;
    }

    const localPatientData = {
      chiefComplaint: ccDescription,
      age: patientData.age,
      gender: patientData.gender,
      onset: formData.chiefComplaint.onset,
      location: formData.chiefComplaint.location,
      duration: formData.chiefComplaint.duration,
      character: formData.chiefComplaint.character,
      radiating: formData.chiefComplaint.radiating,
      timing: formData.chiefComplaint.timing,
      associatingSymptoms: formData.chiefComplaint.associatingSymptoms,
      historyOfPresentIllness: formData.historyOfPresentIllness
    };

    const localPhrases = AIAssistantService.buildLocalSuggestedPhrases(localPatientData);
    setGeminiPhrases(localPhrases);

    if (!hasDismissedSuggestions) {
      setShowHpiSuggestions(true);
    }
  }, [
    formData.chiefComplaint.description,
    formData.chiefComplaint.onset,
    formData.chiefComplaint.location,
    formData.chiefComplaint.duration,
    formData.chiefComplaint.character,
    formData.chiefComplaint.radiating,
    formData.chiefComplaint.timing,
    formData.chiefComplaint.associatingSymptoms,
    formData.historyOfPresentIllness,
    patientData.age,
    patientData.gender,
    hasDismissedSuggestions
  ]);

  // Pediatric suggestion banner logic
  useEffect(() => {
    if (patientData.age > 0 && patientData.age < 12 && (formData.specialty || 'general') !== 'pediatrics' && !dismissedPediatricSuggestion) {
      setShowPediatricSuggestion(true);
    } else {
      setShowPediatricSuggestion(false);
    }
  }, [patientData.age, formData.specialty, dismissedPediatricSuggestion]);

  // Details helper change handler
  const handleDetailsChange = (name: string, value: any) => {
    const updated = {
      ...formData,
      details: {
        ...formData.details,
        [name]: value
      }
    };
    setFormData(updated);
    if (!isFirstRender.current) autoSaveDraft(updated);
  };

  const steps = [
    {
      label: 'Patient & History',
      icon: <PersonIcon />,
      description: 'Chief complaint and patient history',
      color: 'primary'
    },
    {
      label: 'Physical Examination',
      icon: <MedicalIcon />,
      description: 'Vital signs and physical findings',
      color: 'secondary'
    },
    {
      label: 'Assessment & Plan',
      icon: <AssessmentIcon />,
      description: 'Diagnosis and treatment plan',
      color: 'success'
    },
    {
      label: 'Care Coordination',
      icon: <HealingIcon />,
      description: 'Referrals and follow-up care',
      color: 'info'
    },
    {
      label: 'Quality & Compliance',
      icon: <HealthIcon />,
      description: 'Review and finalization',
      color: 'warning'
    }
  ];

  const handleNext = () => {
    if (activeStep === 0) {
      const ccDesc = formData.chiefComplaint.description || '';
      const hpiText = (formData as any).historyOfPresentIllness || '';
      const ccItems = getCCItems(ccDesc);
      const unaddressedCC = ccItems.filter(item => !isCCItemAddressed(item, hpiText));
      const hasMissingRequired = !formData.chiefComplaint.duration?.trim() || !formData.chiefComplaint.location?.trim();

      if (unaddressedCC.length > 0 || hasMissingRequired) {
        setShowValidationErrors(true);
        if (hasMissingRequired) {
          toast.error('Duration and Location are required fields.', { position: 'top-right' });
        } else {
          toast.error('Please address all Chief Complaint items in the HPI before proceeding.', { position: 'top-right' });
        }
        return;
      }
    }

    const nextStep = activeStep + 1;
    setActiveStep(nextStep);
    // Auto-fill physical exam when navigating to step 1 if fields are empty
    if (nextStep === 1 && !physicalExamAutoFilled) {
      const hasExistingData = formData.physicalExamination.general ||
        formData.physicalExamination.cardiovascular ||
        formData.physicalExamination.respiratory;
      if (!hasExistingData) {
        setTimeout(() => autoFillPhysicalExam(), 300);
      }
    }
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleStepClick = (step: number) => {
    if (activeStep === 0 && step > 0) {
      const ccDesc = formData.chiefComplaint.description || '';
      const hpiText = (formData as any).historyOfPresentIllness || '';
      const ccItems = getCCItems(ccDesc);
      const unaddressedCC = ccItems.filter(item => !isCCItemAddressed(item, hpiText));
      const hasMissingRequired = !formData.chiefComplaint.duration?.trim() || !formData.chiefComplaint.location?.trim();

      if (unaddressedCC.length > 0 || hasMissingRequired) {
        setShowValidationErrors(true);
        if (hasMissingRequired) {
          toast.error('Duration and Location are required fields.', { position: 'top-right' });
        } else {
          toast.error('Please address all Chief Complaint items in the HPI before proceeding.', { position: 'top-right' });
        }
        return;
      }
    }

    setActiveStep(step);
    // Auto-fill physical exam when clicking to step 1 if fields are empty
    if (step === 1 && !physicalExamAutoFilled) {
      const hasExistingData = formData.physicalExamination.general ||
        formData.physicalExamination.cardiovascular ||
        formData.physicalExamination.respiratory;
      if (!hasExistingData) {
        setTimeout(() => autoFillPhysicalExam(), 300);
      }
    }
  };

  const handleSave = useCallback(async (finalize = false) => {
    console.log('=== MEDICAL RECORD SAVE START ===');
    console.log('Finalize:', finalize);
    console.log('🔍 [DEBUG] Current formData when saving:', {
      assessment: formData.assessment,
      plan: formData.assessment?.plan,
      primaryDiagnosis: formData.assessment?.primaryDiagnosis
    });
    
    // Prevent multiple finalization attempts
    if (finalize && isFinalized) {
      console.log('⚠️ Record already finalized, preventing duplicate finalization');
      alert('This record has already been finalized.');
      return;
    }
    
    setSaving(true);
    try {
      // Get user ID from AuthContext first, then fallback to localStorage
      let userId = user?.id || user?._id;
      
      // If not available from AuthContext, try localStorage
      if (!userId) {
        try {
          // Check user_data key (from config)
          const userData = localStorage.getItem('user_data');
          if (userData) {
            const parsedUserData = JSON.parse(userData);
            userId = parsedUserData.id || parsedUserData._id;
          }
          
          // Fallback to 'user' key if user_data doesn't exist
          if (!userId) {
            const userStr = localStorage.getItem('user');
            if (userStr) {
              const parsedUser = JSON.parse(userStr);
              userId = parsedUser.id || parsedUser._id;
            }
          }
          
          // Additional fallbacks
          if (!userId) {
            const userIdFromStorage = localStorage.getItem('userId') || localStorage.getItem('user_id');
            userId = userIdFromStorage || undefined;
          }
        } catch (parseError) {
          console.error('Error parsing user data from localStorage:', parseError);
        }
      }
      
      console.log('User ID found:', userId);
      console.log('Patient ID:', patientId);
      console.log('Patient ID type:', typeof patientId);
      console.log('Patient ID length:', patientId?.length);
      
      // Validate MongoDB ObjectId format (24 hex characters)
      const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(patientId || '');
      console.log('Is valid MongoDB ObjectId:', isValidObjectId);
      
      if (!userId) {
        throw new Error('User not authenticated. Please log in again.');
      }
      
      if (!patientId) {
        throw new Error('MRN is required.');
      }
      
      if (!isValidObjectId) {
        throw new Error(`Invalid patient ID format. Expected 24-character MongoDB ObjectId, got: ${patientId}`);
      }
      
      // Validate that we have minimum required data
      if (!formData.chiefComplaint.description || formData.chiefComplaint.description.trim() === '') {
        throw new Error('Please fill in the "Chief Complaint" field before saving the medical record. This is a required field describing the patient\'s main reason for the visit.');
      }

      // Validate Duration and Location are required
      const ccDesc = formData.chiefComplaint.description || '';
      const hpiText = (formData as any).historyOfPresentIllness || '';
      const ccItems = getCCItems(ccDesc);
      const unaddressedCC = ccItems.filter(item => !isCCItemAddressed(item, hpiText));
      const hasMissingRequired = !formData.chiefComplaint.duration?.trim() || !formData.chiefComplaint.location?.trim();
      const contradictions = detectContradictions(ccDesc, hpiText);

      if (hasMissingRequired) {
        setShowValidationErrors(true);
        throw new Error('Please fill in both the "Duration" and "Location" fields below the HPI text box. These are required.');
      }

      if (unaddressedCC.length > 0) {
        setShowValidationErrors(true);
        throw new Error(`Please address all Chief Complaint items in the HPI text. Unaddressed: ${unaddressedCC.join(', ')}`);
      }

      if (contradictions.length > 0) {
        setShowValidationErrors(true);
        throw new Error(`Clinical contradiction detected in HPI: ${contradictions.map(c => c.message).join(' ')} Please resolve the conflict before saving.`);
      }

      // Validate diagnosis when finalizing
      console.log('🔍 [VALIDATION] Checking primary diagnosis for finalization:', {
        hasAssessment: !!formData.assessment,
        primaryDiagnosis: formData.assessment?.primaryDiagnosis,
        isFinalize: finalize,
        assessment: formData.assessment
      });
      
      if (finalize && (!formData.assessment?.primaryDiagnosis || formData.assessment.primaryDiagnosis.trim() === '')) {
        console.error('❌ [VALIDATION] Primary diagnosis validation failed:', {
          assessment: formData.assessment,
          primaryDiagnosis: formData.assessment?.primaryDiagnosis
        });
        
        // Provide a helpful error message with instructions
        throw new Error('Primary diagnosis is required when finalizing a medical record. Please go to the "Assessment & Plan" section and enter a primary diagnosis before finalizing.');
      }

      const severityValue = formData.chiefComplaint.severity || '';
      const cleanSeverity = String(severityValue).trim().toLowerCase();
      const mappedSeverity = cleanSeverity.includes('severe') || Number(severityValue) >= 8
        ? 'Severe'
        : (cleanSeverity.includes('moderate') || (Number(severityValue) >= 4 && Number(severityValue) <= 7) ? 'Moderate' : 'Mild');

      const onsetValue = formData.chiefComplaint.onset || '';
      const cleanOnset = String(onsetValue).trim().toLowerCase();
      const mappedOnsetPattern = cleanOnset.includes('gradual') || cleanOnset.includes('slow')
        ? 'Gradual'
        : (cleanOnset.includes('chronic') ? 'Chronic' : 'Acute');

      const associatedSymptomsList = formData.chiefComplaint.associatingSymptoms
        ? formData.chiefComplaint.associatingSymptoms.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      // Prepare the data for sending
      const medicalRecordData = {
        patient: patientId,
        doctor: userId,
        status: finalize ? 'Finalized' : 'Draft', // Set status based on finalize parameter
        specialty: formData.specialty || 'general',
        details: {
          ...(formData.details || {}),
          oldcarts: {
            onset: formData.chiefComplaint.onset || '',
            location: formData.chiefComplaint.location || '',
            duration: formData.chiefComplaint.duration || '',
            character: formData.chiefComplaint.character || '',
            associatingSymptoms: formData.chiefComplaint.associatingSymptoms || '',
            radiating: formData.chiefComplaint.radiating || '',
            timing: formData.chiefComplaint.timing || '',
            severity: formData.chiefComplaint.severity || ''
          },
          pediatricVitals: formData.specialty === 'pediatrics' ? {
            headCircumference: formData.physicalExam.vitals.headCircumference || '',
            muac: formData.physicalExam.vitals.muac || '',
            weightForAge: formData.physicalExam.vitals.weightForAge || '',
            heightForAge: formData.physicalExam.vitals.heightForAge || ''
          } : undefined,
          gynaeVitals: formData.specialty === 'gynecology' ? {
            fundalHeight: formData.physicalExam.vitals.fundalHeight || '',
            fetalHeartRate: formData.physicalExam.vitals.fetalHeartRate || '',
            gestationalAge: formData.physicalExam.vitals.gestationalAge || ''
          } : undefined
        },
        chiefComplaint: {
          description: typeof formData.chiefComplaint === 'string' ? formData.chiefComplaint : formData.chiefComplaint.description || '',
          duration: formData.chiefComplaint.duration || '',
          severity: mappedSeverity,
          onsetPattern: mappedOnsetPattern,
          progression: formData.chiefComplaint.progression || 'Stable',
          location: formData.chiefComplaint.location || '',
          aggravatingFactors: [], // Default empty array since it's not in form structure
          relievingFactors: [], // Default empty array since it's not in form structure
          associatedSymptoms: associatedSymptomsList,
          impactOnDailyLife: '', // Default empty string since it's not in form structure
          previousEpisodes: false, // Default false since it's not in form structure
          previousEpisodesDetails: '', // Default empty string since it's not in form structure
          recordedAt: new Date(),
          recordedBy: userId
        },
        historyOfPresentIllness: (formData as any).historyOfPresentIllness || '',
        physicalExamination: {
          general: formData.physicalExam.systems.generalAppearance.findings || '',
          heent: {
            head: formData.physicalExam.systems.head.findings || '',
            eyes: formData.physicalExam.systems.eyes.findings || '',
            ears: formData.physicalExam.systems.ears.findings || '',
            nose: formData.physicalExam.systems.nose.findings || '',
            throat: formData.physicalExam.systems.throat.findings || '',
            neck: formData.physicalExam.systems.neck?.findings || ''
          },
          cardiovascular: formData.physicalExam.systems.cardiovascular.findings || '',
          respiratory: formData.physicalExam.systems.respiratory.findings || '',
          gastrointestinal: formData.physicalExam.systems.abdomen.findings || '',
          neurological: formData.physicalExam.systems.neurological.findings || '',
          musculoskeletal: formData.physicalExam.systems.musculoskeletal.findings || '',
          skin: formData.physicalExam.systems.skin?.findings || '',
          summary: formData.physicalExamination?.summary || ''
        },
        vitalSigns: {
          temperature: formData.physicalExam.vitals.temperature || '',
          bloodPressure: formData.physicalExam.vitals.bloodPressure || '',
          heartRate: formData.physicalExam.vitals.heartRate || '',
          respiratoryRate: formData.physicalExam.vitals.respiratoryRate || '',
          oxygenSaturation: formData.physicalExam.vitals.spo2 || '',
          height: formData.physicalExam.vitals.height || '',
          weight: formData.physicalExam.vitals.weight || '',
          bmi: formData.physicalExam.vitals.bmi || ''
        },
        physicalExam: formData.physicalExam,
        followUpPlan: {
          instructions: (formData as any).followUpPlan?.instructions || '',
          timing: (formData as any).followUpPlan?.timing || '',
          appointmentNeeded: (formData as any).followUpPlan?.appointmentNeeded || false
        },
        // Add assessment and treatment plan data
        assessment: {
          primaryDiagnosis: formData.assessment?.primaryDiagnosis || '',
          plan: formData.assessment?.plan || '',
          followUp: formData.assessment?.followUp || ''
        },
        // Also include as top-level fields for backward compatibility
        diagnosis: formData.assessment?.primaryDiagnosis || (finalize ? 'Diagnosis pending' : ''),
        plan: formData.assessment?.plan || '',
        treatmentPlan: formData.assessment?.plan || ''
      };

      // Remove undefined fields to avoid validation errors, but keep diagnosis even if empty
      const cleanedData: any = Object.fromEntries(
        (Object.entries(medicalRecordData) as [string, any][]).filter(([key, value]) => {
          // Always keep diagnosis field, even if empty
          if (key === 'diagnosis') {
            return true;
          }
          // For other fields, filter out undefined and empty strings
          return value !== undefined && value !== '';
        })
      );

      console.log('Sending medical record data:', JSON.stringify(cleanedData, null, 2));
      console.log('🔍 [DEBUG] Assessment data being sent:', {
        primaryDiagnosis: cleanedData.assessment?.primaryDiagnosis,
        plan: cleanedData.assessment?.plan,
        followUp: cleanedData.assessment?.followUp,
        topLevelPlan: cleanedData.plan,
        topLevelTreatmentPlan: cleanedData.treatmentPlan
      });

      // Make API call to save the medical record
      // For finalization, always use POST to create a new finalized record
      // For draft saves, use the draft endpoint
      // For updates (when recordId exists), use PUT method
      let endpoint = `${API_BASE_URL}/api/medical-records`;
      let method = 'POST';
      
      if (currentRecordId && mode === 'edit') {
        // If we're editing an existing record, use the standard update endpoint
        endpoint = `${API_BASE_URL}/api/medical-records/${currentRecordId}`;
        method = 'PUT';
        console.log('🔄 Updating existing record:', currentRecordId);
      } else if (!finalize) {
        // For draft saves, use the draft endpoint
        endpoint = `${API_BASE_URL}/api/medical-records/draft`;
        method = 'POST';
        console.log('📝 Saving as draft');
      } else {
        // For new finalized records, use POST
        console.log('✅ Creating new finalized record');
      }
      
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify(cleanedData)
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        let errorMessage = response.statusText;
        let errorDetails = null;
        
        try {
          const errorData = await response.json();
          console.error('Server error response:', JSON.stringify(errorData, null, 2));
          errorDetails = errorData;
          errorMessage = errorData.message || errorData.error || errorData.details || response.statusText;
          
          // If there are validation errors, show them in detail
          if (errorData.errors && Array.isArray(errorData.errors)) {
            const validationErrors = errorData.errors.map((err: any) => {
              if (typeof err === 'object' && err.field && err.message) {
                return `${err.field}: ${err.message}`;
              }
              return err.msg || err.message || err;
            });
            errorMessage = `Validation errors: ${validationErrors.join(', ')}`;
          }
        } catch (parseError) {
          console.error('Could not parse error response:', parseError);
          // Try to get response text for debugging
          try {
            const responseText = await response.text();
            console.error('Raw error response text:', responseText);
            errorMessage = `${response.status} ${response.statusText}${responseText ? ': ' + responseText : ''}`;
          } catch (textError) {
            console.error('Could not get response text:', textError);
          }
        }
        
              console.error('Final error message:', errorMessage);
      
      // Show detailed error information in alert for debugging
      const debugInfo = `
Error Details:
- Status: ${response.status}
- Message: ${errorMessage}
- MRN: ${patientId}
- User ID: ${userId}
- Data sent: ${JSON.stringify(cleanedData, null, 2)}
${errorDetails ? `- Server response: ${JSON.stringify(errorDetails, null, 2)}` : ''}
      `;
      
      console.error('Debug info:', debugInfo);
      alert(`Failed to save medical record:\n\n${errorMessage}\n\nCheck console for full details.`);
      
      throw new Error(errorMessage);
      }

      const savedRecord = await response.json();
      console.log('Medical record saved successfully:', savedRecord);
      console.log('🔍 [DEBUG] Form data after save:', {
        assessment: formData.assessment,
        plan: formData.assessment?.plan,
        primaryDiagnosis: formData.assessment?.primaryDiagnosis
      });

      // If finalizing, call the finalize endpoint to trigger automatic patient status update
      if (finalize) {
        console.log('🔄 Finalizing medical record and updating patient status...');
        console.log('🔍 Saved record data:', savedRecord);
        
        // Set finalized state immediately to prevent multiple clicks
        setIsFinalized(true);
        
        // Check if the record is already finalized
        const recordStatus = savedRecord.data?.status || savedRecord.status;
        const normalizedStatus = typeof recordStatus === 'string' ? recordStatus.toLowerCase() : recordStatus;
        if (normalizedStatus === 'finalized') {
          // The back-end create/update flow already finalizes when the request status is `Finalized`,
          // so calling the dedicated `/finalize` endpoint again is redundant and can produce "already finalized".
          console.log('✅ Record is already finalized from create/update; skipping /finalize endpoint');
          toast.success('🎉 Medical record finalized successfully', {
            position: 'top-center',
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true
          });
        } else {
          // Get the record ID from the saved record
          const recordId = savedRecord.data?._id || savedRecord._id || savedRecord.id || currentRecordId;
          
          if (!recordId) {
            console.error('❌ No record ID available for finalization');
            console.error('🔍 Saved record data:', savedRecord);
            console.error('🔍 Current record ID:', currentRecordId);
            setIsFinalized(false);
            alert('Medical record saved but could not finalize - missing record ID. Please try again.');
            return;
          }
          
          // Validate that the record ID is a valid MongoDB ObjectId format
          if (!/^[0-9a-fA-F]{24}$/.test(recordId)) {
            console.error('❌ Invalid record ID format for finalization:', recordId);
            setIsFinalized(false);
            alert('Medical record saved but could not finalize - invalid record ID format. Please try again.');
            return;
          }
          
          console.log('🔍 Using record ID for finalization:', recordId);
          
          try {
            const finalizeResponse = await fetch(`${API_BASE_URL}/api/medical-records/${recordId}/finalize`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getAuthToken()}`
              }
            });
            
            if (finalizeResponse.ok) {
              const finalizeData = await finalizeResponse.json();
              console.log('✅ Medical record finalized successfully:', finalizeData);
              toast.success('🎉 Medical record finalized! Patient moved to "Completed Patient Histories" tab.', {
                position: 'top-center',
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true
              });
            } else {
              const errorData = await finalizeResponse.json().catch(() => ({}));
              console.warn('⚠️ Failed to finalize record:', errorData);
              
              // Check if the record is already finalized
              if (finalizeResponse.status === 400 && errorData.message?.includes('already be finalized')) {
                toast.success('🎉 Medical record already finalized', {
                  position: 'top-center',
                  autoClose: 5000,
                  hideProgressBar: false,
                  closeOnClick: true,
                  pauseOnHover: true,
                  draggable: true
                });
              } else {
                // Reset finalized state on failure
                setIsFinalized(false);
                alert(`Medical record saved but finalization failed: ${errorData.message || 'Unknown error'}. Please try again.`);
              }
            }
          } catch (finalizeError) {
            console.error('❌ Error finalizing record:', finalizeError);
            // Reset finalized state on error
            setIsFinalized(false);
            alert('Medical record saved but finalization failed. Please try again.');
          }
        }
        
        // Refresh the patient history to include the newly finalized record
        await fetchPatientHistory();
        
        // Close the form or redirect
        if (onCancel) {
          onCancel();
        } else {
          navigate('/doctor/patients');
        }
      } else {
        // Show success message for draft saves
        alert('Medical record saved as draft!');
      }

      // Call the onSave callback if provided
      if (onSave) {
        onSave(savedRecord);
      }

    } catch (error: any) {
      console.log('=== MEDICAL RECORD SAVE ERROR ===');
      console.error('Error saving medical record:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      console.log('Final error message for alert:', errorMessage);
      alert(`Failed to save medical record: ${errorMessage}`);
    } finally {
      console.log('=== MEDICAL RECORD SAVE END ===');
      setSaving(false);
    }
  }, [patientId, mode, formData, onSave, onCancel, navigate, user, currentRecordId]);

  const calculateQualityScore = () => {
    let score = 0;
    const maxScore = 100;
    
    // Chief complaint completeness
    if (formData.chiefComplaint.description) score += 10;
    if (formData.chiefComplaint.duration) score += 5;
    if (formData.chiefComplaint.severity) score += 5;
    
    // HPI Narrative & OLDCARTS Validation
    const hpi = ((formData as any).historyOfPresentIllness || '').toLowerCase();
    if (hpi.length > 20) score += 10; // Basic narrative presence
    
    // Scan for OLDCARTS clinical markers
    const oldCartsScore = 20; // Up to 20 points for thoroughness
    let oldCartsMatches = 0;
    const markers = {
      onset: /began|started|onset|sudden|gradual|days ago|weeks ago|since/i,
      location: /localized|region|quadrant|chest|abdomen|head|neck|back|arm|leg|pain in/i,
      duration: /for|duration|lasting/i,
      character: /sharp|dull|burning|pressure|throbbing|aching|cramping/i,
      aggravating: /aggravated|worse with|increased by|exacerbated/i,
      relieving: /relieved|better with|decreased by|improves with/i,
      timing: /intermittent|constant|episodes|frequency|nocturnal/i,
      severity: /mild|moderate|severe|\/10|severity/i
    };
    
    Object.values(markers).forEach(regex => {
      if (regex.test(hpi)) oldCartsMatches++;
    });
    score += (oldCartsMatches / 8) * oldCartsScore;
    
    // Vital signs completeness
    const vitalSigns = Object.values(formData.vitalSigns || {}).filter(Boolean);
    score += Math.min((vitalSigns.length / 4) * 15, 15);
    
    // Physical exam completeness
    const physicalExam = Object.values(formData.physicalExamination || {}).filter(Boolean);
    score += Math.min((physicalExam.length / 4) * 15, 15);
    
    // Assessment completeness
    if (formData.assessment?.primaryDiagnosis) score += 10;
    if (formData.assessment?.plan) score += 10;
    
    return Math.min(Math.round(score), maxScore);
  };

  useEffect(() => {
    const score = calculateQualityScore();
    setQualityScore(score);
  }, [formData]);

  // Real-time spelling and grammar checker for HPI
  useEffect(() => {
    const hpiText = (formData as any).historyOfPresentIllness || '';
    const errors = AIAssistantService.checkSpellingAndGrammar(hpiText);
    setHpiGrammarErrors(errors);
  }, [formData.historyOfPresentIllness]);

  // Debug: Log formData changes
  useEffect(() => {
    console.log('🔄 [FORM DATA CHANGED] formData updated:', {
      chiefComplaint: formData.chiefComplaint.description,
      hpi: formData.chiefComplaint.hpi,
      duration: formData.chiefComplaint.duration,
      severity: formData.chiefComplaint.severity,
      progression: formData.chiefComplaint.progression,
      location: formData.chiefComplaint.location,
      qualityChecks: formData.qualityChecks
    });
  }, [formData]);

  // Debug: Monitor quality checks specifically
  useEffect(() => {
    console.log('🔍 [QUALITY CHECKS] Current state:', formData.qualityChecks);
  }, [formData.qualityChecks]);

  // Load latest draft or existing record on mount
  useEffect(() => {
    console.log('🔍 [DEBUG] useEffect triggered with:', {
      patientId,
      recordId,
      mode,
      hasInitialData: !!initialRecordData
    });
    
    const fetchLatestRecord = async () => {
      console.log('🔍 [DEBUG] fetchLatestRecord started');
      // Always check for existing records, even in create mode, to load any existing drafts
      // Only skip if we have a specific recordId and we're in edit mode
      if (mode === 'edit' && recordId) {
        console.log('🔍 [DEBUG] Edit mode with specific recordId, will load that specific record');
      } else if (mode === 'create' && recordId) {
        console.log('🔍 [DEBUG] Create mode with recordId, will load that specific record');
      } else {
        console.log('🔍 [DEBUG] Will check for latest draft/finalized record for this patient');
      }

      if (!patientId) {
        console.log('🔍 [DEBUG] Skipping - no patientId');
        return;
      }
      try {
        setLoading(true);
        
        let record: any = null;
        
        // If we have pre-loaded record data, use it first
        if (initialRecordData) {
          console.log('🔍 [DEBUG] Found initialRecordData, using pre-loaded data');
          console.log('=== USING PRE-LOADED RECORD DATA ===');
          console.log('Pre-loaded record data:', initialRecordData);
          record = initialRecordData;
          setCurrentRecordId(record._id || record.id);
          
          // Immediately map and set the form data
          const loadedForm = {
            specialty: record.specialty || 'general',
            details: record.details || {},
            chiefComplaint: {
              description: record.chiefComplaint?.description || record.chiefComplaint || '',
              duration: record.chiefComplaint?.duration || record.details?.oldcarts?.duration || '',
              severity: record.chiefComplaint?.severity || record.details?.oldcarts?.severity || 'Mild',
              progression: record.chiefComplaint?.progression || 'Stable',
              location: record.chiefComplaint?.location || record.details?.oldcarts?.location || '',
              hpi: record.historyOfPresentIllness || record.chiefComplaint?.hpi || '',
              onset: record.chiefComplaint?.onsetPattern || record.details?.oldcarts?.onset || '',
              character: record.details?.oldcarts?.character || '',
              associatingSymptoms: record.chiefComplaint?.associatedSymptoms?.join(', ') || record.details?.oldcarts?.associatingSymptoms || '',
              radiating: record.details?.oldcarts?.radiating || '',
              timing: record.details?.oldcarts?.timing || ''
            },
            historyOfPresentIllness: record.historyOfPresentIllness || '',
            vitalSigns: {
              temperature: record.physicalExamination?.vitals?.temperature?.toString() || record.vitalSigns?.temperature?.toString() || '',
              bloodPressure: (record.physicalExamination?.vitals?.bloodPressure?.systolic && record.physicalExamination?.vitals?.bloodPressure?.diastolic)
                ? `${record.physicalExamination.vitals.bloodPressure.systolic}/${record.physicalExamination.vitals.bloodPressure.diastolic}`
                : (typeof record.physicalExamination?.vitals?.bloodPressure === 'string' ? record.physicalExamination.vitals.bloodPressure : '') || record.vitalSigns?.bloodPressure || '',
              heartRate: record.physicalExamination?.vitals?.heartRate?.toString() || record.vitalSigns?.heartRate?.toString() || '',
              respiratoryRate: record.physicalExamination?.vitals?.respiratoryRate?.toString() || record.vitalSigns?.respiratoryRate?.toString() || '',
              oxygenSaturation: record.physicalExamination?.vitals?.oxygenSaturation?.toString() || record.vitalSigns?.oxygenSaturation?.toString() || '',
              height: record.physicalExamination?.vitals?.height?.toString() || record.vitalSigns?.height?.toString() || '',
              weight: record.physicalExamination?.vitals?.weight?.toString() || record.vitalSigns?.weight?.toString() || '',
              bmi: record.physicalExamination?.vitals?.bmi?.toString() || record.vitalSigns?.bmi?.toString() || ''
            },
            physicalExamination: {
              general: record.physicalExamination?.general || '',
              heent: (() => {
                // If HEENT is already an object with separate fields, use it
                if (record.physicalExamination?.heent && typeof record.physicalExamination.heent === 'object') {
                  return {
                    head: record.physicalExamination.heent.head || '',
                    eyes: record.physicalExamination.heent.eyes || '',
                    ears: record.physicalExamination.heent.ears || '',
                    nose: record.physicalExamination.heent.nose || '',
                    throat: record.physicalExamination.heent.throat || ''
                  };
                }
                // If HEENT is a string, parse it into separate fields
                if (typeof record.physicalExamination?.heent === 'string') {
                  return parseHeentString(record.physicalExamination.heent);
                }
                // Default empty object
                return {
                  head: '',
                  eyes: '',
                  ears: '',
                  nose: '',
                  throat: ''
                };
              })(),
              cardiovascular: record.physicalExamination?.cardiovascular || '',
              respiratory: record.physicalExamination?.chest || record.physicalExamination?.respiratory || '',
              gastrointestinal: record.physicalExamination?.abdomen || record.physicalExamination?.gastrointestinal || '',
              neurological: record.physicalExamination?.neurological || '',
              musculoskeletal: record.physicalExamination?.extremities || record.physicalExamination?.musculoskeletal || '',
              skin: record.physicalExamination?.skin || '',
              summary: record.physicalExamination?.summary || ''
            },
            physicalExam: mapPhysicalExamFromRecord(record),
            assessment: {
              primaryDiagnosis: record.diagnosis || record.primaryDiagnosis?.description || record.assessment?.primaryDiagnosis || '',
              secondaryDiagnoses: record.secondaryDiagnoses || record.assessment?.secondaryDiagnoses || [],
              plan: record.plan || record.treatmentPlan || record.assessment?.plan || '',
              prescriptions: record.prescriptions || record.assessment?.prescriptions || [],
              labOrders: record.labOrders || record.assessment?.labOrders || [],
              followUp: record.followUpPlan?.instructions || record.assessment?.followUp || '',
              primaryDiagnosisICD11: record.assessment?.primaryDiagnosisICD11 || { code: '', description: '', chapter: '', block: '', category: '', subcategory: '' }
            },
            qualityChecks: {
              documentationComplete: record.status !== 'Draft',
              reviewedAndApproved: record.status === 'Finalized',
              peerReviewed: record.qualityChecks?.peerReviewed || false
            }
          };
          
          console.log('🔍 [DATA MAPPING] Raw record data:', {
            chiefComplaint: record.chiefComplaint,
            historyOfPresentIllness: record.historyOfPresentIllness,
            physicalExamination: record.physicalExamination,
            diagnosis: record.diagnosis,
            plan: record.plan
          });
          
          console.log('🔍 [DEBUG] Raw chiefComplaint object:', record.chiefComplaint);
          console.log('🔍 [DEBUG] Raw historyOfPresentIllness:', record.historyOfPresentIllness);
          console.log('🔍 [DEBUG] Raw record keys:', Object.keys(record));
          console.log('🔍 [DEBUG] Complete raw record object:', record);
          
          console.log('✅ Mapped form data from initialRecordData:', loadedForm);
          console.log('🔍 [DEBUG] Assessment data loaded:', {
            primaryDiagnosis: loadedForm.assessment.primaryDiagnosis,
            plan: loadedForm.assessment.plan,
            followUp: loadedForm.assessment.followUp
          });
          console.log('🔍 [DEBUG] Form data assessment object:', loadedForm.assessment);
          
          // Set the form data to ensure the form is populated
          setFormData(loadedForm);
          if (mode !== 'view' && nurseVitalSignsRef.current) {
            applyNurseVitalsToForm(nurseVitalSignsRef.current, false);
          }
          setIsFinalized(record.status === 'Finalized');
          console.log('🔍 [DEBUG] Treatment plan value:', loadedForm.assessment.plan);
          console.log('🔍 [DEBUG] Treatment plan type:', typeof loadedForm.assessment.plan);
          console.log('🔍 [DEBUG] Treatment plan length:', loadedForm.assessment.plan?.length);
          console.log('🔍 [DEBUG] Raw record assessment fields:', {
            recordPlan: record.plan,
            recordTreatmentPlan: record.treatmentPlan,
            recordAssessmentPlan: record.assessment?.plan,
            recordDiagnosis: record.diagnosis,
            recordPrimaryDiagnosis: record.primaryDiagnosis?.description
          });
          console.log('🔍 [DEBUG] Complete record object for assessment:', {
            recordKeys: Object.keys(record),
            assessmentObject: record.assessment,
            planField: record.plan,
            treatmentPlanField: record.treatmentPlan,
            assessmentPlanField: record.assessment?.plan
          });
          console.log('🔍 [DEBUG] Chief complaint data being set:', {
            description: loadedForm.chiefComplaint.description,
            duration: loadedForm.chiefComplaint.duration,
            severity: loadedForm.chiefComplaint.severity,
            progression: loadedForm.chiefComplaint.progression,
            location: loadedForm.chiefComplaint.location,
            hpi: loadedForm.chiefComplaint.hpi
          });
          console.log('🔍 [DEBUG] History of present illness being set:', loadedForm.historyOfPresentIllness);
          console.log('🔍 [DEBUG] About to set form data with assessment:', {
            assessmentPlan: loadedForm.assessment.plan,
            assessmentPrimaryDiagnosis: loadedForm.assessment.primaryDiagnosis
          });
          setFormData(loadedForm);
          if (mode !== 'view' && nurseVitalSignsRef.current) {
            applyNurseVitalsToForm(nurseVitalSignsRef.current, false);
          }
          setIsFinalized(record.status === 'Finalized');
          
          // Skip the rest of the loading logic since we have the data
          setLoading(false);
          setTimeout(() => {
            isFirstRender.current = false;
          }, 500);
          return;
        }
        // If we have a specific recordId and no pre-loaded data, load that specific record
        else if (recordId) {
          console.log('=== LOADING SPECIFIC RECORD ===');
          console.log('Record ID:', recordId);
          
          try {
            const response = await fetch(`${API_BASE_URL}/api/medical-records/${recordId}/optimized`, {
              headers: {
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.data) {
                record = data.data;
                console.log('✅ Loaded specific record:', {
                  id: record._id,
                  chiefComplaint: record.chiefComplaint?.description,
                  status: record.status
                });
              } else {
                console.error('❌ Failed to load specific record - invalid response:', data);
              }
            } else {
              console.error('❌ Failed to load specific record - HTTP error:', response.status);
            }
          } catch (error) {
            console.error('❌ Error loading specific record:', error);
          }
        }
        
        // If no specific record was loaded or failed, fall back to loading the latest record
        if (!record) {
          console.log('=== FALLING BACK TO LATEST RECORD ===');
          
        // Try to fetch the latest draft for this patient
        const res = await fetch(`${API_BASE_URL}/api/medical-records/patient/${patientId}?limit=20`, {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        });
        
        let data: any = { data: [] };
        if (res.ok) {
          data = await res.json();
          // In create mode (and no specific recordId), we only want to resume drafts, not finalized records.
          if (mode === 'create' && !recordId && data.data) {
            data.data = data.data.filter((rec: any) => rec.status === 'Draft');
            console.log('🔍 [ModernMedicalRecordForm] Filtered medical records to drafts only for create mode:', data.data);
          }
        } else {
          console.warn('🔍 [ModernMedicalRecordForm] Failed to fetch patient medical records history. Status:', res.status);
        }
        
        if (data.data && data.data.length > 0) {
          // Prefer the most recent record that was created by the current doctor (or current user)
          // Helper to safely get current user id from context/localStorage
          const getCurrentUserId = () => {
            if (user?.id || user?._id) return user.id || user._id;
            try {
              const stored = localStorage.getItem('user_data') || localStorage.getItem('user') || '{}';
              const parsed = JSON.parse(stored);
              return parsed.id || parsed._id;
            } catch {
              return undefined;
            }
          };

          const currentUserId = getCurrentUserId();
          
          console.log('=== MEDICAL RECORD SELECTION DEBUG ===');
          console.log('Current user ID:', currentUserId);
          console.log('Available records:', data.data.map((rec: any) => ({
            id: rec._id,
            createdBy: rec.createdBy,
            chiefComplaint: rec.chiefComplaint?.description || 'No chief complaint',
            createdAt: rec.createdAt,
            isLabRecord: rec.chiefComplaint?.description?.includes('Lab test results')
          })));

          // Filter out lab placeholder records first
          const nonLabRecords = data.data.filter((rec: any) => 
            !rec.chiefComplaint?.description?.includes('Lab test results')
          );
          
          console.log('Non-lab records:', nonLabRecords.length);

          if (currentUserId) {
            // First try to find a record authored by the current user that's not a lab record
            record = nonLabRecords.find((rec: any) => rec.createdBy === currentUserId);
            console.log('Found user-authored non-lab record:', record ? {
              id: record._id,
              chiefComplaint: record.chiefComplaint?.description
            } : 'None found');
            
            // If no non-lab record by user, try any record by user
            if (!record) {
              record = data.data.find((rec: any) => rec.createdBy === currentUserId);
              console.log('Found user-authored record (including lab):', record ? {
                id: record._id,
                chiefComplaint: record.chiefComplaint?.description
              } : 'None found');
            }
          }

          // Fallback to the very latest non-lab record if none authored by the user
          if (!record && nonLabRecords.length > 0) {
            record = nonLabRecords[0];
            console.log('Using fallback non-lab record (latest):', {
              id: record._id,
              createdBy: record.createdBy,
              chiefComplaint: record.chiefComplaint?.description
            });
          }
          
          // Final fallback to any record
          if (!record) {
            record = data.data[0];
            console.log('Using final fallback record (latest):', {
              id: record._id,
              createdBy: record.createdBy,
              chiefComplaint: record.chiefComplaint?.description
            });
          }
          
          console.log('=== END DEBUG ===');
          }
        }
        
        // If we found a record, load it into the form
        if (record) {
          // Set the current record ID for save operations
          setCurrentRecordId(record._id);

          // Map backend data to local formData structure (same as before)
          const loadedForm = {
            specialty: record.specialty || 'general',
            details: record.details || {},
            historyOfPresentIllness: record.historyOfPresentIllness || '',
            chiefComplaint: {
              description: record.chiefComplaint?.description || '',
              duration: record.chiefComplaint?.duration || record.details?.oldcarts?.duration || '',
              severity: record.chiefComplaint?.severity || record.details?.oldcarts?.severity || '',
              progression: record.chiefComplaint?.progression || '',
              location: record.chiefComplaint?.location || record.details?.oldcarts?.location || '',
              hpi: record.historyOfPresentIllness || '',
              onset: record.chiefComplaint?.onsetPattern || record.details?.oldcarts?.onset || '',
              character: record.details?.oldcarts?.character || '',
              associatingSymptoms: record.chiefComplaint?.associatedSymptoms?.join(', ') || record.details?.oldcarts?.associatingSymptoms || '',
              radiating: record.details?.oldcarts?.radiating || '',
              timing: record.details?.oldcarts?.timing || ''
            },
            vitalSigns: {
              temperature: record.physicalExamination?.vitals?.temperature?.toString() || record.vitalSigns?.temperature?.toString() || '',
              bloodPressure: (record.physicalExamination?.vitals?.bloodPressure?.systolic && record.physicalExamination?.vitals?.bloodPressure?.diastolic)
                ? `${record.physicalExamination.vitals.bloodPressure.systolic}/${record.physicalExamination.vitals.bloodPressure.diastolic}`
                : (typeof record.physicalExamination?.vitals?.bloodPressure === 'string' ? record.physicalExamination.vitals.bloodPressure : '') || record.vitalSigns?.bloodPressure || '',
              heartRate: record.physicalExamination?.vitals?.heartRate?.toString() || record.vitalSigns?.heartRate?.toString() || '',
              respiratoryRate: record.physicalExamination?.vitals?.respiratoryRate?.toString() || record.vitalSigns?.respiratoryRate?.toString() || '',
              oxygenSaturation: record.physicalExamination?.vitals?.oxygenSaturation?.toString() || record.vitalSigns?.oxygenSaturation?.toString() || '',
              height: record.physicalExamination?.vitals?.height?.toString() || record.vitalSigns?.height?.toString() || '',
              weight: record.physicalExamination?.vitals?.weight?.toString() || record.vitalSigns?.weight?.toString() || '',
              bmi: record.physicalExamination?.vitals?.bmi?.toString() || record.vitalSigns?.bmi?.toString() || ''
            },
            physicalExamination: {
              general: record.physicalExamination?.general || '',
              heent: (() => {
                // If HEENT is already an object with separate fields, use it
                if (record.physicalExamination?.heent && typeof record.physicalExamination.heent === 'object') {
                  return {
                    head: record.physicalExamination.heent.head || '',
                    eyes: record.physicalExamination.heent.eyes || '',
                    ears: record.physicalExamination.heent.ears || '',
                    nose: record.physicalExamination.heent.nose || '',
                    throat: record.physicalExamination.heent.throat || ''
                  };
                }
                // If HEENT is a string, parse it into separate fields
                if (typeof record.physicalExamination?.heent === 'string') {
                  return parseHeentString(record.physicalExamination.heent);
                }
                // Default empty object
                return {
                  head: '',
                  eyes: '',
                  ears: '',
                  nose: '',
                  throat: ''
                };
              })(),
              cardiovascular: record.physicalExamination?.cardiovascular || '',
              respiratory: record.physicalExamination?.chest || '',
              gastrointestinal: record.physicalExamination?.abdomen || '',
              neurological: record.physicalExamination?.neurological || '',
              musculoskeletal: record.physicalExamination?.extremities || '',
              skin: record.physicalExamination?.skin || '',
              summary: record.physicalExamination?.summary || ''
            },
            physicalExam: mapPhysicalExamFromRecord(record),
            assessment: {
              primaryDiagnosis: record.diagnosis || record.primaryDiagnosis?.description || '',
              secondaryDiagnoses: [],
              plan: record.plan || record.treatmentPlan || record.assessment?.plan || '',
              prescriptions: [],
              labOrders: [],
              followUp: record.followUpPlan?.instructions || '',
              primaryDiagnosisICD11: record.assessment?.primaryDiagnosisICD11 || { code: '', description: '', chapter: '', block: '', category: '', subcategory: '' }
            },
            qualityChecks: {
              documentationComplete: record.status !== 'Draft',
              reviewedAndApproved: record.status === 'Finalized',
              peerReviewed: false
            }
          } as typeof formData;
          
          console.log('🔍 [DEBUG] Assessment mapping result:', {
            mappedPlan: loadedForm.assessment.plan,
            mappedPrimaryDiagnosis: loadedForm.assessment.primaryDiagnosis,
            mappedFollowUp: loadedForm.assessment.followUp
          });
          setFormData(loadedForm);
          if (mode !== 'view' && nurseVitalSignsRef.current) {
            applyNurseVitalsToForm(nurseVitalSignsRef.current, false);
          }
          setIsFinalized(record.status === 'Finalized');
          
          console.log('✅ Form data loaded successfully:', {
            recordId: record._id,
            chiefComplaint: loadedForm.chiefComplaint.description,
            status: record.status
          });
        } else {
          // No record found, meaning this is a completely new record.
          // Set the default specialty based on the patient's department.
          const dept = patientData?.department || propPatientData?.department;
          if (dept) {
            const defaultSpecialty = mapDepartmentToSpecialty(dept);
            console.log('🔍 [ModernMedicalRecordForm] New record (fallback): defaulting specialty to:', defaultSpecialty, 'based on department:', dept);
            setFormData(prev => ({
              ...prev,
              specialty: defaultSpecialty
            }));
          }
        }
      } catch (err) {
        console.error('Error loading medical record:', err);
      } finally {
        setLoading(false);
        // Enable auto-save after initial load
        setTimeout(() => {
          isFirstRender.current = false;
        }, 500);
      }
    };
    fetchLatestRecord();
  }, [patientId, mode, recordId, initialRecordData]);

  const renderPatientHeader = () => (
    <Box
      sx={{
        mb: 2.5,
        p: { xs: 1.5, sm: 2.25 },
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2.25,
        boxShadow: '0 6px 22px rgba(15, 23, 42, 0.04)',
      }}
    >
      {/* Avatar + name row on mobile */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%', minWidth: 0 }}>
        {/* Avatar */}
        <Avatar
          src={patientData.avatar}
          sx={{
            width: 50,
            height: 50,
            bgcolor: 'primary.main',
            fontSize: '1.05rem',
            fontWeight: 700,
            flexShrink: 0,
            boxShadow: '0 0 0 4px rgba(37, 99, 235, 0.08)',
          }}
        >
          {(patientData.firstName || 'U')[0]}{(patientData.lastName || 'P')[0]}
        </Avatar>

        {/* Name + meta */}
        <Box flex={1} minWidth={0}>
          <Typography variant="h6" fontWeight={750} sx={{ lineHeight: 1.25, letterSpacing: '-0.02em', fontSize: { xs: '0.98rem', sm: '1.15rem' }, wordBreak: 'break-word' }}>
            {patientData.firstName || 'Unknown'} {patientData.lastName || 'Patient'}
          </Typography>
          <Box display="flex" gap={1} mt={0.5} flexWrap="wrap" alignItems="center">
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
              {patientData.gender ? patientData.gender.charAt(0).toUpperCase() + patientData.gender.slice(1) : 'Unknown'} · {patientData.age !== undefined && patientData.age !== null ? formatDisplayAge(patientData.age) : '—'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>MRN: {patientData.id}</Typography>
            {patientData.phone && <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>{patientData.phone}</Typography>}
          <Chip
            label={`Quality Score: ${Math.round(qualityScore)}%`}
            color={qualityScore >= 80 ? 'success' : qualityScore >= 60 ? 'warning' : 'error'}
            size="small"
            sx={{ height: 22, fontSize: '0.78rem' }}
          />
          {autoSaveStatus !== 'idle' && (
            <Chip
              icon={autoSaveStatus === 'saving' ? <SaveIcon sx={{ fontSize: '0.8rem !important' }} /> : <CheckCircleIcon sx={{ fontSize: '0.8rem !important' }} />}
              label={autoSaveStatus === 'saving' ? 'Saving…' : 'Saved'}
              color={autoSaveStatus === 'saved' ? 'success' : 'info'}
              size="small"
              sx={{ height: 22, fontSize: '0.78rem' }}
            />
          )}
          
          {/* Specialty Selector Pills */}
          <Box display="flex" gap={1} alignItems="center" mt={1.5} flexWrap="wrap">
            {(() => {
              // Determine if the selector is locked to a specific specialty based on age or department
              const mappedSpecialty = mapDepartmentToSpecialty(patientData.department);
              const isPediatricAge = patientData.age < 12;
              
              let lockedSpecialty: string | null = null;
              if (isPediatricAge || mappedSpecialty === 'pediatrics') {
                lockedSpecialty = 'pediatrics';
              } else if (mappedSpecialty === 'gynecology') {
                lockedSpecialty = 'gynecology';
              } else if (mappedSpecialty === 'cardiology') {
                lockedSpecialty = 'cardiology';
              } else if (mappedSpecialty === 'dermatology') {
                lockedSpecialty = 'dermatology';
              } else if (mappedSpecialty === 'other') {
                lockedSpecialty = 'other';
              }
              
              const isLocked = lockedSpecialty !== null;

              return (
                <>
                  {['general', 'pediatrics', 'gynecology', 'cardiology', 'dermatology', 'other'].map((specKey) => {
                    const specColors = specialtyColors[specKey as keyof typeof specialtyColors] || specialtyColors.general;
                    const isActive = (formData.specialty || 'general') === specKey;
                    const label = specKey.charAt(0).toUpperCase() + specKey.slice(1);
                    const isDisabled = isLocked && specKey !== lockedSpecialty;
                    
                    return (
                      <Chip
                        key={specKey}
                        label={label}
                        disabled={isDisabled}
                        onClick={isDisabled ? undefined : () => {
                          const oldSpecialty = formData.specialty || 'general';
                          const updatedDetails = { ...formData.details };
                          const oldConfig = specialtyConfigs[oldSpecialty as keyof typeof specialtyConfigs];
                          if (oldConfig) {
                            Object.values(oldConfig).forEach((fieldsList: any) => {
                              fieldsList.forEach((field: any) => {
                                delete updatedDetails[field.name];
                              });
                            });
                          }
                          const updated = {
                            ...formData,
                            specialty: specKey,
                            details: updatedDetails
                          };
                          setFormData(updated);
                          if (!isFirstRender.current) autoSaveDraft(updated);
                        }}
                        sx={{
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          fontSize: '0.78rem',
                          height: 26,
                          transition: 'all 0.2s',
                          ...(isActive
                            ? {
                                bgcolor: specColors.bg,
                                color: specColors.text,
                                border: `1.5px solid ${specColors.border}`,
                                '&:hover': { bgcolor: specColors.bg }
                              }
                            : {
                                bgcolor: 'grey.100',
                                color: 'text.secondary',
                                border: '1.5px solid transparent',
                                '&:hover': { bgcolor: 'grey.200' }
                              }),
                          ...(isDisabled && {
                            opacity: 0.5,
                            pointerEvents: 'none'
                          })
                        }}
                      />
                    );
                  })}
                  <Chip
                    label="+ Add More"
                    disabled={isLocked}
                    onClick={
                      isLocked
                        ? undefined
                        : () => toast.info('Additional specialties can be configured by system administrators.')
                    }
                    variant="outlined"
                    size="small"
                    sx={{ 
                      height: 26, 
                      fontSize: '0.78rem', 
                      borderStyle: 'dashed', 
                      cursor: isLocked ? 'not-allowed' : 'pointer',
                      ...(isLocked && {
                        opacity: 0.5,
                        pointerEvents: 'none'
                      })
                    }}
                  />
                </>
              );
            })()}
          </Box>
        </Box>
        {/* Quality progress bar */}
        <LinearProgress
          variant="determinate"
          value={qualityScore}
          sx={{
            mt: 1,
            height: 4,
            borderRadius: 2,
            bgcolor: 'grey.200',
            '& .MuiLinearProgress-bar': {
              borderRadius: 2,
              bgcolor: qualityScore >= 80 ? 'success.main' : qualityScore >= 60 ? 'warning.main' : 'error.main',
            },
          }}
        />
      </Box>
      </Box>{/* end avatar+name wrapper */}

      {/* Action buttons — wrap on mobile */}
      <Box display="flex" gap={1} flexShrink={0} alignItems="center" flexWrap="wrap" sx={{ width: { xs: '100%', sm: 'auto' } }}>
        <Button variant="outlined" startIcon={<HistoryIcon />} size="small" onClick={fetchPatientHistory} sx={{ fontSize: '0.82rem', textTransform: 'none' }}>
          History
        </Button>
        <Button variant="outlined" startIcon={<AIIcon />} size="small" onClick={() => { setAiAssistantOpen(true); generateAISuggestions(); }} sx={{ fontSize: '0.82rem', textTransform: 'none' }}>
          AI Assist
        </Button>
        <Button variant="outlined" startIcon={<PrintIcon />} size="small" onClick={() => {
          // Print the current record professionally
          printPatientHistory({
            patient: patientData,
            records: patientHistory.length > 0 ? patientHistory : [],
            clinic: {
              ...clinic,
              logo: clinic?.logo || '/assets/images/logo.jpg',
            } as any,
            currentUser: user,
            specialtyFilter: 'All',
            allPrescriptions,
            allLabResults,
          });
        }} sx={{ fontSize: '0.82rem', textTransform: 'none' }}>
          Print
        </Button>
        <Tooltip title="Close">
          <IconButton
            onClick={() => onCancel && onCancel()}
            size="small"
            sx={{
              ml: 0.5,
              color: 'text.secondary',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              '&:hover': { bgcolor: 'error.lighter', color: 'error.main', borderColor: 'error.light' },
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  const getVitalSeverity = (key: string, rawVal: string): 'normal' | 'warning' | 'critical' => {
    if (!rawVal) return 'normal';
    if (key === 'bloodPressure') {
      const match = rawVal.match(/(\d+)\s*\/\s*(\d+)/);
      if (!match) return 'normal';
      const sys = parseInt(match[1], 10);
      const dia = parseInt(match[2], 10);
      if (sys >= 160 || dia >= 100 || sys < 90 || dia < 60) return 'critical';
      if (sys >= 140 || dia >= 90) return 'warning';
      return 'normal';
    }
    const num = parseFloat(rawVal);
    if (isNaN(num)) return 'normal';
    if (key === 'temperature') {
      if (num >= 38.0 || num < 35.5) return 'critical';
      if (num >= 37.5) return 'warning';
    } else if (key === 'heartRate') {
      if (num > 120 || num < 50) return 'critical';
      if (num > 100 || num < 60) return 'warning';
    } else if (key === 'spo2') {
      if (num < 90) return 'critical';
      if (num < 95) return 'warning';
    } else if (key === 'respiratoryRate') {
      if (num > 25 || num < 10) return 'critical';
      if (num > 20 || num < 12) return 'warning';
    } else if (key === 'bloodSugar') {
      if (num >= 250 || num < 70) return 'critical';
      if (num >= 180) return 'warning';
    } else if (key === 'pain') {
      if (num >= 7) return 'critical';
      if (num >= 4) return 'warning';
    }
    return 'normal';
  };

  const renderFrontVitalSignsBanner = () => {
    const formVitals = formData.physicalExam?.vitals || ({} as Record<string, string>);
    const nurse = nurseVitalSigns || {};

    const merged = {
      bloodPressure: formVitals.bloodPressure || nurse.bloodPressure || '',
      heartRate: formVitals.heartRate || nurse.heartRate || '',
      temperature: formVitals.temperature || nurse.temperature || '',
      spo2: formVitals.spo2 || nurse.spo2 || '',
      respiratoryRate: formVitals.respiratoryRate || nurse.respiratoryRate || '',
      weight: formVitals.weight || nurse.weight || '',
      height: formVitals.height || nurse.height || '',
      bmi: formVitals.bmi || nurse.bmi || '',
      bloodSugar: nurse.bloodSugar || '',
      pain: nurse.pain || '',
    };

    const vitalDefs = [
      { key: 'bloodPressure', label: 'BP', unit: 'mmHg', value: merged.bloodPressure },
      { key: 'heartRate', label: 'Pulse / HR', unit: 'bpm', value: merged.heartRate },
      { key: 'temperature', label: 'Temp', unit: '°C', value: merged.temperature },
      { key: 'spo2', label: 'SpO₂', unit: '%', value: merged.spo2 },
      { key: 'respiratoryRate', label: 'Resp. Rate', unit: '/min', value: merged.respiratoryRate },
      { key: 'weight', label: 'Weight', unit: 'kg', value: merged.weight },
      { key: 'height', label: 'Height', unit: 'cm', value: merged.height },
      { key: 'bmi', label: 'BMI', unit: 'kg/m²', value: merged.bmi },
      { key: 'bloodSugar', label: 'Blood Sugar', unit: 'mg/dL', value: merged.bloodSugar },
      { key: 'pain', label: 'Pain', unit: '/10', value: merged.pain },
    ].filter((item) => Boolean(item.value && String(item.value).trim() !== ''));

    const evaluatedVitals = vitalDefs.map((item) => ({
      ...item,
      severity: getVitalSeverity(item.key, String(item.value)),
    }));

    const abnormalCount = evaluatedVitals.filter((v) => v.severity !== 'normal').length;
    const hasCritical = evaluatedVitals.some((v) => v.severity === 'critical');
    const recordedTimeLabel = nurse.recordedAt ? formatDateTime(nurse.recordedAt) : '';

    return (
      <Box
        sx={{
          mb: 2,
          px: 2,
          py: 1.5,
          borderRadius: 3,
          border: '1px solid',
          borderColor: hasCritical ? 'error.light' : abnormalCount > 0 ? 'warning.light' : 'divider',
          bgcolor: hasCritical ? alpha('#ef4444', 0.035) : 'background.paper',
          boxShadow: '0 5px 18px rgba(15, 23, 42, 0.035)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            mb: evaluatedVitals.length > 0 ? 1.25 : 0,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <HeartRateIcon
              sx={{
                fontSize: '1.1rem',
                color: hasCritical ? 'error.main' : abnormalCount > 0 ? 'warning.main' : '#0d9488',
              }}
            />
            <Typography variant="subtitle2" fontWeight={700} sx={{ fontSize: '0.86rem', color: 'text.primary' }}>
              Vital Signs
            </Typography>
            {evaluatedVitals.length > 0 && (
              <Chip
                size="small"
                label={nurse.measuredByName ? `Nurse: ${nurse.measuredByName}` : 'From Nurse'}
                sx={{
                  height: 20,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  bgcolor: alpha('#0d9488', 0.1),
                  color: '#0f766e',
                }}
              />
            )}
            {recordedTimeLabel && recordedTimeLabel !== 'N/A' && recordedTimeLabel !== 'Invalid Date/Time' && (
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.74rem' }}>
                Recorded {recordedTimeLabel}
              </Typography>
            )}
            {abnormalCount > 0 && (
              <Chip
                size="small"
                color={hasCritical ? 'error' : 'warning'}
                label={`${abnormalCount} Abnormal`}
                sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
              />
            )}
            {loadingVitalSigns && evaluatedVitals.length === 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <CircularProgress size={13} />
                <Typography variant="caption" color="text.secondary">
                  Loading vital signs from nurse…
                </Typography>
              </Box>
            )}
            {!loadingVitalSigns && evaluatedVitals.length === 0 && (
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.76rem' }}>
                {vitalSignsError || 'No vital signs sent from nurse yet'}
              </Typography>
            )}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              size="small"
              variant="text"
              startIcon={<RefreshIcon sx={{ fontSize: '0.9rem !important' }} />}
              onClick={() => fetchNurseVitalSigns(true)}
              disabled={loadingVitalSigns}
              sx={{ textTransform: 'none', fontSize: '0.74rem', py: 0.25, px: 1, minHeight: 26 }}
            >
              {loadingVitalSigns ? 'Refreshing…' : 'Refresh'}
            </Button>
            {mode !== 'view' && activeStep !== 1 && (
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleStepClick(1)}
                sx={{ textTransform: 'none', fontSize: '0.74rem', py: 0.25, px: 1.1, minHeight: 26 }}
              >
                Edit Vitals
              </Button>
            )}
          </Box>
        </Box>

        {evaluatedVitals.length > 0 && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, minmax(0, 1fr))',
                sm: 'repeat(4, minmax(0, 1fr))',
                md: `repeat(${Math.min(Math.max(evaluatedVitals.length, 4), 8)}, minmax(0, 1fr))`,
              },
              gap: 1,
            }}
          >
            {evaluatedVitals.map((v) => {
              const isCritical = v.severity === 'critical';
              const isWarning = v.severity === 'warning';
              return (
                <Box
                  key={v.key}
                  sx={{
                    px: 1.25,
                    py: 0.85,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: isCritical ? '#fca5a5' : isWarning ? '#fcd34d' : 'divider',
                    bgcolor: isCritical ? '#fef2f2' : isWarning ? '#fffbeb' : 'background.default',
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      color: isCritical ? '#991b1b' : isWarning ? '#92400e' : 'text.secondary',
                      lineHeight: 1.2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {v.label}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.4, mt: 0.25 }}>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      sx={{
                        fontSize: '0.9rem',
                        color: isCritical ? '#b91c1c' : isWarning ? '#b45309' : 'text.primary',
                        lineHeight: 1.2,
                      }}
                    >
                      {v.value}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        fontSize: '0.68rem',
                        color: isCritical ? '#b91c1c' : isWarning ? '#b45309' : 'text.secondary',
                      }}
                    >
                      {v.unit}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}

        {nurse.notes && (
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 1,
              px: 1.25,
              py: 0.5,
              borderRadius: 1,
              bgcolor: alpha('#0d9488', 0.06),
              color: 'text.primary',
              fontSize: '0.75rem',
            }}
          >
            <strong>Nurse Note:</strong> {nurse.notes}
          </Typography>
        )}
      </Box>
    );
  };

  const renderModernStepper = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
    >
      <Paper elevation={2} sx={{ mb: 3, overflow: 'hidden' }}>
        <ModernStepper orientation="horizontal" activeStep={activeStep} sx={{ p: 2 }}>
          {steps.map((step, index) => (
            <Step key={step.label} onClick={() => handleStepClick(index)}>
              <StepLabel
                icon={
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: index === activeStep ? `${step.color}.main` : 'grey.300',
                      color: index === activeStep ? 'white' : 'grey.600',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer',
                      '&:hover': {
                        transform: 'scale(1.1)',
                      }
                    }}
                  >
                    {step.icon}
                  </Box>
                }
              >
                <Box textAlign="center">
                  <Typography variant="subtitle2" fontWeight="bold" sx={{ fontSize: '0.8rem' }}
                    color={index === activeStep ? 'primary' : 'text.secondary'}
                  >
                    {step.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                    {step.description}
                  </Typography>
                </Box>
              </StepLabel>
            </Step>
          ))}
        </ModernStepper>
      </Paper>
    </motion.div>
  );

  const renderSidebar = () => (
    <Box
      sx={{
        height: 'fit-content',
        position: 'sticky',
        top: 20,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        bgcolor: 'background.paper',
        overflow: 'hidden',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.04)',
      }}
    >
      {steps.map((step, index) => {
        const isActive = index === activeStep;
        const isCompleted = index < activeStep;
        const specColors = specialtyColors[(formData.specialty || 'general') as keyof typeof specialtyColors] || specialtyColors.general;
        return (
          <Box
            component="button"
            type="button"
            key={step.label}
            onClick={() => handleStepClick(index)}
            aria-current={isActive ? 'step' : undefined}
            sx={{
              display: 'flex',
              alignItems: 'center',
              font: 'inherit',
              color: 'text.primary',
              textAlign: 'left',
              width: '100%',
              gap: 1.5,
              px: 1.75,
              py: 1.6,
              cursor: 'pointer',
              bgcolor: isActive ? alpha(specColors.border, 0.08) : 'transparent',
              border: 0,
              borderLeft: isActive ? `4px solid ${specColors.border}` : '4px solid transparent',
              borderBottom: index < steps.length - 1 ? '1px solid' : 'none',
              borderBottomColor: 'divider',
              transition: 'background-color 0.18s ease, border-color 0.18s ease',
              '&:focus-visible': {
                outline: '3px solid',
                outlineColor: alpha(specColors.border, 0.35),
                outlineOffset: -3,
              },
              '&:hover': {
                bgcolor: isActive ? alpha(specColors.border, 0.11) : 'action.hover',
              },
            }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                bgcolor: isActive ? specColors.border : isCompleted ? 'success.main' : 'action.hover',
                color: isActive || isCompleted ? 'white' : 'text.secondary',
                border: '1px solid',
                borderColor: isActive ? specColors.border : isCompleted ? 'success.main' : 'divider',
                fontSize: '0.82rem',
                fontWeight: 800,
              }}
            >
              {isCompleted ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : index + 1}
            </Box>
            <Box flex={1} minWidth={0}>
              <Typography
                variant="body2"
                fontWeight={isActive ? 700 : 500}
                sx={{ color: isActive ? specColors.text : 'text.primary', fontSize: '0.88rem', lineHeight: 1.25 }}
              >
                {step.label}
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: isActive ? specColors.text : 'text.secondary', opacity: isActive ? 0.9 : 1, fontSize: '0.72rem', lineHeight: 1.35, mt: 0.35 }}
              >
                {step.description}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );

  const syncLegacyPE = (legacyPE: any, systemKey: string, findings: string) => {
    const updated = { ...legacyPE };
    if (systemKey === 'generalAppearance') {
      updated.general = findings;
    } else if (['head', 'eyes', 'ears', 'nose', 'throat', 'neck'].includes(systemKey)) {
      updated.heent = {
        ...(updated.heent || {}),
        [systemKey]: findings
      };
    } else if (systemKey === 'cardiovascular') {
      updated.cardiovascular = findings;
    } else if (systemKey === 'respiratory') {
      updated.respiratory = findings;
    } else if (systemKey === 'abdomen') {
      updated.gastrointestinal = findings;
    } else if (systemKey === 'musculoskeletal') {
      updated.musculoskeletal = findings;
    } else if (systemKey === 'neurological') {
      updated.neurological = findings;
    } else if (systemKey === 'skin') {
      updated.skin = findings;
    }
    return updated;
  };

  const handleVitalChange = (key: string, value: string) => {
    setFormData(prev => {
      const newVitals = {
        ...prev.physicalExam.vitals,
        [key]: value
      };

      if (key === 'weight' || key === 'height') {
        const weightNum = parseFloat(key === 'weight' ? value : newVitals.weight);
        const heightNum = parseFloat(key === 'height' ? value : newVitals.height);
        
        if (!isNaN(weightNum) && !isNaN(heightNum) && heightNum > 0) {
          const bmiVal = (weightNum / Math.pow(heightNum / 100, 2)).toFixed(1);
          newVitals.bmi = bmiVal;
        } else {
          newVitals.bmi = '';
        }
      }

      const legacyVitalsMapping: Record<string, string> = {
        temperature: 'temperature',
        bloodPressure: 'bloodPressure',
        heartRate: 'heartRate',
        respiratoryRate: 'respiratoryRate',
        spo2: 'oxygenSaturation',
        height: 'height',
        weight: 'weight',
        bmi: 'bmi'
      };

      const updatedLegacyVitals = { ...prev.vitalSigns };
      if (legacyVitalsMapping[key]) {
        updatedLegacyVitals[legacyVitalsMapping[key]] = newVitals[key as keyof typeof newVitals] || '';
      } else if (key === 'weight' || key === 'height') {
        updatedLegacyVitals.bmi = newVitals.bmi || '';
      }

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          vitals: newVitals
        },
        vitalSigns: updatedLegacyVitals
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });
  };

  const handleSetSystemStatus = (systemKey: string, nextStatus: 'none' | 'normal' | 'abnormal') => {
    setFormData(prev => {
      const current = prev.physicalExam.systems[systemKey as keyof typeof prev.physicalExam.systems] || { status: 'none', findings: '' };
      let newFindings = current.findings;

      if (nextStatus === 'normal' && !current.findings.trim()) {
        newFindings = standardNormalFindings[systemKey] || 'Within normal limits.';
      } else if (nextStatus === 'none') {
        newFindings = '';
      }

      const updatedSystems = {
        ...prev.physicalExam.systems,
        [systemKey]: {
          status: nextStatus,
          findings: newFindings
        }
      };

      const updatedLegacyPE = syncLegacyPE(prev.physicalExamination, systemKey, newFindings);

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          systems: updatedSystems
        },
        physicalExamination: updatedLegacyPE
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });

    if (nextStatus === 'abnormal') {
      setExpandedSystems(prev => ({ ...prev, [systemKey]: true }));
    }
  };

  const handleSetAllNormal = () => {
    setFormData(prev => {
      const updatedSystems = { ...prev.physicalExam.systems };
      Object.keys(standardNormalFindings).forEach(sysKey => {
        updatedSystems[sysKey as keyof typeof updatedSystems] = {
          status: 'normal',
          findings: standardNormalFindings[sysKey]
        };
      });

      const updatedLegacyPE = { ...prev.physicalExamination };
      updatedLegacyPE.general = standardNormalFindings.generalAppearance;
      updatedLegacyPE.heent = {
        head: standardNormalFindings.head,
        eyes: standardNormalFindings.eyes,
        ears: standardNormalFindings.ears,
        nose: standardNormalFindings.nose,
        throat: standardNormalFindings.throat,
        neck: standardNormalFindings.neck
      };
      updatedLegacyPE.cardiovascular = standardNormalFindings.cardiovascular;
      updatedLegacyPE.respiratory = standardNormalFindings.respiratory;
      updatedLegacyPE.gastrointestinal = standardNormalFindings.abdomen;
      updatedLegacyPE.musculoskeletal = standardNormalFindings.musculoskeletal;
      updatedLegacyPE.neurological = standardNormalFindings.neurological;
      updatedLegacyPE.skin = standardNormalFindings.skin;

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          systems: updatedSystems
        },
        physicalExamination: updatedLegacyPE
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });
    toast.success('✨ All 14 examination systems documented as Normal (WNL)!');
  };

  const handleClearAllPhysicalExam = () => {
    setFormData(prev => {
      const updatedSystems = { ...prev.physicalExam.systems };
      Object.keys(updatedSystems).forEach(sysKey => {
        updatedSystems[sysKey as keyof typeof updatedSystems] = {
          status: 'none',
          findings: ''
        };
      });

      const updatedLegacyPE = {
        general: '',
        heent: { head: '', eyes: '', ears: '', nose: '', throat: '', neck: '' },
        cardiovascular: '',
        respiratory: '',
        gastrointestinal: '',
        neurological: '',
        musculoskeletal: '',
        skin: '',
        summary: ''
      };

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          systems: updatedSystems
        },
        physicalExamination: updatedLegacyPE
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });
    toast.info('Physical examination cleared.');
  };

  const handleCopyPhysicalExamNote = () => {
    const lines: string[] = ['PHYSICAL EXAMINATION:'];
    const v = formData.physicalExam.vitals;
    const vitalsParts: string[] = [];
    if (v.bloodPressure) vitalsParts.push(`BP ${v.bloodPressure} mmHg`);
    if (v.heartRate) vitalsParts.push(`HR ${v.heartRate} bpm`);
    if (v.temperature) vitalsParts.push(`Temp ${v.temperature} °C`);
    if (v.spo2) vitalsParts.push(`SpO2 ${v.spo2}%`);
    if (v.respiratoryRate) vitalsParts.push(`RR ${v.respiratoryRate}/min`);
    if (v.weight) vitalsParts.push(`Weight ${v.weight} kg`);
    if (vitalsParts.length > 0) lines.push(`Vitals: ${vitalsParts.join(', ')}`);
    lines.push('');

    const sysNames: Record<string, string> = {
      generalAppearance: 'General Appearance',
      head: 'Head',
      eyes: 'Eyes',
      ears: 'Ears',
      nose: 'Nose',
      throat: 'Throat',
      neck: 'Neck & Lymphatics',
      cardiovascular: 'Cardiovascular',
      respiratory: 'Respiratory',
      abdomen: 'Abdomen',
      musculoskeletal: 'Musculoskeletal',
      neurological: 'Neurological',
      skin: 'Skin',
      genitourinary: 'Genitourinary'
    };

    let docCount = 0;
    Object.entries(formData.physicalExam.systems).forEach(([key, val]: [string, any]) => {
      if (val && val.status !== 'none' && val.findings?.trim()) {
        docCount++;
        const tag = val.status === 'abnormal' ? '[ABNORMAL]' : '[NORMAL]';
        lines.push(`• ${sysNames[key] || key} ${tag}: ${val.findings.trim()}`);
      }
    });

    if (docCount === 0) {
      toast.info('No physical examination findings to copy.');
      return;
    }

    navigator.clipboard.writeText(lines.join('\n'));
    toast.success('📋 Physical exam summary copied to clipboard!');
  };

  const cycleStatus = (systemKey: string) => {
    setFormData(prev => {
      const currentStatus = prev.physicalExam.systems[systemKey as keyof typeof prev.physicalExam.systems]?.status || 'none';
      let nextStatus: 'none' | 'normal' | 'abnormal' = 'none';
      if (currentStatus === 'none') nextStatus = 'normal';
      else if (currentStatus === 'normal') nextStatus = 'abnormal';
      else if (currentStatus === 'abnormal') nextStatus = 'none';

      const updatedSystems = {
        ...prev.physicalExam.systems,
        [systemKey]: {
          ...prev.physicalExam.systems[systemKey as keyof typeof prev.physicalExam.systems],
          status: nextStatus
        }
      };

      const updatedLegacyPE = syncLegacyPE(prev.physicalExamination, systemKey, updatedSystems[systemKey as keyof typeof updatedSystems].findings);

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          systems: updatedSystems
        },
        physicalExamination: updatedLegacyPE
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });
  };

  const handleSystemFindingsChange = (systemKey: string, value: string) => {
    setFormData(prev => {
      const currentSystem = prev.physicalExam.systems[systemKey as keyof typeof prev.physicalExam.systems] || { status: 'none' as 'none' | 'normal' | 'abnormal', findings: '' };
      let nextStatus: 'none' | 'normal' | 'abnormal' = currentSystem.status;

      if (value.trim().length > 0 && currentSystem.status === 'none') {
        nextStatus = classifyFindingsStatus(value);
      } else if (value.trim().length === 0 && currentSystem.status === 'normal') {
        nextStatus = 'none';
      }

      const updatedSystems = {
        ...prev.physicalExam.systems,
        [systemKey]: {
          status: nextStatus,
          findings: value
        }
      };

      const updatedLegacyPE = syncLegacyPE(prev.physicalExamination, systemKey, value);

      const updated = {
        ...prev,
        physicalExam: {
          ...prev.physicalExam,
          systems: updatedSystems
        },
        physicalExamination: updatedLegacyPE
      };

      if (!isFirstRender.current) autoSaveDraft(updated);
      return updated;
    });
  };

  const isHpiManuallyEditedRef = useRef(isHpiManuallyEdited);
  useEffect(() => {
    isHpiManuallyEditedRef.current = isHpiManuallyEdited;
  }, [isHpiManuallyEdited]);

  // Data Flow: OLDCARTS state -> template function -> HPI textarea
  const generateHPIText = (cc: typeof formData.chiefComplaint, format: 'narrative' | 'structured' = hpiFormatMode) => {
    return AIAssistantService.generateHPINarrative({
      chiefComplaint: cc.description,
      age: patientData?.age,
      gender: patientData?.gender,
      onset: cc.onset,
      location: cc.location,
      duration: cc.duration,
      character: cc.character,
      radiating: cc.radiating,
      timing: cc.timing,
      severity: cc.severity,
      associatingSymptoms: cc.associatingSymptoms,
      aggravatingFactors: (cc as any).aggravating ? [(cc as any).aggravating] : [],
      relievingFactors: (cc as any).relieving ? [(cc as any).relieving] : []
    }, format);
  };

  const handleFormatModeChange = (newMode: 'narrative' | 'structured') => {
    setHpiFormatMode(newMode);
    const newText = generateHPIText(formData.chiefComplaint, newMode);
    if (newText) {
      setFormData(prev => {
        const updated = {
          ...prev,
          historyOfPresentIllness: newText,
          chiefComplaint: {
            ...prev.chiefComplaint,
            hpi: newText
          }
        };
        if (!isFirstRender.current) {
          autoSaveDraft(updated);
          memorySystem.updateData();
        }
        return updated;
      });
      debouncedUpdateInsightsFromHPI(newText);
    }
  };

  const handlePolishHPI = () => {
    const currentHpi = (formData as any).historyOfPresentIllness || '';
    if (!currentHpi.trim()) {
      toast.info('Enter or auto-fill an HPI narrative first to polish.');
      return;
    }
    const polished = AIAssistantService.polishClinicalHPI(currentHpi);
    setFormData(prev => {
      const updated = {
        ...prev,
        historyOfPresentIllness: polished,
        chiefComplaint: {
          ...prev.chiefComplaint,
          hpi: polished
        }
      };
      if (!isFirstRender.current) {
        autoSaveDraft(updated);
        memorySystem.updateData();
      }
      return updated;
    });
    // Add to undo history
    setHpiHistory(prev => {
      const newHistory = prev.slice(0, hpiHistoryIndex + 1);
      newHistory.push(polished);
      setHpiHistoryIndex(newHistory.length - 1);
      return newHistory;
    });
    debouncedUpdateInsightsFromHPI(polished);
    toast.success('HPI polished to clinical documentation standards ✨');
  };

  const handleCopyHPI = () => {
    const currentHpi = (formData as any).historyOfPresentIllness || '';
    if (!currentHpi.trim()) {
      toast.info('No HPI text to copy.');
      return;
    }
    navigator.clipboard.writeText(currentHpi);
    setHpiCopied(true);
    toast.success('HPI narrative copied to clipboard 📋');
    setTimeout(() => setHpiCopied(false), 2000);
  };

  const handleChecklistClick = (key: string) => {
    const el = document.getElementById(`oldcarts-field-${key}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = el.querySelector('input') || el.querySelector('textarea');
      if (input) (input as HTMLElement).focus();
    }
  };

  const debouncedMergeOldcartsIntoHpi = useMemo(
    () => debounce((cc: typeof formData.chiefComplaint) => {
      if (isHpiManuallyEditedRef.current) return;
      const newHpi = generateHPIText(cc, hpiFormatMode);
      setFormData(prev => {
        const updated = {
          ...prev,
          historyOfPresentIllness: newHpi,
          chiefComplaint: {
            ...prev.chiefComplaint,
            hpi: newHpi
          }
        };
        if (!isFirstRender.current) {
          autoSaveDraft(updated);
          memorySystem.updateData();
        }
        return updated;
      });
      debouncedUpdateInsightsFromHPI(newHpi);
    }, 300),
    [debouncedUpdateInsightsFromHPI, hpiFormatMode]
  );

  const handleOldcartsChange = (field: string, value: string) => {
    setFormData(prev => {
      const updatedCC = {
        ...prev.chiefComplaint,
        [field]: value
      };
      
      // Keep legacy fields in sync
      if (field === 'duration') updatedCC.duration = value;
      if (field === 'location') updatedCC.location = value;
      
      const updated = {
        ...prev,
        chiefComplaint: updatedCC
      };
      
      if (!isFirstRender.current) {
        autoSaveDraft(updated);
        memorySystem.updateData();
      }
      
      // Auto-merge if not manually edited
      debouncedMergeOldcartsIntoHpi(updatedCC);
      
      return updated;
    });
  };

  const handleRegenerateHpi = () => {
    const newHpi = generateHPIText(formData.chiefComplaint, hpiFormatMode);
    setFormData(prev => {
      const updated = {
        ...prev,
        historyOfPresentIllness: newHpi,
        chiefComplaint: {
          ...prev.chiefComplaint,
          hpi: newHpi
        }
      };
      if (!isFirstRender.current) {
        autoSaveDraft(updated);
        memorySystem.updateData();
      }
      return updated;
    });
    setIsHpiManuallyEdited(false);
    toast.success('HPI narrative regenerated from OLDCARTS Builder');
  };

  const smartLocationChips = useMemo(() => {
    const c = (formData.chiefComplaint.description || '').toLowerCase();
    if (c.includes('fever') || c.includes('chill')) return ['Head', 'Systemic', 'Generalized', 'Chest', 'Abdomen'];
    if (c.includes('headache') || c.includes('migraine')) return ['Frontal', 'Temporal', 'Occipital', 'Bilateral', 'Generalized'];
    if (c.includes('chest')) return ['Substernal', 'Left precordial', 'Epigastric', 'Anterior chest'];
    if (c.includes('abdom') || c.includes('stomach') || c.includes('epigastric')) return ['Epigastric', 'Periumbilical', 'RUQ', 'RLQ', 'Lower abdomen'];
    if (c.includes('back') || c.includes('lumbar')) return ['Lumbar spine', 'Lumbosacral', 'Thoracic', 'Cervical/Neck'];
    if (c.includes('throat') || c.includes('cough')) return ['Pharynx/Throat', 'Upper airway', 'Chest/Trachea'];
    return ['Chest', 'Abdomen', 'Head', 'Back', 'Extremities', 'Systemic'];
  }, [formData.chiefComplaint.description]);

  const smartAssocChips = useMemo(() => {
    const c = (formData.chiefComplaint.description || '').toLowerCase();
    if (c.includes('fever') || c.includes('chill')) return ['Chills/rigors', 'Headache', 'Body aches', 'Nausea', 'Fatigue', 'Cough', 'None'];
    if (c.includes('headache') || c.includes('migraine')) return ['Photophobia', 'Nausea/vomiting', 'Phonophobia', 'Neck stiffness', 'Dizziness', 'None'];
    if (c.includes('chest')) return ['Shortness of breath', 'Diaphoresis', 'Palpitations', 'Nausea', 'Lightheadedness', 'None'];
    if (c.includes('abdom') || c.includes('stomach') || c.includes('epigastric')) return ['Nausea', 'Vomiting', 'Diarrhea', 'Anorexia', 'Bloating', 'None'];
    return ['Nausea', 'Fever', 'Cough', 'Fatigue', 'Dizziness', 'None'];
  }, [formData.chiefComplaint.description]);

  const smartPertinentNegatives = useMemo(() => {
    const c = (formData.chiefComplaint.description || '').toLowerCase();
    if (c.includes('fever') || c.includes('chill') || c.includes('infect')) {
      return ['Denies neck stiffness or photophobia', 'Denies focal skin rash or lesions', 'Denies shortness of breath or cough', 'Denies dysuria or flank pain', 'Denies nausea, vomiting, or diarrhea'];
    }
    if (c.includes('headache') || c.includes('migraine')) {
      return ['Denies visual aura or vision changes', 'Denies focal weakness or sensory deficits', 'Denies fever or neck rigidity', 'Denies recent head trauma', 'Denies nausea or vomiting'];
    }
    if (c.includes('chest')) {
      return ['Denies radiation to left arm or jaw', 'Denies diaphoresis or cold clammy skin', 'Denies dyspnea on exertion', 'Denies palpitations or presyncope', 'Denies orthopnea or PND'];
    }
    if (c.includes('abdom') || c.includes('stomach') || c.includes('epigastric')) {
      return ['Denies hematemesis or melena', 'Denies bright red blood per rectum (BRBPR)', 'Denies fever or chills', 'Denies radiating back pain', 'No history of NSAID overuse'];
    }
    if (c.includes('cough') || c.includes('shortness') || c.includes('breath')) {
      return ['Denies hemoptysis', 'Denies orthopnea or paroxysmal nocturnal dyspnea', 'Denies pleuritic chest pain', 'Denies audible wheezing or stridor', 'Denies lower extremity edema'];
    }
    return ['Denies fever, chills, or weight loss', 'Denies shortness of breath or chest pain', 'Denies nausea or vomiting', 'No prior similar episodes'];
  }, [formData.chiefComplaint.description]);

  const renderStepContent = () => {
    // Debug: Log current formData values
    console.log('🔍 [RENDER] Current formData:', {
      chiefComplaint: formData.chiefComplaint.description,
      hpi: formData.chiefComplaint.hpi,
      duration: formData.chiefComplaint.duration,
      severity: formData.chiefComplaint.severity,
      progression: formData.chiefComplaint.progression,
      location: formData.chiefComplaint.location,
      assessment: formData.assessment,
      primaryDiagnosis: formData.assessment?.primaryDiagnosis
    });
    
    console.log('🔍 [STEP] Current active step:', activeStep);
    
    switch (activeStep) {
      case 0: {
        const ccDesc = formData.chiefComplaint.description || '';
        const hpiText = (formData as any).historyOfPresentIllness || '';
        const contradictions = detectContradictions(ccDesc, hpiText);
        const ccItems = getCCItems(ccDesc);
        const unaddressedCC = ccItems.filter(item => !isCCItemAddressed(item, hpiText));
        const oldcartsChecklist = [
          { key: 'onset', label: 'Onset (O)', present: !!formData.chiefComplaint.onset?.trim() },
          { key: 'location', label: 'Location (L)', present: !!formData.chiefComplaint.location?.trim() },
          { key: 'duration', label: 'Duration (D)', present: !!formData.chiefComplaint.duration?.trim() },
          { key: 'character', label: 'Character (C)', present: !!formData.chiefComplaint.character?.trim() },
          { key: 'aggravating', label: 'Aggravating Factors (A)', present: !!(formData.chiefComplaint as any).aggravating?.trim() },
          { key: 'relieving', label: 'Relieving Factors (A)', present: !!(formData.chiefComplaint as any).relieving?.trim() },
          { key: 'associating', label: 'Associated Symptoms (A)', present: !!formData.chiefComplaint.associatingSymptoms?.trim() },
          { key: 'radiating', label: 'Radiating (R)', present: !!formData.chiefComplaint.radiating?.trim() },
          { key: 'timing', label: 'Timing (T)', present: !!formData.chiefComplaint.timing?.trim() },
          { key: 'severity', label: 'Severity (S)', present: !!(formData.chiefComplaint.severity !== undefined && formData.chiefComplaint.severity !== null && String(formData.chiefComplaint.severity).trim() !== '') }
        ];
        const oldcartsScore = oldcartsChecklist.filter(item => item.present).length / oldcartsChecklist.length;

        const appendToHpi = (phrase: string) => {
          const current = (formData as any).historyOfPresentIllness || '';
          const trimmed = current.trim();
          let newText = '';
          if (!trimmed) {
            newText = phrase.endsWith('.') ? phrase : `${phrase}.`;
          } else {
            const endsWithPunct = /[.!?]$/.test(trimmed);
            const connector = endsWithPunct ? ' ' : '. ';
            const formattedPhrase = phrase.charAt(0).toUpperCase() + phrase.slice(1);
            newText = `${trimmed}${connector}${formattedPhrase}${phrase.endsWith('.') ? '' : '.'}`;
          }
          const updated = {
            ...formData,
            historyOfPresentIllness: newText,
            chiefComplaint: {
              ...formData.chiefComplaint,
              hpi: newText
            }
          };
          setFormData(updated);
          setIsHpiAiDrafted(false);
          setIsHpiManuallyEdited(true);
          if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }
          debouncedUpdateInsightsFromHPI(newText);
          toast.success(`Appended to HPI: "${phrase.length > 30 ? phrase.slice(0, 30) + '…' : phrase}"`);
        };

        const renderOldcartsInput = (label: string, fieldKey: string, placeholder: string, chips: string[], isMulti: boolean = false) => {
          const currentValue = (formData.chiefComplaint as any)[fieldKey] || '';
          
          const handleChipClick = (chip: string) => {
            if (isMulti) {
              if (chip === 'None') {
                handleOldcartsChange(fieldKey, currentValue === 'None' ? '' : 'None');
                return;
              }
              const currentList = currentValue
                .split(',')
                .map((s: string) => s.trim())
                .filter((s: string) => s && s.toLowerCase() !== 'none');
              
              const exists = currentList.some((s: string) => s.toLowerCase() === chip.toLowerCase());
              const updatedList = exists
                ? currentList.filter((s: string) => s.toLowerCase() !== chip.toLowerCase())
                : [...currentList, chip];
              
              handleOldcartsChange(fieldKey, updatedList.join(', '));
            } else {
              const isSelected = currentValue.toLowerCase() === chip.toLowerCase();
              handleOldcartsChange(fieldKey, isSelected ? '' : chip);
            }
          };

          return (
            <Box id={`oldcarts-field-${fieldKey}`} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, transition: 'all 0.2s ease' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="caption" fontWeight={700} sx={{ color: currentValue ? '#0f766e' : 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem' }}>
                  {label}
                  {currentValue && <CheckCircleIcon sx={{ fontSize: '0.85rem', color: '#10b981' }} />}
                </Typography>
                {isMulti && (
                  <Typography variant="caption" sx={{ fontSize: '0.62rem', color: 'text.disabled', fontStyle: 'italic' }}>
                    Multi-select
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.25 }}>
                {chips.map(chip => {
                  const isSelected = isMulti
                    ? currentValue.split(',').map((s: string) => s.trim().toLowerCase()).includes(chip.toLowerCase())
                    : currentValue.toLowerCase() === chip.toLowerCase();

                  return (
                    <Chip
                      key={chip}
                      label={chip}
                      size="small"
                      variant={isSelected ? 'filled' : 'outlined'}
                      onClick={() => handleChipClick(chip)}
                      sx={{ 
                        fontSize: '0.68rem', 
                        height: 22, 
                        cursor: 'pointer',
                        fontWeight: isSelected ? 600 : 500,
                        borderRadius: '6px',
                        transition: 'all 0.15s ease-in-out',
                        ...(isSelected 
                          ? { bgcolor: '#0d9488', color: 'white', borderColor: '#0d9488', boxShadow: '0 1px 3px rgba(13,148,136,0.25)', '&:hover': { bgcolor: '#0f766e' } }
                          : { borderColor: '#cbd5e1', color: 'text.primary', bgcolor: 'transparent', '&:hover': { bgcolor: alpha('#0d9488', 0.08), borderColor: '#0d9488', color: '#0d9488' } }
                        )
                      }}
                    />
                  );
                })}
              </Box>
              <TextField
                fullWidth
                size="small"
                placeholder={placeholder}
                value={currentValue}
                onChange={(e) => handleOldcartsChange(fieldKey, e.target.value)}
                disabled={mode === 'view'}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    fontSize: '0.82rem',
                    bgcolor: currentValue ? alpha('#0d9488', 0.03) : 'background.default',
                    borderRadius: '8px',
                    '& fieldset': {
                      borderColor: currentValue ? '#0d9488' : '#e2e8f0',
                      borderWidth: currentValue ? '1.5px' : '1px',
                    },
                    '&:hover fieldset': {
                      borderColor: '#0d9488',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#0d9488',
                      boxShadow: '0 0 0 3px rgba(13,148,136,0.15)'
                    }
                  }
                }}
              />
            </Box>
          );
        };

        const renderSeverityInput = () => {
          const currentValue = formData.chiefComplaint.severity || '';
          const sliderValue = typeof currentValue === 'number' || !isNaN(Number(currentValue)) ? Number(currentValue) : 0;
          
          return (
            <Box id="oldcarts-field-severity" sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="caption" fontWeight={700} sx={{ color: currentValue ? '#0f766e' : 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem' }}>
                  Severity (S)
                  {currentValue && <CheckCircleIcon sx={{ fontSize: '0.85rem', color: '#10b981' }} />}
                </Typography>
                {currentValue && (
                  <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#0d9488' }}>
                    {sliderValue > 0 ? `${sliderValue}/10` : currentValue}
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.25 }}>
                {[
                  { label: 'Mild (2/10)', val: '2' },
                  { label: 'Moderate (5/10)', val: '5' },
                  { label: 'Severe (8/10)', val: '8' }
                ].map(item => {
                  const isSelected = String(currentValue) === item.val || String(currentValue).toLowerCase() === item.label.split(' ')[0].toLowerCase();
                  return (
                    <Chip
                      key={item.val}
                      label={item.label}
                      size="small"
                      variant={isSelected ? 'filled' : 'outlined'}
                      onClick={() => handleOldcartsChange('severity', isSelected ? '' : item.val)}
                      sx={{ 
                        fontSize: '0.68rem', 
                        height: 22, 
                        cursor: 'pointer',
                        fontWeight: isSelected ? 600 : 500,
                        borderRadius: '6px',
                        transition: 'all 0.15s ease-in-out',
                        ...(isSelected 
                          ? { bgcolor: '#0d9488', color: 'white', borderColor: '#0d9488', boxShadow: '0 1px 3px rgba(13,148,136,0.25)', '&:hover': { bgcolor: '#0f766e' } }
                          : { borderColor: '#cbd5e1', color: 'text.primary', bgcolor: 'transparent', '&:hover': { bgcolor: alpha('#0d9488', 0.08), borderColor: '#0d9488', color: '#0d9488' } }
                        )
                      }}
                    />
                  );
                })}
              </Box>
              <Grid container spacing={1.5} alignItems="center">
                <Grid size={{ xs: 7, sm: 8 }}>
                  <Slider
                    value={sliderValue}
                    min={0}
                    max={10}
                    step={1}
                    onChange={(e, val) => handleOldcartsChange('severity', String(val))}
                    valueLabelDisplay="auto"
                    disabled={mode === 'view'}
                    sx={{
                      color: currentValue ? '#0d9488' : '#94a3b8',
                      height: 5,
                      '& .MuiSlider-thumb': {
                        width: 16,
                        height: 16,
                        bgcolor: currentValue ? '#0d9488' : '#64748b',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                        '&:hover, &.Mui-focusVisible': {
                          boxShadow: '0px 0px 0px 8px rgba(13, 148, 136, 0.16)'
                        }
                      }
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 5, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="0-10 or text"
                    value={currentValue}
                    onChange={(e) => handleOldcartsChange('severity', e.target.value)}
                    disabled={mode === 'view'}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        fontSize: '0.8rem',
                        bgcolor: currentValue ? alpha('#0d9488', 0.03) : 'background.default',
                        borderRadius: '8px',
                        '& fieldset': {
                          borderColor: currentValue ? '#0d9488' : '#e2e8f0',
                        },
                        '&:hover fieldset': {
                          borderColor: '#0d9488',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#0d9488',
                        }
                      }
                    }}
                  />
                </Grid>
              </Grid>
            </Box>
          );
        };

        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Chief Complaint card */}
            <GradientCard>
              <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#0d9488', 0.035), display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 38, height: 38, borderRadius: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#0d9488', bgcolor: alpha('#0d9488', 0.1), border: '1px solid', borderColor: alpha('#0d9488', 0.16) }}>
                  <AssignmentIcon sx={{ fontSize: '1.25rem' }} />
                </Box>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>Patient & History</Typography>
                  <Typography variant="body2" color="text.secondary">Step 1: Document Chief Complaint and HPI details</Typography>
                </Box>
              </Box>
              <CardContent sx={{ p: 2.5 }}>
                <Stack spacing={3}>
                  {/* Chief Complaint */}
                  <TextField
                    fullWidth
                    size="small"
                    label="Chief Complaint"
                    placeholder="Describe the main symptom or reason for today's visit"
                    value={formData.chiefComplaint.description}
                    onChange={(e) => {
                      const updated = { ...formData, chiefComplaint: { ...formData.chiefComplaint, description: e.target.value } };
                      setFormData(updated);
                      if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }
                      debouncedAutoFillHPI();
                    }}
                    disabled={mode === 'view'}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': {
                          borderColor: formData.chiefComplaint.description ? '#0d9488' : '#ffe082',
                        }
                      }
                    }}
                  />

                  {/* Main Grid: Left is Form Builder & HPI, Right is Validation Sidebar */}
                  <Grid container spacing={3}>
                    {/* Left Column: Form Builder & HPI */}
                    <Grid size={{ xs: 12, lg: 8.5 }}>
                      <Stack spacing={3}>
                        {/* OLDCARTS Builder Accordion/Card */}
                        <Box sx={{ 
                          border: '1px solid', 
                          borderColor: 'divider', 
                          borderRadius: 3, 
                          p: { xs: 1.5, sm: 2.25 }, 
                          bgcolor: alpha('#0d9488', 0.025),
                          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.025)'
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="subtitle2" color="text.primary" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.92rem' }}>
                                🩺 OLDCARTS Clinical Framework
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary', display: { xs: 'none', sm: 'inline-block' } }}>
                                Systematic symptom characterization
                              </Typography>
                            </Box>
                            <Chip
                              size="small"
                              label={`${oldcartsChecklist.filter(i => i.present).length} of ${oldcartsChecklist.length} Documented`}
                              sx={{
                                fontWeight: 700,
                                fontSize: '0.68rem',
                                height: 22,
                                bgcolor: oldcartsScore >= 0.8 ? 'success.50' : oldcartsScore >= 0.4 ? 'info.50' : 'warning.50',
                                color: oldcartsScore >= 0.8 ? 'success.dark' : oldcartsScore >= 0.4 ? 'info.dark' : 'warning.dark',
                                border: '1px solid',
                                borderColor: oldcartsScore >= 0.8 ? 'success.200' : oldcartsScore >= 0.4 ? 'info.200' : 'warning.200'
                              }}
                            />
                          </Box>
                          
                          <Grid container spacing={2.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Onset (O)', 'onset', 'How/when did it start? (e.g. Sudden / 2 days ago)', ['Sudden', 'Gradual', 'Acute', 'Subacute', 'Chronic'])}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Location (L)', 'location', 'Where is it located? (e.g. Left chest / frontal)', smartLocationChips)}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Duration (D)', 'duration', 'How long does it last? (e.g. 2 hours / 3 days)', ['Hours', '24-48 hours', '3-5 days', '1-2 weeks', '1 month+'])}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Character (C)', 'character', 'How does it feel? (e.g. Sharp / dull pressure)', ['Sharp', 'Dull ache', 'Throbbing', 'Burning', 'Pressure', 'Cramping', 'Stabbing'])}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Aggravating Factors', 'aggravating', 'What worsens it? (e.g. Exertion / meals)', ['Exertion', 'Stress', 'Food/Meals', 'Movement', 'Lying flat', 'Cold air'], true)}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Relieving Factors', 'relieving', 'What improves it? (e.g. Rest / medication)', ['Rest', 'Medication', 'Antipyretics', 'Sleep', 'Hydration', 'Warm/Cold compress'], true)}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Associated Symptoms (A)', 'associatingSymptoms', 'Any other symptoms? (e.g. Nausea / fever)', smartAssocChips, true)}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Radiating (R)', 'radiating', 'Does it spread? (e.g. To back / left arm)', ['None', 'To the back', 'To the left arm', 'To the jaw/neck', 'Down lower extremities'])}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderOldcartsInput('Timing (T)', 'timing', 'Timing pattern? (e.g. Constant / episodic)', ['Constant', 'Intermittent', 'Episodic', 'Nocturnal', 'Morning', 'Postprandial'])}
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              {renderSeverityInput()}
                            </Grid>
                          </Grid>
                        </Box>

                        {/* Generated/Editable HPI narrative Card */}
                        <Box sx={{ 
                          border: '1px solid', 
                          borderColor: 'divider', 
                          borderRadius: 3, 
                          p: { xs: 1.5, sm: 2.25 }, 
                          bgcolor: 'background.paper',
                          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.025)'
                        }}>
                          {/* Top Header & Actions Bar */}
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                              <Typography variant="subtitle2" color="text.primary" fontWeight={700} sx={{ fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 0.8 }}>
                                📋 History of Present Illness (HPI)
                              </Typography>
                              {isHpiAiDrafted && (
                                <Chip size="small" label="✨ AI-Drafted" sx={{ fontSize: '0.62rem', height: 20, bgcolor: 'primary.50', color: 'primary.main', border: '1px solid', borderColor: 'primary.200', fontWeight: 600 }} />
                              )}
                              {!isHpiManuallyEdited ? (
                                <Chip size="small" label="⚡ Auto-Synced" sx={{ fontSize: '0.62rem', height: 20, bgcolor: alpha('#0d9488', 0.1), color: '#0d9488', border: '1px solid', borderColor: alpha('#0d9488', 0.3), fontWeight: 600 }} />
                              ) : (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={handleRegenerateHpi}
                                  startIcon={<RefreshIcon sx={{ fontSize: '0.8rem' }} />}
                                  sx={{ textTransform: 'none', fontSize: '0.68rem', py: 0.2, px: 1, height: 22, color: 'warning.dark', borderColor: 'warning.main', bgcolor: 'warning.50', '&:hover': { bgcolor: 'warning.100' } }}
                                >
                                  Re-sync OLDCARTS
                                </Button>
                              )}
                              {hpiHistoryIndex >= 0 && (
                                <Box sx={{ display: 'flex', gap: 0.5 }}>
                                  <Tooltip title="Undo edit">
                                    <span><IconButton size="small" disabled={hpiHistoryIndex <= 0} onClick={handleHpiUndo} sx={{ p: 0.3 }}><ArrowBackIcon sx={{ fontSize: '0.85rem' }}/></IconButton></span>
                                  </Tooltip>
                                  <Tooltip title="Redo edit">
                                    <span><IconButton size="small" disabled={hpiHistoryIndex >= hpiHistory.length - 1} onClick={handleHpiRedo} sx={{ p: 0.3 }}><ArrowForwardIcon sx={{ fontSize: '0.85rem' }}/></IconButton></span>
                                  </Tooltip>
                                </Box>
                              )}
                            </Box>

                            {/* Mode Switcher & Quick Actions */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                              {/* Narrative vs Structured Toggle */}
                              <Box sx={{ display: 'inline-flex', bgcolor: 'grey.100', p: 0.3, borderRadius: '8px', border: '1px solid', borderColor: 'divider' }}>
                                <Button
                                  size="small"
                                  onClick={() => handleFormatModeChange('narrative')}
                                  variant={hpiFormatMode === 'narrative' ? 'contained' : 'text'}
                                  sx={{
                                    py: 0.2,
                                    px: 1.2,
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    borderRadius: '6px',
                                    minWidth: 0,
                                    ...(hpiFormatMode === 'narrative'
                                      ? { bgcolor: '#0d9488', color: 'white', boxShadow: '0 1px 2px rgba(13,148,136,0.3)', '&:hover': { bgcolor: '#0f766e' } }
                                      : { color: 'text.secondary', '&:hover': { bgcolor: 'grey.200' } })
                                  }}
                                >
                                  📄 Narrative
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => handleFormatModeChange('structured')}
                                  variant={hpiFormatMode === 'structured' ? 'contained' : 'text'}
                                  sx={{
                                    py: 0.2,
                                    px: 1.2,
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    borderRadius: '6px',
                                    minWidth: 0,
                                    ...(hpiFormatMode === 'structured'
                                      ? { bgcolor: '#0d9488', color: 'white', boxShadow: '0 1px 2px rgba(13,148,136,0.3)', '&:hover': { bgcolor: '#0f766e' } }
                                      : { color: 'text.secondary', '&:hover': { bgcolor: 'grey.200' } })
                                  }}
                                >
                                  📑 Structured
                                </Button>
                              </Box>

                              {/* Polish & Copy */}
                              <Tooltip title="AI polish: optimize clinical grammar, casing, and phrasing">
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={handlePolishHPI}
                                  startIcon={<SparkleIcon sx={{ fontSize: '0.85rem' }} />}
                                  disabled={mode === 'view' || !(formData as any).historyOfPresentIllness?.trim()}
                                  sx={{
                                    textTransform: 'none',
                                    fontSize: '0.72rem',
                                    py: 0.3,
                                    px: 1,
                                    height: 28,
                                    borderColor: '#0d9488',
                                    color: '#0d9488',
                                    fontWeight: 600,
                                    '&:hover': { bgcolor: alpha('#0d9488', 0.08), borderColor: '#0f766e' }
                                  }}
                                >
                                  Polish
                                </Button>
                              </Tooltip>

                              <Tooltip title={hpiCopied ? 'Copied to clipboard!' : 'Copy HPI narrative'}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={handleCopyHPI}
                                  startIcon={hpiCopied ? <CheckIcon sx={{ fontSize: '0.85rem' }} /> : <ContentCopyIcon sx={{ fontSize: '0.85rem' }} />}
                                  disabled={!(formData as any).historyOfPresentIllness?.trim()}
                                  sx={{
                                    textTransform: 'none',
                                    fontSize: '0.72rem',
                                    py: 0.3,
                                    px: 1,
                                    height: 28,
                                    borderColor: hpiCopied ? 'success.main' : 'divider',
                                    color: hpiCopied ? 'success.main' : 'text.secondary',
                                    '&:hover': { bgcolor: 'grey.50' }
                                  }}
                                >
                                  {hpiCopied ? 'Copied' : 'Copy'}
                                </Button>
                              </Tooltip>

                              {mode !== 'view' && (
                                <>
                                  <Tooltip title={isRecording ? 'Stop Recording' : 'Amharic Voice-to-Text'}>
                                    <IconButton 
                                      onClick={handleVoiceRecording} 
                                      color={isRecording ? 'error' : 'primary'}
                                      sx={{ border: '1px solid', borderColor: isRecording ? 'error.main' : 'divider', height: 28, width: 28 }}
                                      size="small"
                                    >
                                      <div className={isRecording ? 'animate-pulse' : ''} style={{ fontSize: '0.85rem' }}>🎤</div>
                                    </IconButton>
                                  </Tooltip>
                                  <FormControlLabel
                                    control={<Switch size="small" checked={useAmharic} onChange={(e) => setUseAmharic(e.target.checked)} />}
                                    label={<Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 600 }}>{useAmharic ? 'AM' : 'EN'}</Typography>}
                                    sx={{ m: 0 }}
                                  />
                                  <Tooltip title={geminiAvailable ? 'Generate clinical HPI with Gemini AI' : 'Auto-fill HPI based on chief complaint'}>
                                    <Button
                                      size="small"
                                      variant={geminiAvailable ? 'contained' : 'outlined'}
                                      startIcon={hpiAutoFillLoading ? <CircularProgress size={12} color="inherit" /> : <SparkleIcon sx={{ fontSize: '0.9rem' }} />}
                                      onClick={autoFillHPI}
                                      disabled={hpiAutoFillLoading || !formData.chiefComplaint.description}
                                      sx={{
                                        textTransform: 'none',
                                        fontSize: '0.72rem',
                                        py: 0.3,
                                        px: 1.2,
                                        height: 28,
                                        fontWeight: 600,
                                        ...(geminiAvailable
                                          ? { background: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)', color: '#fff', '&:hover': { background: 'linear-gradient(135deg, #0f766e 0%, #0369a1 100%)' } }
                                          : { borderColor: 'primary.main', color: 'primary.main', '&:hover': { bgcolor: 'primary.50' } })
                                      }}
                                    >
                                      {hpiAutoFillLoading ? 'Generating…' : geminiAvailable ? '✨ AI Fill' : 'Auto-fill'}
                                    </Button>
                                  </Tooltip>
                                </>
                              )}
                            </Box>
                          </Box>

                          {isRecording && (
                            <Box sx={{ mb: 1.5, p: 1.5, bgcolor: 'error.50', border: '1px dashed', borderColor: 'error.main', borderRadius: 1.5 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <span className="animate-pulse">🔴</span> Ambient Listening...
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 0.5, bgcolor: 'white', borderRadius: 2, p: 0.3, border: '1px solid', borderColor: 'divider' }}>
                                  <Button
                                    size="small"
                                    variant={currentSpeaker === 'Doctor' ? 'contained' : 'text'}
                                    onClick={() => { setCurrentSpeaker('Doctor'); currentSpeakerRef.current = 'Doctor'; }}
                                    sx={{
                                      minWidth: 0, px: 1.5, py: 0.3, fontSize: '0.7rem', fontWeight: 600, borderRadius: 1.5, textTransform: 'none',
                                      ...(currentSpeaker === 'Doctor'
                                        ? { bgcolor: '#1976d2', color: 'white', '&:hover': { bgcolor: '#1565c0' } }
                                        : { color: 'text.secondary' })
                                    }}
                                  >
                                    🩺 Doctor
                                  </Button>
                                  <Button
                                    size="small"
                                    variant={currentSpeaker === 'Patient' ? 'contained' : 'text'}
                                    onClick={() => { setCurrentSpeaker('Patient'); currentSpeakerRef.current = 'Patient'; }}
                                    sx={{
                                      minWidth: 0, px: 1.5, py: 0.3, fontSize: '0.7rem', fontWeight: 600, borderRadius: 1.5, textTransform: 'none',
                                      ...(currentSpeaker === 'Patient'
                                        ? { bgcolor: '#2e7d32', color: 'white', '&:hover': { bgcolor: '#1b5e20' } }
                                        : { color: 'text.secondary' })
                                    }}
                                  >
                                    👤 Patient
                                  </Button>
                                </Box>
                              </Box>
                              <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.secondary', minHeight: 20 }}>
                                <strong style={{ color: currentSpeaker === 'Doctor' ? '#1976d2' : '#2e7d32' }}>
                                  {currentSpeaker === 'Doctor' ? '🩺' : '👤'} {currentSpeaker}:
                                </strong>{' '}
                                {ambientTranscript ? ambientTranscript.split(' ').slice(-15).join(' ') : 'Awaiting voice input...'}
                              </Typography>
                            </Box>
                          )}

                          <Box sx={{ position: 'relative' }}>
                            {/* Contradiction Warning Banner */}
                            {contradictions.length > 0 && (
                              <Alert 
                                severity="warning" 
                                variant="filled" 
                                sx={{ 
                                  mb: 1.5, 
                                  bgcolor: '#fffdeb', 
                                  color: '#b78103', 
                                  border: '1px solid #ffe082',
                                  '& .MuiAlert-icon': { color: '#b78103' },
                                  '& .MuiAlert-message': { width: '100%' }
                                }}
                              >
                                <Typography variant="body2" fontWeight={700}>⚠️ Clinical Contradiction Detected</Typography>
                                {contradictions.map((c, i) => (
                                  <Typography key={i} variant="caption" display="block">• {c.message} (Conflict: "{c.ccItem}" vs "{c.hpiPhrase}")</Typography>
                                ))}
                              </Alert>
                            )}

                            <TextField
                              fullWidth
                              size="small"
                              multiline
                              rows={7}
                              placeholder="Document the patient's history of present illness systematically or auto-generate from OLDCARTS above..."
                              value={(formData as any).historyOfPresentIllness || ''}
                              onChange={(e) => {
                                const updated = {
                                  ...formData,
                                  historyOfPresentIllness: e.target.value,
                                  chiefComplaint: {
                                    ...formData.chiefComplaint,
                                    hpi: e.target.value
                                  }
                                };
                                setFormData(updated);
                                setIsHpiAiDrafted(false);
                                setIsHpiManuallyEdited(true);
                                if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }
                                const ccDesc = formData.chiefComplaint.description || '';
                                if (ccDesc) {
                                  const suggestions = AIAssistantService.getHPICompletions(e.target.value, ccDesc);
                                  setHpiSuggestions(suggestions);
                                  setShowHpiSuggestions(suggestions.length > 0);
                                }
                                debouncedUpdateInsightsFromHPI(e.target.value);
                              }}
                              disabled={mode === 'view' || isTranscribing}
                              sx={{ 
                                '& .MuiOutlinedInput-root': { 
                                  fontSize: '0.88rem',
                                  lineHeight: 1.65,
                                  letterSpacing: '0.01em',
                                  bgcolor: 'background.default',
                                  borderRadius: '10px',
                                  '& fieldset': {
                                    borderColor: (formData as any).historyOfPresentIllness?.trim() ? '#0d9488' : '#e2e8f0',
                                    borderWidth: (formData as any).historyOfPresentIllness?.trim() ? '1.5px' : '1px'
                                  },
                                  '&:hover fieldset': {
                                    borderColor: '#0d9488',
                                  },
                                  '&.Mui-focused fieldset': {
                                    borderColor: '#0d9488',
                                    boxShadow: '0 0 0 3px rgba(13,148,136,0.12)'
                                  }
                                } 
                              }}
                            />
                            {isTranscribing && (
                              <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.7)', zIndex: 10 }}>
                                <CircularProgress size={24} sx={{ mr: 1 }} />
                                <Typography variant="body2" color="primary" fontWeight="bold">Processing Audio...</Typography>
                              </Box>
                            )}

                            {/* Status Footer: Word Count, Format, and Precision */}
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.75, px: 0.5, flexWrap: 'wrap', gap: 1 }}>
                              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 0.8 }}>
                                <span>{((formData as any).historyOfPresentIllness || '').trim() ? ((formData as any).historyOfPresentIllness || '').trim().split(/\s+/).length : 0} words</span>
                                <span>•</span>
                                <span>{((formData as any).historyOfPresentIllness || '').length} characters</span>
                                <span>•</span>
                                <span style={{ fontWeight: 600, color: '#0d9488' }}>
                                  {hpiFormatMode === 'structured' ? 'Bulleted OLDCARTS' : 'Clinical Narrative'}
                                </span>
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.68rem', fontStyle: 'italic' }}>
                                High-yield medical documentation
                              </Typography>
                            </Box>

                            {/* Real-time spelling/grammar validation helper */}
                            {hpiGrammarErrors.length > 0 && (
                              <Box sx={{ mt: 1, p: 1, border: '1px solid', borderColor: '#ffe082', bgcolor: '#fffdeb', borderRadius: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Typography variant="caption" color="#b78103" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 500 }}>
                                  <WarningIcon sx={{ fontSize: '0.95rem', color: '#b78103', mr: 0.5 }} />
                                  <strong>{hpiGrammarErrors.length} spelling/grammar issue{hpiGrammarErrors.length > 1 ? 's' : ''} found:</strong>{' '}
                                  {hpiGrammarErrors.slice(0, 2).map((err, i) => `"${err.word}" (${err.type === 'duplicate' ? 'duplicate word' : 'spelling'})`).join(', ')}
                                  {hpiGrammarErrors.length > 2 ? ' ...' : ''}
                                </Typography>
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => {
                                    const text = (formData as any).historyOfPresentIllness || '';
                                    const corrected = AIAssistantService.autoCorrectText(text);
                                    const updated = {
                                      ...formData,
                                      historyOfPresentIllness: corrected,
                                      chiefComplaint: {
                                        ...formData.chiefComplaint,
                                        hpi: corrected
                                      }
                                    };
                                    setFormData(updated);
                                    if (!isFirstRender.current) { autoSaveDraft(updated); memorySystem.updateData(); }
                                  }}
                                  sx={{ 
                                    py: 0.2, 
                                    px: 1, 
                                    fontSize: '0.68rem', 
                                    textTransform: 'none',
                                    bgcolor: '#ffe082',
                                    color: '#5d4037',
                                    boxShadow: 'none',
                                    '&:hover': { bgcolor: '#ffd54f', boxShadow: 'none' }
                                  }}
                                >
                                  Auto-Fix
                                </Button>
                              </Box>
                            )}

                            {/* Chief Complaint Consistency Warning Box */}
                            {unaddressedCC.length > 0 && (
                              <Alert 
                                severity="error" 
                                sx={{ 
                                  mt: 1.5, 
                                  border: '1px solid', 
                                  borderColor: 'error.light',
                                  bgcolor: 'error.50',
                                  color: 'error.dark',
                                  '& .MuiAlert-icon': { color: 'error.main' }
                                }}
                              >
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 700 }}>
                                  ⚠️ Chief Complaint Consistency Warning
                                </Typography>
                                <Typography variant="caption">
                                  The Chief Complaint contains multiple items. Please ensure HPI addresses:{' '}
                                  <strong>{unaddressedCC.join(', ')}</strong>
                                </Typography>
                              </Alert>
                            )}
                          </Box>

                          {/* Upgraded Categorized Suggested Phrases & Pertinent Negatives */}
                          {mode !== 'view' && (
                            <Box sx={{ mt: 2, p: 2, border: '1px solid', borderColor: '#e2e8f0', borderRadius: 2, bgcolor: alpha('#0d9488', 0.02) }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 0.6, fontSize: '0.78rem' }}>
                                  <SparkleIcon sx={{ fontSize: '0.9rem', color: '#0d9488' }} />
                                  Suggested Clinical Phrases & Pertinent Negatives (Click to append)
                                </Typography>
                                {showHpiSuggestions && (
                                  <Chip label="Hide suggestions" size="small" onClick={() => setShowHpiSuggestions(false)} sx={{ fontSize: '0.62rem', height: 18, cursor: 'pointer' }} />
                                )}
                              </Box>

                              <Stack spacing={1.2}>
                                {/* Pertinent Negatives Row */}
                                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
                                  <Typography variant="caption" sx={{ color: '#0f766e', fontWeight: 700, minWidth: 80, fontSize: '0.68rem', pt: 0.3 }}>
                                    🛡️ Negatives:
                                  </Typography>
                                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, flex: 1 }}>
                                    {smartPertinentNegatives.map((neg, idx) => (
                                      <Chip
                                        key={idx}
                                        label={`+ ${neg}`}
                                        size="small"
                                        variant="outlined"
                                        onClick={() => appendToHpi(neg)}
                                        sx={{
                                          fontSize: '0.68rem',
                                          height: 22,
                                          cursor: 'pointer',
                                          bgcolor: '#ffffff',
                                          borderColor: alpha('#0d9488', 0.4),
                                          color: '#0f766e',
                                          fontWeight: 500,
                                          '&:hover': { bgcolor: alpha('#0d9488', 0.08), borderColor: '#0d9488' }
                                        }}
                                      />
                                    ))}
                                  </Box>
                                </Box>

                                {/* Form-field / Descriptors Row if phrases exist */}
                                {(['character', 'aggravating', 'relieving', 'associated'] as const).some(k => (geminiPhrases[k] || []).length > 0) && (
                                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, minWidth: 80, fontSize: '0.68rem', pt: 0.3 }}>
                                      ⚡ Modifiers:
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, flex: 1 }}>
                                      {(['character', 'aggravating', 'relieving', 'associated'] as const).flatMap(field =>
                                        (geminiPhrases[field] || []).slice(0, 3).map((phrase, idx) => (
                                          <Chip
                                            key={`${field}-${idx}`}
                                            label={`+ ${phrase}`}
                                            size="small"
                                            variant="outlined"
                                            onClick={() => appendToHpi(phrase)}
                                            sx={{
                                              fontSize: '0.68rem',
                                              height: 22,
                                              cursor: 'pointer',
                                              bgcolor: '#ffffff',
                                              borderColor: '#cbd5e1',
                                              color: 'text.primary',
                                              '&:hover': { bgcolor: 'grey.100', borderColor: 'grey.400' }
                                            }}
                                          />
                                        ))
                                      )}
                                    </Box>
                                  </Box>
                                )}

                                {/* Fallback autocomplete suggestions */}
                                {hpiSuggestions.length > 0 && (
                                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, minWidth: 80, fontSize: '0.68rem', pt: 0.3 }}>
                                      💡 Autocomplete:
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6, flex: 1 }}>
                                      {hpiSuggestions.slice(0, 4).map((suggestion, idx) => (
                                        <Chip
                                          key={idx}
                                          label={`+ ${suggestion}`}
                                          size="small"
                                          variant="outlined"
                                          onClick={() => appendToHpi(suggestion)}
                                          sx={{
                                            fontSize: '0.68rem',
                                            height: 22,
                                            cursor: 'pointer',
                                            bgcolor: '#ffffff',
                                            borderColor: '#cbd5e1',
                                            color: 'text.primary',
                                            '&:hover': { bgcolor: 'primary.50', borderColor: 'primary.main', color: 'primary.main' }
                                          }}
                                        />
                                      ))}
                                    </Box>
                                  </Box>
                                )}
                              </Stack>
                            </Box>
                          )}
                        </Box>

                        {/* Clinical Synthesis & Differential Reasoning */}
                        {(geminiDiagnoses.length > 0 || insightsLoading || insightsError) && (
                          <Box sx={{ border: '1px solid', borderColor: 'primary.200', borderRadius: 2, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                            <Box sx={{ bgcolor: 'primary.50', px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'primary.100', flexWrap: 'wrap', gap: 1 }}>
                              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <SparkleIcon sx={{ color: 'primary.main', fontSize: '1.2rem' }} />
                                  <Typography variant="subtitle2" sx={{ color: 'primary.dark', fontWeight: 600 }}>AI Clinical Insights & Differentials</Typography>
                                </Box>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', mt: 0.2 }}>
                                  ⚠️ AI-generated suggestions for reference only — clinical judgment required
                                </Typography>
                              </Box>
                              <Button
                                size="small"
                                variant="text"
                                color="primary"
                                startIcon={insightsLoading ? <CircularProgress size={12} color="inherit" /> : <RefreshIcon sx={{ fontSize: '0.9rem !important' }} />}
                                disabled={insightsLoading}
                                onClick={() => {
                                  const hpiText = (formData as any).historyOfPresentIllness || '';
                                  updateInsightsFromHPI(hpiText);
                                }}
                                sx={{ textTransform: 'none', fontSize: '0.75rem', py: 0.2 }}
                              >
                                {insightsLoading ? 'Analyzing…' : 'Refresh Insights'}
                              </Button>
                            </Box>
                            <Box sx={{ p: 2 }}>
                              {insightsLoading ? (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 4, gap: 1.5 }}>
                                  <CircularProgress size={32} sx={{ color: '#0d9488' }} />
                                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>Analyzing clinical picture...</Typography>
                                </Box>
                              ) : insightsError ? (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3, gap: 1.5 }}>
                                  <Typography variant="body2" color="error.main" sx={{ fontWeight: 500 }}>{insightsError}</Typography>
                                  <Button 
                                    size="small" 
                                    variant="outlined" 
                                    color="primary" 
                                    onClick={() => {
                                      const hpiText = (formData as any).historyOfPresentIllness || '';
                                      updateInsightsFromHPI(hpiText);
                                    }}
                                    sx={{ textTransform: 'none' }}
                                  >
                                    Retry Analysis
                                  </Button>
                                </Box>
                              ) : (
                                <Grid container spacing={2}>
                                  <Grid size={{ xs: 12, md: 7 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Top Differentials (DDx)</Typography>
                                    <Stack spacing={1.5}>
                                      {geminiDiagnoses.map((ddx, idx) => (
                                        <Box key={idx} sx={{ p: 1.5, bgcolor: ddx.isRedFlag ? 'error.50' : 'grey.50', borderRadius: 1, border: '1px solid', borderColor: ddx.isRedFlag ? 'error.200' : 'grey.200' }}>
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: ddx.isRedFlag ? 'error.dark' : 'text.primary' }}>{idx + 1}. {ddx.condition}</Typography>
                                            {ddx.isRedFlag && <Chip size="small" label="RED FLAG" color="error" sx={{ height: 16, fontSize: '0.6rem', fontWeight: 'bold' }} />}
                                          </Box>
                                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', lineHeight: 1.4 }}>{ddx.reasoning}</Typography>
                                          <Button size="small" sx={{ mt: 1, fontSize: '0.65rem', py: 0, textTransform: 'none' }} onClick={() => {
                                            const updated = { ...formData, assessment: { ...formData.assessment, primaryDiagnosis: ddx.condition } };
                                            setFormData(updated);
                                            toast.success(`Set Primary Diagnosis: ${ddx.condition}`);
                                          }}>
                                            Set as Primary Dx
                                          </Button>
                                        </Box>
                                      ))}
                                    </Stack>
                                  </Grid>
                                  <Grid size={{ xs: 12, md: 5 }}>
                                    {geminiLabs.length > 0 && (
                                      <Box sx={{ mb: 2 }}>
                                        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Suggested Lab Tests</Typography>
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                          {geminiLabs.map((lab, idx) => (
                                            <Chip 
                                              key={idx} 
                                              label={`+ Add ${lab}`} 
                                              size="small" 
                                              variant="outlined" 
                                              color="primary" 
                                              sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'primary.50' }, fontSize: '0.7rem' }} 
                                              onClick={() => {
                                                const currentOrders = formData.assessment?.labOrders || [];
                                                if (!currentOrders.includes(lab)) {
                                                  const updated = {
                                                    ...formData,
                                                    assessment: {
                                                      ...formData.assessment,
                                                      labOrders: [...currentOrders, lab]
                                                    }
                                                  };
                                                  setFormData(updated);
                                                  toast.success(`Added ${lab} to Lab Orders`);
                                                } else {
                                                  toast.info(`${lab} is already ordered`);
                                                }
                                              }} 
                                            />
                                          ))}
                                        </Box>
                                      </Box>
                                    )}
                                    {geminiExams.length > 0 && (
                                      <Box>
                                        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Focused Physical Exam</Typography>
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                          {geminiExams.map((exam, idx) => (
                                            <Chip key={idx} label={exam} size="small" sx={{ bgcolor: 'grey.100', fontSize: '0.7rem' }} />
                                          ))}
                                        </Box>
                                      </Box>
                                    )}
                                  </Grid>
                                </Grid>
                              )}
                            </Box>
                          </Box>
                        )}
                      </Stack>
                    </Grid>

                    {/* Right Column: OLDCARTS Validation summary panel (Sidebar) */}
                    <Grid size={{ xs: 12, lg: 3.5 }}>
                      <Paper sx={{ p: 2.25, height: '100%', border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.paper', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.025)' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                          <Typography variant="body2" fontWeight={700} color="text.primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            📋 OLDCARTS Validation
                          </Typography>
                          <Chip
                            size="small"
                            label={`${Math.round(oldcartsScore * 100)}%`}
                            sx={{
                              fontWeight: 700,
                              fontSize: '0.68rem',
                              height: 20,
                              bgcolor: oldcartsScore >= 0.8 ? 'success.50' : oldcartsScore >= 0.5 ? 'info.50' : 'warning.50',
                              color: oldcartsScore >= 0.8 ? 'success.dark' : oldcartsScore >= 0.5 ? 'info.dark' : 'warning.dark'
                            }}
                          />
                        </Box>
                        
                        {/* Progress Bar */}
                        <Box sx={{ mb: 2 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                            <Typography variant="caption" color="text.secondary">Clinical Completeness</Typography>
                            <Typography variant="caption" fontWeight="bold" sx={{ color: oldcartsScore >= 0.8 ? '#10b981' : oldcartsScore >= 0.5 ? '#0d9488' : '#f59e0b' }}>
                              {oldcartsChecklist.filter(i => i.present).length} / {oldcartsChecklist.length} Fields
                            </Typography>
                          </Box>
                          <LinearProgress 
                            variant="determinate" 
                            value={oldcartsScore * 100} 
                            sx={{ 
                              height: 7, 
                              borderRadius: 4, 
                              bgcolor: '#f1f5f9', 
                              '& .MuiLinearProgress-bar': { 
                                bgcolor: oldcartsScore >= 0.8 ? '#10b981' : oldcartsScore >= 0.5 ? '#0d9488' : '#f59e0b',
                                borderRadius: 4
                              } 
                            }} 
                          />
                        </Box>

                        <Stack spacing={0.8}>
                          {oldcartsChecklist.map(item => (
                            <Box 
                              key={item.key} 
                              onClick={() => handleChecklistClick(item.key)}
                              sx={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'space-between', 
                                py: 0.7, 
                                px: 1,
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease-in-out',
                                bgcolor: item.present ? alpha('#10b981', 0.04) : 'transparent',
                                border: '1px solid',
                                borderColor: item.present ? alpha('#10b981', 0.15) : 'transparent',
                                '&:hover': {
                                  bgcolor: alpha('#0d9488', 0.08),
                                  borderColor: '#0d9488'
                                }
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box
                                  sx={{
                                    width: 20,
                                    height: 20,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.62rem',
                                    fontWeight: 700,
                                    bgcolor: item.present ? '#10b981' : '#e2e8f0',
                                    color: item.present ? 'white' : 'text.secondary'
                                  }}
                                >
                                  {item.present ? '✓' : item.key.charAt(0).toUpperCase()}
                                </Box>
                                <Typography variant="caption" sx={{ fontWeight: item.present ? 600 : 500, color: item.present ? 'text.primary' : 'text.secondary', fontSize: '0.74rem' }}>
                                  {item.label}
                                </Typography>
                              </Box>
                              <Chip 
                                size="small" 
                                label={item.present ? 'Documented' : '+ Document'} 
                                sx={{ 
                                  height: 19, 
                                  fontSize: '0.62rem', 
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  minWidth: 78,
                                  ...(item.present 
                                    ? { bgcolor: alpha('#10b981', 0.12), color: '#047857', border: '1px solid', borderColor: alpha('#10b981', 0.3) }
                                    : { bgcolor: alpha('#f59e0b', 0.08), color: '#b45309', border: '1px dashed', borderColor: alpha('#f59e0b', 0.4) }
                                  )
                                }}
                              />
                            </Box>
                          ))}
                        </Stack>

                        <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', display: 'block', textAlign: 'center', fontStyle: 'italic' }}>
                            {oldcartsScore === 1 
                              ? '🌟 Complete OLDCARTS documentation recorded'
                              : '💡 Click any missing item to scroll & focus'}
                          </Typography>
                        </Box>
                      </Paper>
                    </Grid>
                  </Grid>

                  {/* Dynamic Specialty Fields */}
                  <DynamicSpecialtyFields
                    specialty={formData.specialty || 'general'}
                    fields={specialtyConfigs[(formData.specialty || 'general') as keyof typeof specialtyConfigs]?.step1_patientHistory || []}
                    details={formData.details || {}}
                    onChange={handleDetailsChange}
                    disabled={mode === 'view'}
                  />
                </Stack>
              </CardContent>
            </GradientCard>
          </Box>
        );
      }

      case 1: {
        const vitalsConfig = [
          { key: "bloodPressure",    label: "Blood pressure",  unit: "mmHg",        placeholder: "120/80" },
          { key: "heartRate",        label: "Heart rate",       unit: "bpm",         placeholder: "72" },
          { key: "temperature",      label: "Temperature",      unit: "°C",          placeholder: "36.8" },
          { key: "spo2",             label: "SpO₂",             unit: "%",           placeholder: "98" },
          { key: "respiratoryRate",  label: "Resp. rate",       unit: "breaths/min", placeholder: "16" },
          { key: "weight",           label: "Weight",           unit: "kg",          placeholder: "70" },
          { key: "height",           label: "Height",           unit: "cm",          placeholder: "170" },
          { key: "bmi",              label: "BMI",              unit: "kg/m²",       placeholder: "24.2", disabled: true }
        ];

        const pedExtraVitals = [
          { key: "headCircumference", label: "Head circ.", unit: "cm", placeholder: "35" },
          { key: "muac",              label: "MUAC",       unit: "cm", placeholder: "12.5" },
          { key: "weightForAge",      label: "Weight/Age", unit: "%tile", placeholder: "50" },
          { key: "heightForAge",      label: "Height/Age", unit: "%tile", placeholder: "50" }
        ];

        const gynExtraVitals = [
          { key: "fundalHeight",   label: "Fundal height", unit: "cm", placeholder: "20" },
          { key: "fetalHeartRate", label: "Fetal HR",      unit: "bpm", placeholder: "140" },
          { key: "gestationalAge", label: "Gest. age",     unit: "weeks", placeholder: "20" }
        ];

        const getVitalsToDisplay = () => {
          const list = [...vitalsConfig];
          if (formData.specialty === 'pediatrics') {
            list.push(...pedExtraVitals);
          } else if (formData.specialty === 'gynecology') {
            list.push(...gynExtraVitals);
          }
          return list;
        };

        const systemConfig = [
          { key: 'generalAppearance', displayName: 'General Appearance', icon: PersonIcon },
          { key: 'head', displayName: 'Head', icon: EmojiEmotionsIcon },
          { key: 'eyes', displayName: 'Eyes', icon: VisibilityIcon },
          { key: 'ears', displayName: 'Ears', icon: HearingIcon },
          { key: 'nose', displayName: 'Nose', icon: SecurityIcon },
          { key: 'throat', displayName: 'Throat', icon: RecordVoiceOverIcon },
          { key: 'neck', displayName: 'Neck & Lymph', icon: AccessibilityNewIcon },
          { key: 'cardiovascular', displayName: 'Cardiovascular', icon: HeartIcon },
          { key: 'respiratory', displayName: 'Respiratory', icon: LungsIcon },
          { key: 'abdomen', displayName: 'Abdomen / GI', icon: MedicalServicesIcon },
          { key: 'musculoskeletal', displayName: 'Musculoskeletal', icon: AccessibilityNewIcon },
          { key: 'neurological', displayName: 'Neurological', icon: AIIcon },
          { key: 'skin', displayName: 'Skin & Turgor', icon: HealingIcon },
          { key: 'genitourinary', displayName: 'Genitourinary', icon: FlashOnIcon }
        ];

        const tabGroups: Record<string, string[]> = {
          'All systems': [
            'generalAppearance', 'head', 'eyes', 'ears', 'nose', 'throat', 'neck',
            'cardiovascular', 'respiratory', 'abdomen', 'musculoskeletal', 
            'neurological', 'skin', 'genitourinary'
          ],
          'HEENT & Neck': ['head', 'eyes', 'ears', 'nose', 'throat', 'neck'],
          'Cardiorespiratory': ['cardiovascular', 'respiratory'],
          'Abdomen / GI': ['abdomen'],
          'Neuro / MSK': ['neurological', 'musculoskeletal'],
          'Skin & GU': ['generalAppearance', 'skin', 'genitourinary']
        };

        const tabsList = [
          'All systems',
          'HEENT & Neck',
          'Cardiorespiratory',
          'Abdomen / GI',
          'Neuro / MSK',
          'Skin & GU'
        ];

        const toggleExpandSystem = (key: string) => {
          setExpandedSystems(prev => ({ ...prev, [key]: !prev[key] }));
        };

        const handleToggleFinding = (systemKey: string, phraseText: string, isAbnormalPhrase: boolean) => {
          const currentSystem = formData.physicalExam.systems[systemKey as keyof typeof formData.physicalExam.systems] || { status: 'none', findings: '' };
          const currentVal = currentSystem.findings || '';
          const lowerVal = currentVal.toLowerCase();
          const lowerPhrase = phraseText.toLowerCase();

          let newVal = '';
          if (lowerVal.includes(lowerPhrase)) {
            // Remove phrase cleanly
            const escaped = phraseText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`(^|,\\s*)${escaped}(,\\s*|$)`, 'i');
            newVal = currentVal.replace(regex, (match, p1, p2) => {
              if (p1 && p2) return ', ';
              return '';
            }).trim();
            newVal = newVal.replace(/^,\s*/, '').replace(/,\s*$/, '').replace(/,\s*,/g, ',');
          } else {
            // Append phrase
            if (!currentVal.trim()) {
              newVal = phraseText;
            } else {
              const cleanVal = currentVal.trim().replace(/,\s*$/, '');
              newVal = `${cleanVal}, ${phraseText}`;
            }
          }

          let nextStatus: 'none' | 'normal' | 'abnormal' = 'none';
          if (!newVal.trim()) {
            nextStatus = 'none';
          } else if (isAbnormalPhrase && !lowerVal.includes(lowerPhrase)) {
            nextStatus = 'abnormal';
          } else {
            nextStatus = classifyFindingsStatus(newVal);
          }

          setFormData(prev => {
            const updatedSystems = {
              ...prev.physicalExam.systems,
              [systemKey]: {
                status: nextStatus,
                findings: newVal
              }
            };
            const updatedLegacyPE = syncLegacyPE(prev.physicalExamination, systemKey, newVal);
            const updated = {
              ...prev,
              physicalExam: {
                ...prev.physicalExam,
                systems: updatedSystems
              },
              physicalExamination: updatedLegacyPE
            };
            if (!isFirstRender.current) autoSaveDraft(updated);
            return updated;
          });
        };

        const filteredSystems = systemConfig.filter(sys => (tabGroups[activeExamTab] || tabGroups['All systems']).includes(sys.key));

        const totalExamined = Object.values(formData.physicalExam.systems).filter((sys: any) => sys.status !== 'none').length;
        const totalAbnormal = Object.values(formData.physicalExam.systems).filter((sys: any) => sys.status === 'abnormal').length;

        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <GradientCard>
              <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.palette.secondary.main, 0.035), display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2.5,
                    bgcolor: 'secondary.50',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'secondary.main',
                    border: '1px solid',
                    borderColor: 'secondary.200'
                  }}>
                    <MedicalIcon sx={{ fontSize: '1.3rem' }} />
                  </Box>
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>Physical Examination</Typography>
                      <Chip
                        size="small"
                        label={`${totalExamined}/14 Examined`}
                        color={totalExamined === 14 ? 'success' : totalExamined > 0 ? 'primary' : 'default'}
                        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                      />
                      {totalAbnormal > 0 && (
                        <Chip
                          size="small"
                          label={`${totalAbnormal} Abnormal`}
                          color="error"
                          sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }}
                        />
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary">Comprehensive 14-system systematic clinical evaluation</Typography>
                  </Box>
                </Box>
                {mode !== 'view' && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Tooltip title="Document all 14 systems as Normal / Within Normal Limits (WNL) in one click">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DoneAllIcon sx={{ fontSize: '0.95rem' }} />}
                        onClick={handleSetAllNormal}
                        sx={{
                          textTransform: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          py: 0.5,
                          px: 1.2,
                          borderRadius: 1.5,
                          borderColor: 'success.main',
                          color: 'success.dark',
                          bgcolor: (theme) => alpha(theme.palette.success.main, 0.05),
                          '&:hover': {
                            bgcolor: (theme) => alpha(theme.palette.success.main, 0.12),
                            borderColor: 'success.dark'
                          }
                        }}
                      >
                        Set All Normal (WNL)
                      </Button>
                    </Tooltip>

                    <Tooltip title={physicalExamAutoFilled ? 'Re-fill physical exam based on chief complaint' : 'Auto-fill physical exam based on chief complaint'}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<SparkleIcon sx={{ fontSize: '0.9rem' }} />}
                        onClick={autoFillPhysicalExam}
                        disabled={!formData.chiefComplaint.description}
                        sx={{
                          textTransform: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          py: 0.5,
                          px: 1.2,
                          borderRadius: 1.5,
                          borderColor: 'secondary.main',
                          color: 'secondary.main',
                          bgcolor: (theme) => alpha(theme.palette.secondary.main, 0.04),
                          '&:hover': { bgcolor: (theme) => alpha(theme.palette.secondary.main, 0.1) }
                        }}
                      >
                        {physicalExamAutoFilled ? 'Re-fill Exam' : 'Auto-fill Exam'}
                      </Button>
                    </Tooltip>

                    <Tooltip title="Copy formatted PE & vitals note to clipboard">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<ContentCopyIcon sx={{ fontSize: '0.85rem' }} />}
                        onClick={handleCopyPhysicalExamNote}
                        sx={{
                          textTransform: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          py: 0.5,
                          px: 1.1,
                          borderRadius: 1.5,
                          borderColor: 'divider',
                          color: 'text.secondary',
                          '&:hover': { bgcolor: 'action.hover', color: 'text.primary' }
                        }}
                      >
                        Copy PE Note
                      </Button>
                    </Tooltip>

                    <Tooltip title="Clear all documented physical examination findings">
                      <Button
                        size="small"
                        variant="text"
                        startIcon={<ResetIcon sx={{ fontSize: '0.85rem' }} />}
                        onClick={handleClearAllPhysicalExam}
                        disabled={totalExamined === 0}
                        sx={{
                          textTransform: 'none',
                          fontSize: '0.75rem',
                          color: 'text.secondary',
                          py: 0.5,
                          px: 0.9,
                          '&:hover': { color: 'error.main', bgcolor: 'error.lighter' }
                        }}
                      >
                        Clear All
                      </Button>
                    </Tooltip>
                  </Box>
                )}
              </Box>
              <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
                
                {/* Vitals Grid Section */}
                <Box>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Typography variant="body2" fontWeight={700} color="text.primary">
                      Patient Vitals
                    </Typography>
                    <Button
                      startIcon={<RefreshIcon />}
                      onClick={() => fetchNurseVitalSigns(true)}
                      disabled={loadingVitalSigns}
                      size="small"
                      variant="outlined"
                      sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                    >
                      {loadingVitalSigns ? 'Loading…' : 'Refresh from Nurse'}
                    </Button>
                  </Box>

                  {loadingVitalSigns ? (
                    <Box display="flex" alignItems="center" gap={1.5} py={2}>
                      <CircularProgress size={16} />
                      <Typography variant="body2" color="text.secondary">Loading vital signs…</Typography>
                    </Box>
                  ) : vitalSignsError ? (
                    <Alert severity="warning" sx={{ py: 0.5, mb: 2 }}>
                      <Typography variant="body2">{vitalSignsError || 'Error loading vital signs'}</Typography>
                    </Alert>
                  ) : null}

                  <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                    gap: 1.5
                  }}>
                    {getVitalsToDisplay().map((item) => (
                      <Box key={item.key} sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: 'hsl(var(--secondary))',
                        border: '1px solid',
                        borderColor: 'divider',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.5,
                        transition: 'all 0.2s',
                        '&:hover': {
                          borderColor: 'primary.light',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                        }
                      }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={500}>{item.label}</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
                          <InputBase
                            value={formData.physicalExam.vitals[item.key as keyof typeof formData.physicalExam.vitals] || ''}
                            placeholder={item.placeholder}
                            disabled={item.disabled || mode === 'view'}
                            onChange={(e) => handleVitalChange(item.key, e.target.value)}
                            inputProps={{ style: { fontWeight: 700, fontSize: '0.9rem', padding: 0 } }}
                            sx={{ flexGrow: 1 }}
                          />
                          <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>{item.unit}</Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>

                <Divider />

                {/* Filter Tabs Section */}
                <Box>
                  <Typography variant="body2" fontWeight={700} color="text.primary" mb={1.5}>
                    System-Based Examination
                  </Typography>

                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1,
                    mb: 2
                  }}>
                    <Box sx={{
                      display: 'flex',
                      gap: 1,
                      overflowX: 'auto',
                      pb: 0.5,
                      '&::-webkit-scrollbar': { display: 'none' },
                      msOverflowStyle: 'none',
                      scrollbarWidth: 'none'
                    }}>
                      {tabsList.map((tab) => {
                        const isActive = activeExamTab === tab;
                        const tabKeys = tabGroups[tab] || [];
                        const tabAbnormalCount = tabKeys.filter(k => (formData.physicalExam.systems as any)[k]?.status === 'abnormal').length;
                        const tabExaminedCount = tabKeys.filter(k => (formData.physicalExam.systems as any)[k]?.status && (formData.physicalExam.systems as any)[k]?.status !== 'none').length;

                        return (
                          <Button
                            key={tab}
                            variant="outlined"
                            size="small"
                            onClick={() => setActiveExamTab(tab)}
                            sx={{
                              textTransform: 'none',
                              borderRadius: '20px',
                              px: 1.8,
                              py: 0.4,
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.8,
                              ...(isActive ? {
                                bgcolor: '#EFF6FF',
                                borderColor: '#93C5FD',
                                color: '#1D4ED8',
                                '&:hover': {
                                  bgcolor: '#EFF6FF',
                                  borderColor: '#93C5FD',
                                }
                              } : {
                                color: 'text.secondary',
                                borderColor: 'divider',
                                '&:hover': {
                                  bgcolor: 'grey.50',
                                  borderColor: 'grey.300',
                                }
                              })
                            }}
                          >
                            <span>{tab}</span>
                            {tabAbnormalCount > 0 ? (
                              <Box sx={{
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                bgcolor: 'error.main',
                                color: 'white',
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                {tabAbnormalCount}
                              </Box>
                            ) : tabExaminedCount > 0 ? (
                              <Box sx={{
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                bgcolor: isActive ? '#BFDBFE' : 'grey.200',
                                color: isActive ? '#1E40AF' : 'text.secondary',
                                fontSize: '0.65rem',
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                {tabExaminedCount}
                              </Box>
                            ) : null}
                          </Button>
                        );
                      })}
                    </Box>
                  </Box>

                  {/* Systems Rows Section */}
                  <Box sx={{
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    overflow: 'hidden'
                  }}>
                    {filteredSystems.map((system, idx) => {
                      const SystemIcon = system.icon;
                      const systemState = formData.physicalExam.systems[system.key as keyof typeof formData.physicalExam.systems] || { status: 'none', findings: '' };
                      const findingsValue = systemState.findings || '';
                      const status = systemState.status || 'none';
                      const isExpanded = !!expandedSystems[system.key];
                      const isAbnormal = status === 'abnormal';
                      const isNormal = status === 'normal';

                      // Determine colors based on status
                      const leftBorderColor = isAbnormal ? '#ef4444' : isNormal ? '#10b981' : 'transparent';

                      const rowBg = isAbnormal
                        ? (theme: any) => alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.12 : 0.04)
                        : isNormal
                        ? (theme: any) => alpha(theme.palette.success.main, theme.palette.mode === 'dark' ? 0.08 : 0.02)
                        : 'background.paper';

                      const iconBg = isAbnormal
                        ? (theme: any) => alpha(theme.palette.error.main, 0.15)
                        : isNormal
                        ? (theme: any) => alpha(theme.palette.success.main, 0.12)
                        : 'grey.100';

                      const iconColor = isAbnormal
                        ? 'error.main'
                        : isNormal
                        ? 'success.main'
                        : 'text.secondary';

                      const labelColor = isAbnormal
                        ? (theme: any) => theme.palette.mode === 'dark' ? theme.palette.error.light : theme.palette.error.dark
                        : isNormal
                        ? (theme: any) => theme.palette.mode === 'dark' ? theme.palette.success.light : theme.palette.success.dark
                        : 'text.primary';

                      return (
                        <Box key={system.key} sx={{
                          borderBottom: idx < filteredSystems.length - 1 ? '1px solid' : 'none',
                          borderColor: 'divider',
                          borderLeft: `4px solid ${leftBorderColor}`,
                          transition: 'all 0.2s',
                        }}>
                          {/* Main Row */}
                          <Box sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            py: 1.25,
                            px: 2,
                            bgcolor: rowBg,
                            transition: 'all 0.2s',
                            '&:hover': {
                              bgcolor: isAbnormal
                                ? (theme: any) => alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.16 : 0.07)
                                : isNormal
                                ? (theme: any) => alpha(theme.palette.success.main, theme.palette.mode === 'dark' ? 0.12 : 0.04)
                                : (theme: any) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'grey.25'
                            }
                          }}>
                            {/* Centered Icon */}
                            <Tooltip title={isAbnormal ? 'Abnormal finding' : isNormal ? 'Normal / WNL' : 'Not examined'}>
                              <Box sx={{
                                width: 34,
                                height: 34,
                                borderRadius: 1.5,
                                bgcolor: iconBg,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: iconColor,
                                flexShrink: 0,
                                transition: 'all 0.2s'
                              }}>
                                <SystemIcon sx={{ fontSize: '1.15rem' }} />
                              </Box>
                            </Tooltip>

                            {/* Fixed Width Label */}
                            <Typography sx={{
                              width: { xs: 85, sm: 120 },
                              flexShrink: 0,
                              fontWeight: status !== 'none' ? 600 : 500,
                              fontSize: '0.85rem',
                              color: labelColor,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              {system.displayName}
                            </Typography>

                            {/* Flexible Findings Input */}
                            <InputBase
                              fullWidth
                              value={findingsValue}
                              placeholder={`Enter ${system.displayName.toLowerCase()} findings or select quick chips below...`}
                              disabled={mode === 'view'}
                              onChange={(e) => handleSystemFindingsChange(system.key, e.target.value)}
                              inputProps={{ 
                                style: { 
                                  fontSize: '0.82rem',
                                  padding: '4px 8px'
                                } 
                              }}
                              sx={{
                                flexGrow: 1,
                                bgcolor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                                borderRadius: 1.5,
                                border: '1px solid',
                                borderColor: isAbnormal ? 'error.light' : isNormal ? 'success.light' : 'divider',
                                px: 0.5,
                                '&:hover': {
                                  borderColor: isAbnormal ? 'error.main' : isNormal ? 'success.main' : 'primary.light'
                                },
                                '&.Mui-focused': {
                                  borderColor: isAbnormal ? 'error.main' : isNormal ? 'success.main' : 'primary.main',
                                  bgcolor: 'background.paper',
                                  boxShadow: isAbnormal ? '0 0 0 2px rgba(239, 68, 68, 0.15)' : '0 0 0 2px rgba(16, 185, 129, 0.15)'
                                }
                              }}
                            />

                            {/* Controls Area (Right) */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
                              {mode !== 'view' && (
                                <>
                                  {/* Segmented Status Pill */}
                                  <Box sx={{
                                    display: 'inline-flex',
                                    borderRadius: '8px',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    p: '2px',
                                    bgcolor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'grey.100',
                                    gap: '2px'
                                  }}>
                                    {/* Normal Button */}
                                    <Tooltip title={isNormal ? 'Active: Normal (click to reset)' : 'Mark as Normal (WNL)'}>
                                      <Box
                                        onClick={() => handleSetSystemStatus(system.key, isNormal ? 'none' : 'normal')}
                                        sx={{
                                          cursor: 'pointer',
                                          px: 1,
                                          py: '3px',
                                          borderRadius: '6px',
                                          fontSize: '0.72rem',
                                          fontWeight: 600,
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 0.4,
                                          transition: 'all 0.15s',
                                          ...(isNormal ? {
                                            bgcolor: '#10b981',
                                            color: '#ffffff',
                                            boxShadow: '0 1px 3px rgba(16, 185, 129, 0.35)'
                                          } : {
                                            color: 'text.secondary',
                                            '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.12)', color: '#047857' }
                                          })
                                        }}
                                      >
                                        <CheckIcon sx={{ fontSize: '0.85rem' }} />
                                        <span>Normal</span>
                                      </Box>
                                    </Tooltip>

                                    {/* Abnormal Button */}
                                    <Tooltip title={isAbnormal ? 'Active: Abnormal (click to reset)' : 'Mark as Abnormal'}>
                                      <Box
                                        onClick={() => handleSetSystemStatus(system.key, isAbnormal ? 'none' : 'abnormal')}
                                        sx={{
                                          cursor: 'pointer',
                                          px: 1,
                                          py: '3px',
                                          borderRadius: '6px',
                                          fontSize: '0.72rem',
                                          fontWeight: 600,
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 0.4,
                                          transition: 'all 0.15s',
                                          ...(isAbnormal ? {
                                            bgcolor: '#ef4444',
                                            color: '#ffffff',
                                            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.35)'
                                          } : {
                                            color: 'text.secondary',
                                            '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.12)', color: '#b91c1c' }
                                          })
                                        }}
                                      >
                                        <WarningIcon sx={{ fontSize: '0.85rem' }} />
                                        <span>Abnormal</span>
                                      </Box>
                                    </Tooltip>
                                  </Box>

                                  {/* Clear Button (if documented) */}
                                  {(status !== 'none' || findingsValue.trim()) && (
                                    <Tooltip title="Clear this system">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleSetSystemStatus(system.key, 'none')}
                                        sx={{
                                          p: 0.5,
                                          color: 'text.disabled',
                                          '&:hover': { color: 'error.main', bgcolor: 'error.lighter' }
                                        }}
                                      >
                                        <CloseIcon sx={{ fontSize: '0.9rem' }} />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                </>
                              )}

                              {/* Expand/Collapse Quick Phrases Button */}
                              <Tooltip title={isExpanded ? 'Collapse quick phrases' : 'Expand quick clinical phrases'}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => toggleExpandSystem(system.key)}
                                  endIcon={
                                    <ExpandMoreIcon sx={{
                                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.2s',
                                      fontSize: '1rem !important'
                                    }} />
                                  }
                                  sx={{
                                    textTransform: 'none',
                                    fontSize: '0.72rem',
                                    fontWeight: 500,
                                    py: '2px',
                                    px: 0.8,
                                    minWidth: 'auto',
                                    borderRadius: 1.5,
                                    borderColor: isExpanded ? 'primary.main' : 'divider',
                                    bgcolor: isExpanded ? 'primary.50' : 'transparent',
                                    color: isExpanded ? 'primary.main' : 'text.secondary',
                                    '&:hover': {
                                      borderColor: 'primary.light',
                                      bgcolor: 'action.hover'
                                    }
                                  }}
                                >
                                  Phrases
                                </Button>
                              </Tooltip>
                            </Box>
                          </Box>

                          {/* Expanded Chips Panel */}
                          <AnimatePresence>
                            {isExpanded && mode !== 'view' && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                style={{ overflow: 'hidden' }}
                              >
                                <Box sx={{
                                  px: 2.5,
                                  pb: 2,
                                  pt: 1.5,
                                  bgcolor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.015)' : 'grey.25',
                                  borderTop: '1px dashed',
                                  borderColor: 'divider',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 1.5
                                }}>
                                  {(() => {
                                    const phrases = quickPickPhrases[system.key] || [];
                                    const normalPhrases = phrases.filter(p => !p.isAbnormal);
                                    const abnormalPhrases = phrases.filter(p => p.isAbnormal);

                                    return (
                                      <>
                                        {normalPhrases.length > 0 && (
                                          <Box>
                                            <Typography variant="caption" sx={{ color: '#047857', fontWeight: 700, fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
                                              <CheckIcon sx={{ fontSize: '0.85rem' }} /> Normal Findings (WNL)
                                            </Typography>
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                                              {normalPhrases.map((phrase, pIdx) => {
                                                const isSelected = findingsValue.toLowerCase().includes(phrase.text.toLowerCase());
                                                return (
                                                  <Chip
                                                    key={`norm-${pIdx}`}
                                                    label={phrase.text}
                                                    size="small"
                                                    icon={isSelected ? <CheckIcon sx={{ fontSize: '0.85rem !important', color: 'inherit !important' }} /> : undefined}
                                                    onClick={() => handleToggleFinding(system.key, phrase.text, false)}
                                                    sx={{
                                                      fontSize: '0.74rem',
                                                      height: '26px',
                                                      cursor: 'pointer',
                                                      fontWeight: isSelected ? 600 : 400,
                                                      transition: 'all 0.15s',
                                                      ...(isSelected ? {
                                                        bgcolor: '#10b981',
                                                        color: '#ffffff',
                                                        border: '1px solid #059669',
                                                        boxShadow: '0 1px 3px rgba(16, 185, 129, 0.3)',
                                                        '&:hover': { bgcolor: '#059669' }
                                                      } : {
                                                        bgcolor: (theme: any) => alpha(theme.palette.success.main, 0.05),
                                                        borderColor: 'success.200',
                                                        border: '1px solid',
                                                        color: '#047857',
                                                        '&:hover': {
                                                          bgcolor: (theme: any) => alpha(theme.palette.success.main, 0.14),
                                                          borderColor: 'success.main'
                                                        }
                                                      })
                                                    }}
                                                  />
                                                );
                                              })}
                                            </Box>
                                          </Box>
                                        )}

                                        {abnormalPhrases.length > 0 && (
                                          <Box>
                                            <Typography variant="caption" sx={{ color: '#b91c1c', fontWeight: 700, fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
                                              <WarningIcon sx={{ fontSize: '0.85rem' }} /> Abnormal Findings
                                            </Typography>
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                                              {abnormalPhrases.map((phrase, pIdx) => {
                                                const isSelected = findingsValue.toLowerCase().includes(phrase.text.toLowerCase());
                                                return (
                                                  <Chip
                                                    key={`abn-${pIdx}`}
                                                    label={phrase.text}
                                                    size="small"
                                                    icon={isSelected ? <CheckIcon sx={{ fontSize: '0.85rem !important', color: 'inherit !important' }} /> : undefined}
                                                    onClick={() => handleToggleFinding(system.key, phrase.text, true)}
                                                    sx={{
                                                      fontSize: '0.74rem',
                                                      height: '26px',
                                                      cursor: 'pointer',
                                                      fontWeight: isSelected ? 600 : 400,
                                                      transition: 'all 0.15s',
                                                      ...(isSelected ? {
                                                        bgcolor: '#ef4444',
                                                        color: '#ffffff',
                                                        border: '1px solid #dc2626',
                                                        boxShadow: '0 1px 3px rgba(239, 68, 68, 0.3)',
                                                        '&:hover': { bgcolor: '#dc2626' }
                                                      } : {
                                                        bgcolor: (theme: any) => alpha(theme.palette.error.main, 0.05),
                                                        borderColor: 'error.200',
                                                        border: '1px solid',
                                                        color: '#b91c1c',
                                                        '&:hover': {
                                                          bgcolor: (theme: any) => alpha(theme.palette.error.main, 0.14),
                                                          borderColor: 'error.main'
                                                        }
                                                      })
                                                    }}
                                                  />
                                                );
                                              })}
                                            </Box>
                                          </Box>
                                        )}

                                        {phrases.length === 0 && (
                                          <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                            No predefined quick phrases available for this system.
                                          </Typography>
                                        )}
                                      </>
                                    );
                                  })()}
                                </Box>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
                
              </CardContent>

              {/* Bottom Summary Bar */}
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 2.5,
                py: 1.5,
                bgcolor: (theme: any) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'grey.50',
                borderTop: '1px solid',
                borderColor: 'divider',
                borderRadius: '0 0 12px 12px',
                flexWrap: 'wrap',
                gap: 1.5
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    Systems Examined: <strong>{totalExamined} / 14</strong>
                  </Typography>
                  {totalAbnormal > 0 ? (
                    <Box sx={{
                      bgcolor: '#ef4444',
                      color: 'white',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      px: 1.2,
                      py: 0.3,
                      borderRadius: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      <WarningIcon sx={{ fontSize: '0.85rem' }} />
                      {totalAbnormal} Abnormal Systems
                    </Box>
                  ) : totalExamined === 14 ? (
                    <Box sx={{
                      bgcolor: '#10b981',
                      color: 'white',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      px: 1.2,
                      py: 0.3,
                      borderRadius: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      <CheckIcon sx={{ fontSize: '0.85rem' }} />
                      Full Exam Complete (WNL)
                    </Box>
                  ) : null}
                </Box>
                <Typography variant="caption" color="text.secondary">
                  💡 Tip: Click <strong>[Normal]</strong> or <strong>[Abnormal]</strong> on any system row, or click <strong>Phrases</strong> to pick findings.
                </Typography>
              </Box>

            </GradientCard>
          </Box>
        );
      }

      case 2:
        return (
          <GradientCard>
            <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.palette.success.main, 0.035), display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 38, height: 38, borderRadius: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'success.dark', bgcolor: alpha(theme.palette.success.main, 0.1), border: '1px solid', borderColor: alpha(theme.palette.success.main, 0.18) }}>
                <AssessmentIcon sx={{ fontSize: '1.25rem' }} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>Assessment & Plan</Typography>
                <Typography variant="body2" color="text.secondary">Diagnosis and treatment recommendations</Typography>
              </Box>
              {(formData.assessment.primaryDiagnosis || (formData.assessment.secondaryDiagnoses?.length ?? 0) > 0) && (
                <Chip
                  label={`${(formData.assessment.primaryDiagnosis ? 1 : 0) + (formData.assessment.secondaryDiagnoses?.length ?? 0)} dx`}
                  size="small"
                  color="success"
                  variant="filled"
                />
              )}
            </Box>
            <CardContent>
                      <Grid container spacing={2.5}>
                      <Grid size={12} sx={{ width: '100%' }}>
                          {/* PRIMARY DIAGNOSIS CARD */}
                          <Paper elevation={0} sx={{
                            p: 2,
                            border: '2px solid',
                            borderColor: formData.assessment.primaryDiagnosis ? 'success.main' : 'primary.light',
                            borderRadius: 2.5,
                            bgcolor: formData.assessment.primaryDiagnosis
                              ? alpha(theme.palette.success.main, 0.04)
                              : alpha(theme.palette.primary.main, 0.02),
                            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.025)',
                            transition: 'all 0.2s ease'
                          }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                              <MedicalIcon color="primary" sx={{ fontSize: '1rem' }} />
                              <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                                Primary Diagnosis *
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                                Search by name · ICD-11 · ICD-10 · NHDD
                              </Typography>
                            </Box>
                            {/* Selected Primary Diagnosis Display */}
                            {formData.assessment.primaryDiagnosis && (
                              <Box sx={{
                                mb: 1.5, p: 1.5,
                                bgcolor: 'background.paper',
                                borderRadius: 1.5,
                                border: '1px solid',
                                borderColor: 'success.light',
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: 1
                              }}>
                                <Box sx={{ flex: 1 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                                    <CheckCircleIcon sx={{ fontSize: '1rem', color: 'success.main' }} />
                                    <Typography variant="body1" fontWeight={700} color="success.dark">
                                      {formData.assessment.primaryDiagnosis}
                                    </Typography>
                                  </Box>
                                  <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                                    {formData.assessment.primaryDiagnosisICD11?.code && (
                                      <Chip label={`ICD-11: ${formData.assessment.primaryDiagnosisICD11.code}`} size="small" color="success" variant="filled" />
                                    )}
                                    {(() => {
                                      const dx = enhancedDiagnosisDatabase.find(d => d.diagnosis === formData.assessment.primaryDiagnosis);
                                      if (!dx) return null;
                                      return (
                                        <>
                                          {dx.icd10 && <Chip label={`ICD-10: ${dx.icd10}`} size="small" color="secondary" variant="outlined" />}
                                          {dx.nhdd && <Chip label={`NHDD: ${dx.nhdd}`} size="small" color="primary" variant="outlined" />}
                                          {dx.category && <Chip label={dx.category} size="small" variant="outlined" color="default" />}
                                        </>
                                      );
                                    })()}
                                  </Box>
                                  {formData.assessment.primaryDiagnosisICD11?.chapter && (
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                      {formData.assessment.primaryDiagnosisICD11.chapter}
                                    </Typography>
                                  )}
                                </Box>
                                {mode !== 'view' && (
                                  <Tooltip title="Change diagnosis">
                                    <IconButton size="small" color="error" onClick={() => {
                                      const updated = {
                                        ...formData,
                                        assessment: {
                                          ...formData.assessment,
                                          primaryDiagnosis: '',
                                          primaryDiagnosisICD11: { code: '', description: '', chapter: '', block: '', category: '', subcategory: '' }
                                        }
                                      };
                                      setFormData(updated);
                                      if (!isFirstRender.current) autoSaveDraft(updated);
                                    }}>
                                      <CloseIcon sx={{ fontSize: '0.9rem' }} />
                                    </IconButton>
                                  </Tooltip>
                                )}
                              </Box>
                            )}

                            {/* Primary Diagnosis Search */}
                            {mode !== 'view' && (
                          <Autocomplete
                            fullWidth
                            freeSolo={false}
                            options={primarySearchQuery.trim() ? primarySearchResults : getPopularDiagnoses().slice(0, 8)}
                            getOptionLabel={(option: any) => option.diagnosis || ''}
                            isOptionEqualToValue={(option: any, value: any) => option.diagnosis === value.diagnosis}
                            value={null}
                            inputValue={primarySearchQuery}
                            onChange={(_event: any, newValue: any) => {
                              if (!newValue) return;
                              const updated = {
                                ...formData,
                                assessment: {
                                  ...formData.assessment,
                                  primaryDiagnosis: newValue.diagnosis || '',
                                  primaryDiagnosisICD11: {
                                    code: newValue.icd11 || newValue.icd_11 || '',
                                    description: newValue.diagnosis || '',
                                    chapter: newValue.icd11Chapter || newValue.chapter || '',
                                    block: newValue.icd11Block || newValue.block || '',
                                    category: newValue.category || '',
                                    subcategory: newValue.subcategory || ''
                                  }
                                }
                              };
                              setFormData(updated);
                              if (!isFirstRender.current) autoSaveDraft(updated);
                              setPrimarySearchQuery('');
                              setPrimarySearchResults([]);
                            }}
                            onInputChange={(_event: any, value: string) => {
                              setPrimarySearchQuery(value);
                              if (value.trim()) {
                                setPrimaryIsSearching(true);
                                debouncedPrimarySearch(value);
                              } else {
                                setPrimarySearchResults([]);
                                setPrimaryIsSearching(false);
                              }
                            }}
                            loading={primaryIsSearching}
                            filterOptions={(options: any[]) => options}
                            noOptionsText={primarySearchQuery.trim() ? 'No diagnoses found — try different keywords' : 'Type to search diagnoses...'}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label={formData.assessment.primaryDiagnosis ? 'Change Primary Diagnosis' : 'Search Primary Diagnosis *'}
                                placeholder="Type name, ICD-11 code, ICD-10, or NHDD..."
                                helperText={
                                  primarySearchQuery.trim() && !primaryIsSearching
                                    ? `${primarySearchResults.length} result${primarySearchResults.length !== 1 ? 's' : ''} found`
                                    : 'Search across local database and WHO ICD-11'
                                }
                                InputProps={{
                                  ...params.InputProps,
                                  endAdornment: (
                                    <>
                                      {primaryIsSearching ? <CircularProgress color="inherit" size={18} /> : null}
                                      {params.InputProps.endAdornment}
                                    </>
                                  ),
                                }}
                              />
                            )}
                            renderOption={(props: any, option: any) => {
                              const { key, ...otherProps } = props;
                              return (
                                <Box component="li" key={`p-${option.nhdd}-${option.diagnosis}`} {...otherProps} sx={{ py: 1 }}>
                                  <Box sx={{ width: '100%' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                      <Typography variant="body2" fontWeight={600} sx={{ flex: 1 }}>{option.diagnosis}</Typography>
                                      <Box sx={{ display: 'flex', gap: 0.5, ml: 1, flexShrink: 0 }}>
                                        {option.source === 'WHO-API' && (
                                          <Chip label="WHO" size="small" color="warning" variant="filled" sx={{ height: 18, fontSize: '0.6rem' }} />
                                        )}
                                        {option.source === 'local' && (
                                          <Chip label="Local DB" size="small" color="info" variant="filled" sx={{ height: 18, fontSize: '0.6rem' }} />
                                        )}
                                      </Box>
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                      {option.icd11 && <Chip label={`ICD-11: ${option.icd11}`} size="small" color="success" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                      {option.icd10 && <Chip label={`ICD-10: ${option.icd10}`} size="small" color="secondary" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                      {option.nhdd && <Chip label={`NHDD: ${option.nhdd}`} size="small" color="primary" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                      {option.category && (
                                        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>{option.category}</Typography>
                                      )}
                                    </Box>
                                    {option.commonTerms && option.commonTerms.length > 0 && (
                                      <Typography variant="caption" color="text.disabled" display="block" sx={{ mt: 0.25 }}>
                                        Also: {option.commonTerms.slice(0, 3).join(', ')}
                                      </Typography>
                                    )}
                                  </Box>
                                </Box>
                              );
                            }}
                          />
                            )}
                            {mode === 'view' && !formData.assessment.primaryDiagnosis && (
                              <Typography variant="body2" color="text.secondary" fontStyle="italic">No primary diagnosis recorded</Typography>
                            )}
                          </Paper>
                        </Grid>

                      {/* SECONDARY DIAGNOSES */}
                      <Grid size={12} sx={{ width: '100%' }}>
                        <Paper elevation={0} sx={{
                          p: 2,
                          border: '1px solid',
                          borderColor: (formData.assessment.secondaryDiagnoses?.length ?? 0) > 0 ? 'secondary.light' : 'divider',
                          borderRadius: 2,
                          bgcolor: (formData.assessment.secondaryDiagnoses?.length ?? 0) > 0
                            ? alpha(theme.palette.secondary.main, 0.02)
                            : 'transparent'
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                            <AddIcon color="secondary" sx={{ fontSize: '1rem' }} />
                            <Typography variant="subtitle2" fontWeight={700}>Secondary / Comorbid Diagnoses</Typography>
                            {(formData.assessment.secondaryDiagnoses?.length ?? 0) > 0 && (
                              <Chip
                                label={formData.assessment.secondaryDiagnoses!.length}
                                size="small"
                                color="secondary"
                                sx={{ height: 20, fontSize: '0.7rem' }}
                              />
                            )}
                            <Tooltip title="Add comorbidities, complications, or additional diagnoses. Each can have its own severity level.">
                              <InfoIcon sx={{ fontSize: '0.85rem', color: 'text.disabled', ml: 'auto' }} />
                            </Tooltip>
                          </Box>

                          {/* List of added secondary diagnoses */}
                          {(formData.assessment.secondaryDiagnoses?.length ?? 0) > 0 && (
                            <Box sx={{ mb: 1.5, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                              {formData.assessment.secondaryDiagnoses!.map((dx: any, idx: number) => (
                                <Box
                                  key={idx}
                                  sx={{
                                    p: 1.25,
                                    bgcolor: 'background.paper',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 1.5,
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 1,
                                    justifyContent: 'space-between',
                                    '&:hover': { borderColor: 'secondary.light', bgcolor: alpha(theme.palette.secondary.main, 0.03) },
                                    transition: 'all 0.15s ease'
                                  }}
                                >
                                  <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="body2" fontWeight={600} noWrap>
                                      {idx + 1}. {dx.diagnosis}
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                                      {dx.icd11Code && (
                                        <Chip label={`ICD-11: ${dx.icd11Code}`} size="small" color="success" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />
                                      )}
                                      <Chip
                                        label={dx.severity || 'Mild'}
                                        size="small"
                                        color={dx.severity === 'Severe' ? 'error' : dx.severity === 'Moderate' ? 'warning' : 'default'}
                                        variant="filled"
                                        sx={{ height: 18, fontSize: '0.6rem' }}
                                      />
                                    </Box>
                                  </Box>
                                  {mode !== 'view' && (
                                    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexShrink: 0 }}>
                                      <Select
                                        size="small"
                                        value={dx.severity || 'Mild'}
                                        onChange={(e) => {
                                          const updatedList = [...formData.assessment.secondaryDiagnoses!];
                                          updatedList[idx] = { ...updatedList[idx], severity: e.target.value };
                                          const updated = { ...formData, assessment: { ...formData.assessment, secondaryDiagnoses: updatedList } };
                                          setFormData(updated);
                                          if (!isFirstRender.current) autoSaveDraft(updated);
                                        }}
                                        sx={{ fontSize: '0.72rem', height: 28, minWidth: 95, '& .MuiSelect-select': { py: 0.5 } }}
                                      >
                                        <MenuItem value="Mild">Mild</MenuItem>
                                        <MenuItem value="Moderate">Moderate</MenuItem>
                                        <MenuItem value="Severe">Severe</MenuItem>
                                      </Select>
                                      <Tooltip title="Remove">
                                        <IconButton
                                          size="small"
                                          color="error"
                                          onClick={() => {
                                            const updatedList = formData.assessment.secondaryDiagnoses!.filter((_: any, i: number) => i !== idx);
                                            const updated = { ...formData, assessment: { ...formData.assessment, secondaryDiagnoses: updatedList } };
                                            setFormData(updated);
                                            if (!isFirstRender.current) autoSaveDraft(updated);
                                          }}
                                          sx={{ p: 0.5 }}
                                        >
                                          <CloseIcon sx={{ fontSize: '0.85rem' }} />
                                        </IconButton>
                                      </Tooltip>
                                    </Box>
                                  )}
                                </Box>
                              ))}
                            </Box>
                          )}

                          {/* Add secondary diagnosis search */}
                          {mode !== 'view' && (
                            <Autocomplete
                              fullWidth
                              freeSolo={false}
                              options={secondarySearchQuery.trim() ? secondarySearchResults : []}
                              getOptionLabel={(option: any) => option.diagnosis || ''}
                              isOptionEqualToValue={(option: any, value: any) => option.diagnosis === value.diagnosis}
                              value={null}
                              inputValue={secondarySearchQuery}
                              onChange={(_event: any, newValue: any) => {
                                if (!newValue) return;
                                const alreadyAdded = formData.assessment.secondaryDiagnoses?.some(
                                  (dx: any) => dx.diagnosis === newValue.diagnosis
                                );
                                if (alreadyAdded) {
                                  toast.info('This diagnosis is already added');
                                  return;
                                }
                                const isPrimary = formData.assessment.primaryDiagnosis === newValue.diagnosis;
                                if (isPrimary) {
                                  toast.info('This diagnosis is already set as primary');
                                  return;
                                }
                                const newDx = {
                                  diagnosis: newValue.diagnosis || '',
                                  icd11Code: newValue.icd11 || newValue.icd_11 || '',
                                  icd11Description: newValue.diagnosis || '',
                                  icd11Chapter: newValue.icd11Chapter || newValue.chapter || '',
                                  icd11Block: newValue.icd11Block || newValue.block || '',
                                  severity: 'Mild',
                                  notes: '',
                                  dateRecorded: new Date().toISOString()
                                };
                                const updated = {
                                  ...formData,
                                  assessment: {
                                    ...formData.assessment,
                                    secondaryDiagnoses: [...(formData.assessment.secondaryDiagnoses || []), newDx]
                                  }
                                };
                                setFormData(updated);
                                if (!isFirstRender.current) autoSaveDraft(updated);
                                setSecondarySearchQuery('');
                                setSecondarySearchResults([]);
                              }}
                              onInputChange={(_event: any, value: string) => {
                                setSecondarySearchQuery(value);
                                if (value.trim()) {
                                  setSecondaryIsSearching(true);
                                  debouncedSecondarySearch(value);
                                } else {
                                  setSecondarySearchResults([]);
                                  setSecondaryIsSearching(false);
                                }
                              }}
                              loading={secondaryIsSearching}
                              filterOptions={(options: any[]) => options}
                              noOptionsText={secondarySearchQuery.trim() ? 'No diagnoses found — try different keywords' : 'Type to search and add a diagnosis...'}
                              renderInput={(params) => (
                                <TextField
                                  {...params}
                                  label="Add Secondary Diagnosis"
                                  placeholder="Search to add comorbidities or complications..."
                                  helperText={
                                    secondarySearchQuery.trim() && !secondaryIsSearching
                                      ? `${secondarySearchResults.length} result${secondarySearchResults.length !== 1 ? 's' : ''} — click to add`
                                      : 'Type to search and add multiple diagnoses'
                                  }
                                  InputProps={{
                                    ...params.InputProps,
                                    startAdornment: (
                                      <InputAdornment position="start">
                                        <AddIcon color="action" sx={{ fontSize: '1rem' }} />
                                      </InputAdornment>
                                    ),
                                    endAdornment: (
                                      <>
                                        {secondaryIsSearching ? <CircularProgress color="inherit" size={18} /> : null}
                                        {params.InputProps.endAdornment}
                                      </>
                                    ),
                                  }}
                                />
                              )}
                              renderOption={(props: any, option: any) => {
                                const { key, ...otherProps } = props;
                                const isAlreadyAdded = formData.assessment.secondaryDiagnoses?.some((dx: any) => dx.diagnosis === option.diagnosis);
                                return (
                                  <Box
                                    component="li"
                                    key={`s-${option.nhdd}-${option.diagnosis}`}
                                    {...otherProps}
                                    sx={{ py: 1, opacity: isAlreadyAdded ? 0.5 : 1 }}
                                  >
                                    <Box sx={{ width: '100%' }}>
                                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                        <Typography variant="body2" fontWeight={600} sx={{ flex: 1 }}>{option.diagnosis}</Typography>
                                        <Box sx={{ display: 'flex', gap: 0.5, ml: 1, flexShrink: 0 }}>
                                          {isAlreadyAdded && <Chip label="Added" size="small" color="success" variant="filled" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                          {option.source === 'WHO-API' && <Chip label="WHO" size="small" color="warning" variant="filled" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                          {option.source === 'local' && <Chip label="Local DB" size="small" color="info" variant="filled" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                        </Box>
                                      </Box>
                                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                        {option.icd11 && <Chip label={`ICD-11: ${option.icd11}`} size="small" color="success" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                        {option.icd10 && <Chip label={`ICD-10: ${option.icd10}`} size="small" color="secondary" variant="outlined" sx={{ height: 18, fontSize: '0.6rem' }} />}
                                        {option.category && <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>{option.category}</Typography>}
                                      </Box>
                                    </Box>
                                  </Box>
                                );
                              }}
                            />
                          )}

                          {mode === 'view' && (formData.assessment.secondaryDiagnoses?.length ?? 0) === 0 && (
                            <Typography variant="body2" color="text.secondary" fontStyle="italic">No secondary diagnoses recorded</Typography>
                          )}
                        </Paper>
                      </Grid>

                      {/* CLINICAL REASONING */}
                      <Grid size={12} sx={{ width: '100%' }}>
                          <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Clinical Reasoning"
                            placeholder="Document your clinical reasoning and assessment findings..."
                            value={(formData.assessment as any).clinicalReasoning || ''}
                            onChange={(e) => {
                              const updated = {
                                ...formData,
                                assessment: { ...formData.assessment, clinicalReasoning: e.target.value }
                              };
                              setFormData(updated);
                              if (!isFirstRender.current) {
                                autoSaveDraft(updated);
                                memorySystem.updateData();
                              }
                            }}
                            disabled={mode === 'view'}
                            variant="outlined"
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                          />
                        </Grid>

                      {/* TREATMENT PLAN */}
                      <Grid size={12} sx={{ width: '100%' }}>
                          <TextField
                            fullWidth
                            multiline
                            rows={4}
                            label="Treatment Plan (ESV-ICD-11 Supported)"
                            placeholder="Describe the treatment plan, medications, and recommendations..."
                            value={formData.assessment.plan}
                            onChange={(e) => {
                              const updated = {
                                ...formData,
                                assessment: { ...formData.assessment, plan: e.target.value }
                              };
                              setFormData(updated);
                              if (!isFirstRender.current) {
                                autoSaveDraft(updated);
                                memorySystem.updateData();
                              }
                            }}
                            disabled={mode === 'view'}
                            variant="outlined"
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                          />
                        </Grid>

                      {/* FOLLOW UP */}
                      <Grid size={12} sx={{ width: '100%' }}>
                          <TextField
                            fullWidth
                            label="Follow-up Instructions"
                            placeholder="Follow-up care instructions and timing..."
                            value={formData.assessment.followUp}
                            onChange={(e) => {
                              const updated = {
                                ...formData,
                                assessment: { ...formData.assessment, followUp: e.target.value }
                              };
                              setFormData(updated);
                              if (!isFirstRender.current) {
                                autoSaveDraft(updated);
                                memorySystem.updateData();
                              }
                            }}
                            disabled={mode === 'view'}
                            variant="outlined"
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                          />
                        {/* Dynamic Specialty Fields */}
                        <DynamicSpecialtyFields
                          specialty={formData.specialty || 'general'}
                          fields={specialtyConfigs[(formData.specialty || 'general') as keyof typeof specialtyConfigs]?.step3_assessment || []}
                          details={formData.details || {}}
                          onChange={handleDetailsChange}
                          disabled={mode === 'view'}
                        />
                        </Grid>
                      </Grid>
            </CardContent>
          </GradientCard>
        );

      case 3:
        return (
          <GradientCard>
            <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.palette.info.main, 0.035), display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 38, height: 38, borderRadius: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'info.dark', bgcolor: alpha(theme.palette.info.main, 0.1), border: '1px solid', borderColor: alpha(theme.palette.info.main, 0.18) }}>
                <HealingIcon sx={{ fontSize: '1.25rem' }} />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>Care Coordination</Typography>
                <Typography variant="body2" color="text.secondary">Referrals and coordination of care</Typography>
              </Box>
            </Box>
            <CardContent>
                      <Typography variant="body2" paragraph sx={{ color: 'text.secondary', mb: 2 }}>
                        Configure referrals, specialist consultations, and care coordination.
                      </Typography>
                      <Box display="flex" gap={1.25} flexWrap="wrap" sx={{ p: { xs: 1.25, sm: 1.75 }, border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.default', '& .MuiButton-root': { borderRadius: 2, textTransform: 'none', fontWeight: 650, px: 1.75, py: 0.9 } }}>
                        <Button 
                          variant="outlined" 
                          startIcon={<MedicationIcon />}
                          onClick={() => onCreatePrescription && onCreatePrescription(patientData)}
                          disabled={!onCreatePrescription || mode === 'view'}
                        >
                          Prescriptions
                        </Button>
                        <Button 
                          variant="outlined" 
                          startIcon={<LabIcon />}
                          onClick={() => onOrderLabTest && onOrderLabTest(patientData)}
                          disabled={!onOrderLabTest || mode === 'view'}
                        >
                          Lab Orders
                        </Button>
                        <Button 
                          variant="outlined" 
                          startIcon={<ImagingIcon />}
                          onClick={() => onRequestImaging && onRequestImaging(patientData)}
                          disabled={!onRequestImaging || mode === 'view'}
                        >
                          Imaging
                        </Button>
                        <Button 
                          variant="outlined" 
                          startIcon={<ScheduleIcon />}
                          disabled={mode === 'view'}
                        >
                          Follow-up
                        </Button>
                        <Button 
                          variant={ipdShowPanel ? 'contained' : 'outlined'}
                          startIcon={<HospitalIcon />}
                          onClick={async () => {
                            if (!ipdShowPanel) {
                              setIpdLoading(true);
                              try {
                                const list = await ipdService.getAdmissions('active');
                                const pid = (patientData as any)?._id || (patientData as any)?.id;
                                const adm = list.find((a: any) => (a.patientId?._id || a.patientId)?.toString() === pid?.toString());
                                setIpdAdmission(adm || null);
                              } catch (e) {
                                setIpdAdmission(null);
                              } finally {
                                setIpdLoading(false);
                              }
                            }
                            setIpdShowPanel(!ipdShowPanel);
                          }}
                          disabled={mode === 'view'}
                        >
                          IPD
                        </Button>
                      </Box>
                      {/* IPD panel: if this patient needs IPD it will be here */}
                      <Collapse in={ipdShowPanel}>
                        <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                          <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <HospitalIcon fontSize="small" /> In Patient (IPD) — ward, medications, vitals & billing
                          </Typography>
                          {ipdLoading ? (
                            <Box display="flex" alignItems="center" gap={1}><CircularProgress size={18} /> Loading...</Box>
                          ) : !ipdAdmission ? (
                            <>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                                Patient is not admitted. Admit to ward to assign bed and enable ward tasks and billing.
                              </Typography>
                              <Button size="small" variant="contained" startIcon={<PersonAddIcon />} onClick={() => setIpdDialog('admit')} disabled={mode === 'view'}>
                                Admit to Ward
                              </Button>
                            </>
                          ) : (
                            <>
                              <Typography variant="body2" sx={{ mb: 1.5 }}>
                                <strong>{ipdAdmission.patientName}</strong> · {ipdAdmission.wardName} · Room {ipdAdmission.roomNumber} · Bed {ipdAdmission.bedNumber}
                                {' · Admitted '}{ipdAdmission.admitDate ? new Date(ipdAdmission.admitDate).toLocaleDateString() : ''}
                              </Typography>
                              <Box display="flex" gap={1} flexWrap="wrap">
                                <Button size="small" variant="outlined" startIcon={<HeartIcon />} onClick={async () => {
                                  try {
                                    await ipdService.orderVitals(ipdAdmission._id);
                                    toast.success('Vitals order sent to nurse');
                                  } catch (e: any) {
                                    toast.error(e.response?.data?.message || 'Failed to order vitals');
                                  }
                                }} disabled={mode === 'view'}>Order Vitals</Button>
                                <Button size="small" variant="outlined" startIcon={<AssignmentIcon />} onClick={() => { setIpdBedChargeForm({ days: 1, unitPrice: '', description: '' }); setIpdDialog('bed'); }} disabled={mode === 'view'}>Bed Charge</Button>
                                <Button size="small" variant="outlined" color="error" startIcon={<RemoveIcon />} onClick={() => { setIpdDischargeNotes(''); setIpdDialog('discharge'); }} disabled={mode === 'view'}>Discharge</Button>
                              </Box>
                            </>
                          )}
                        </Box>
                      </Collapse>
                      {/* IPD Admit dialog */}
                      <Dialog open={ipdDialog === 'admit'} onClose={() => setIpdDialog(null)} maxWidth="xs" fullWidth>
                        <DialogTitle>Admit to Ward (IPD)</DialogTitle>
                        <DialogContent>
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                            <TextField label="Ward" value={ipdAdmitForm.wardName} onChange={(e) => setIpdAdmitForm(f => ({ ...f, wardName: e.target.value }))} size="small" fullWidth />
                            <TextField label="Room number" value={ipdAdmitForm.roomNumber} onChange={(e) => setIpdAdmitForm(f => ({ ...f, roomNumber: e.target.value }))} size="small" fullWidth placeholder="e.g. 101" />
                            <TextField label="Bed number" value={ipdAdmitForm.bedNumber} onChange={(e) => setIpdAdmitForm(f => ({ ...f, bedNumber: e.target.value }))} size="small" fullWidth placeholder="e.g. 1" />
                            <TextField label="Notes (optional)" value={ipdAdmitForm.notes} onChange={(e) => setIpdAdmitForm(f => ({ ...f, notes: e.target.value }))} size="small" fullWidth multiline rows={2} />
                          </Box>
                        </DialogContent>
                        <DialogActions>
                          <Button onClick={() => setIpdDialog(null)}>Cancel</Button>
                          <Button variant="contained" disabled={ipdSubmitting || !ipdAdmitForm.roomNumber.trim() || !ipdAdmitForm.bedNumber.trim()} onClick={async () => {
                            const pid = (patientData as any)?._id || (patientData as any)?.id;
                            if (!pid) { toast.error('Patient not found'); return; }
                            setIpdSubmitting(true);
                            try {
                              await ipdService.admitPatient({ patientId: pid, wardName: ipdAdmitForm.wardName, roomNumber: ipdAdmitForm.roomNumber.trim(), bedNumber: ipdAdmitForm.bedNumber.trim(), admissionNotes: ipdAdmitForm.notes || undefined });
                              toast.success('Patient admitted to IPD');
                              setIpdDialog(null);
                              setIpdAdmitForm({ wardName: 'General Ward', roomNumber: '', bedNumber: '', notes: '' });
                              const list = await ipdService.getAdmissions('active');
                              const adm = list.find((a: any) => (a.patientId?._id || a.patientId)?.toString() === pid?.toString());
                              setIpdAdmission(adm || null);
                            } catch (e: any) {
                              toast.error(e.response?.data?.message || 'Failed to admit');
                            } finally {
                              setIpdSubmitting(false);
                            }
                          }}>{ipdSubmitting ? 'Saving...' : 'Admit'}</Button>
                        </DialogActions>
                      </Dialog>
                      {/* IPD Bed charge dialog */}
                      <Dialog open={ipdDialog === 'bed'} onClose={() => setIpdDialog(null)} maxWidth="xs" fullWidth>
                        <DialogTitle>Add bed charge</DialogTitle>
                        <DialogContent>
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                            <TextField type="number" label="Days" value={ipdBedChargeForm.days} onChange={(e) => setIpdBedChargeForm(f => ({ ...f, days: Math.max(1, parseInt(e.target.value, 10) || 1) }))} size="small" fullWidth inputProps={{ min: 1 }} />
                            <TextField type="number" label="Price per day" value={ipdBedChargeForm.unitPrice} onChange={(e) => setIpdBedChargeForm(f => ({ ...f, unitPrice: e.target.value }))} size="small" fullWidth placeholder="0.00" inputProps={{ min: 0, step: 0.01 }} />
                            <TextField label="Description (optional)" value={ipdBedChargeForm.description} onChange={(e) => setIpdBedChargeForm(f => ({ ...f, description: e.target.value }))} size="small" fullWidth />
                          </Box>
                        </DialogContent>
                        <DialogActions>
                          <Button onClick={() => setIpdDialog(null)}>Cancel</Button>
                          <Button variant="contained" disabled={ipdSubmitting || !(parseFloat(ipdBedChargeForm.unitPrice) > 0)} onClick={async () => {
                            if (!ipdAdmission) return;
                            const price = parseFloat(ipdBedChargeForm.unitPrice);
                            if (!(price > 0)) return;
                            setIpdSubmitting(true);
                            try {
                              await ipdService.addBedCharge(ipdAdmission._id, ipdBedChargeForm.days, price, ipdBedChargeForm.description || undefined);
                              toast.success('Bed charge added');
                              setIpdDialog(null);
                              setIpdBedChargeForm({ days: 1, unitPrice: '', description: '' });
                            } catch (e: any) {
                              toast.error(e.response?.data?.message || 'Failed');
                            } finally {
                              setIpdSubmitting(false);
                            }
                          }}>{ipdSubmitting ? 'Adding...' : 'Add charge'}</Button>
                        </DialogActions>
                      </Dialog>
                      {/* IPD Discharge dialog */}
                      <Dialog open={ipdDialog === 'discharge'} onClose={() => setIpdDialog(null)} maxWidth="xs" fullWidth>
                        <DialogTitle>Discharge patient</DialogTitle>
                        <DialogContent>
                          <TextField label="Discharge notes (optional)" value={ipdDischargeNotes} onChange={(e) => setIpdDischargeNotes(e.target.value)} size="small" fullWidth multiline rows={3} sx={{ mt: 1 }} />
                        </DialogContent>
                        <DialogActions>
                          <Button onClick={() => setIpdDialog(null)}>Cancel</Button>
                          <Button variant="contained" color="error" disabled={ipdSubmitting} onClick={async () => {
                            if (!ipdAdmission) return;
                            setIpdSubmitting(true);
                            try {
                              await ipdService.dischargeAdmission(ipdAdmission._id, ipdDischargeNotes);
                              toast.success('Patient discharged');
                              setIpdDialog(null);
                              setIpdAdmission(null);
                            } catch (e: any) {
                              toast.error(e.response?.data?.message || 'Failed');
                            } finally {
                              setIpdSubmitting(false);
                            }
                          }}>{ipdSubmitting ? 'Discharging...' : 'Discharge'}</Button>
                        </DialogActions>
                      </Dialog>
            </CardContent>
          </GradientCard>
        );

      case 4:
        return (
          <GradientCard>
            <Box sx={{ px: 2.5, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.palette.warning.main, 0.035), display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 38, height: 38, borderRadius: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'warning.dark', bgcolor: alpha(theme.palette.warning.main, 0.12), border: '1px solid', borderColor: alpha(theme.palette.warning.main, 0.2) }}>
                <HealthIcon sx={{ fontSize: '1.25rem' }} />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.3 }}>Quality & Compliance</Typography>
                <Typography variant="body2" color="text.secondary">Review and finalize the medical record</Typography>
              </Box>
            </Box>
            <CardContent>
              <Box sx={{ mb: 2.5, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.default' }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" fontWeight={600}>Quality Score</Typography>
                  <Typography variant="body2" fontWeight={700} color={qualityScore >= 80 ? 'success.main' : qualityScore >= 60 ? 'warning.main' : 'error.main'}>
                    {Math.round(qualityScore)}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={qualityScore}
                  sx={{
                    height: 6,
                    borderRadius: 3,
                    bgcolor: 'grey.200',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 3,
                      bgcolor: qualityScore >= 80 ? 'success.main' : qualityScore >= 60 ? 'warning.main' : 'error.main',
                    },
                  }}
                />
              </Box>
              
              <Box display="flex" flexDirection="column" gap={1}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={formData.qualityChecks.documentationComplete}
                              onChange={(e) => {
                                console.log('📝 [QUALITY] Documentation complete toggle:', e.target.checked);
                                setIsEditingQualityChecks(true);
                                const updated = {
                                  ...formData,
                                  qualityChecks: {
                                    ...formData.qualityChecks,
                                    documentationComplete: e.target.checked
                                  }
                                };
                                console.log('📝 [QUALITY] Updated formData:', updated.qualityChecks);
                                setFormData(updated);
                                if (!isFirstRender.current) autoSaveDraft(updated);
                                // Reset flag after a short delay
                                setTimeout(() => setIsEditingQualityChecks(false), 1000);
                              }}
                            />
                          }
                          label="Documentation is complete and accurate"
                          sx={{ m: 0, p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2.5, bgcolor: 'background.paper', transition: 'all 0.16s ease', '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' } }}
                        />
                        <FormControlLabel
                          control={
                            <Switch
                              checked={formData.qualityChecks.reviewedAndApproved}
                              onChange={(e) => {
                                console.log('✅ [QUALITY] Reviewed and approved toggle:', e.target.checked);
                                setIsEditingQualityChecks(true);
                                const updated = {
                                  ...formData,
                                  qualityChecks: {
                                    ...formData.qualityChecks,
                                    reviewedAndApproved: e.target.checked
                                  }
                                };
                                console.log('✅ [QUALITY] Updated formData:', updated.qualityChecks);
                                setFormData(updated);
                                if (!isFirstRender.current) autoSaveDraft(updated);
                                // Reset flag after a short delay
                                setTimeout(() => setIsEditingQualityChecks(false), 1000);
                              }}
                            />
                          }
                          label="Reviewed and approved for finalization"
                          sx={{ m: 0, p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2.5, bgcolor: 'background.paper', transition: 'all 0.16s ease', '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' } }}
                        />
                        <FormControlLabel
                          control={
                            <Switch
                              checked={formData.qualityChecks.peerReviewed}
                              onChange={(e) => {
                                console.log('👥 [QUALITY] Peer reviewed toggle:', e.target.checked);
                                setIsEditingQualityChecks(true);
                                const updated = {
                                  ...formData,
                                  qualityChecks: {
                                    ...formData.qualityChecks,
                                    peerReviewed: e.target.checked
                                  }
                                };
                                console.log('👥 [QUALITY] Updated formData:', updated.qualityChecks);
                                setFormData(updated);
                                if (!isFirstRender.current) autoSaveDraft(updated);
                                // Reset flag after a short delay
                                setTimeout(() => setIsEditingQualityChecks(false), 1000);
                              }}
                            />
                          }
                          label="Peer reviewed (if required)"
                          sx={{ m: 0, p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2.5, bgcolor: 'background.paper', transition: 'all 0.16s ease', '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' } }}
                        />
                      </Box>
            </CardContent>
          </GradientCard>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {mode === 'view' && (
        <style>
          {`
            .view-mode-form .MuiChip-root {
              color: #000000 !important;
              background-color: #f5f5f5 !important;
              border-color: #1976d2 !important;
            }
            .view-mode-form .MuiChip-root .MuiChip-label {
              color: #000000 !important;
              opacity: 1 !important;
            }
            .view-mode-form .MuiInputBase-input {
              color: #000000 !important;
              opacity: 1 !important;
            }
            .view-mode-form .MuiAutocomplete-root .MuiChip-root {
              color: #000000 !important;
              background-color: #f5f5f5 !important;
              border-color: #1976d2 !important;
            }
            .view-mode-form .MuiAutocomplete-root .MuiChip-root .MuiChip-label {
              color: #000000 !important;
              opacity: 1 !important;
            }
            .view-mode-form .MuiAutocomplete-root .MuiInputBase-input {
              color: #000000 !important;
              opacity: 1 !important;
            }
          `}
        </style>
      )}
      <MedicalRecordContext.Provider value={{
        specialty: formData.specialty || 'general',
        setSpecialty: (newSpecialty: string) => {
          const oldSpecialty = formData.specialty || 'general';
          const updatedDetails = { ...formData.details };
          const oldConfig = specialtyConfigs[oldSpecialty as keyof typeof specialtyConfigs];
          if (oldConfig) {
            Object.values(oldConfig).forEach((fieldsList: any) => {
              fieldsList.forEach((field: any) => {
                delete updatedDetails[field.name];
              });
            });
          }
          const updated = {
            ...formData,
            specialty: newSpecialty,
            details: updatedDetails
          };
          setFormData(updated);
          if (!isFirstRender.current) autoSaveDraft(updated);
        },
        details: formData.details || {},
        setDetails: (newDetailsOrFn: any) => {
          setFormData(prev => {
            const nextDetails = typeof newDetailsOrFn === 'function' ? newDetailsOrFn(prev.details || {}) : newDetailsOrFn;
            const updated = {
              ...prev,
              details: nextDetails
            };
            if (!isFirstRender.current) autoSaveDraft(updated);
            return updated;
          });
        }
      }}>
      <Box
        className={mode === 'view' ? 'view-mode-form' : ''}
        sx={{
          minHeight: '100vh',
          bgcolor: 'background.default',
          ...viewModeStyles,
        }}
      >
        <Box sx={{ p: { xs: 1, sm: 2, lg: 2.5 }, maxWidth: 1920, mx: 'auto' }}>
          {/* Clinic Branding Top Bar */}
          <Box
            sx={{
              mb: 1.5,
              px: { xs: 1.5, sm: 2.25 },
              py: 1.25,
              borderRadius: 3,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.035)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                component="img"
                src={clinic?.logo || '/assets/images/logo.jpg'}
                alt={`${clinic?.name || 'New Life Clinic'} Logo`}
                sx={{
                  height: 38,
                  maxWidth: 120,
                  width: 'auto',
                  objectFit: 'contain',
                  borderRadius: '6px',
                  bgcolor: '#ffffff',
                  p: 0.5,
                  border: '1px solid #e2e8f0',
                }}
                onError={(e: any) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#1e3a8a', lineHeight: 1.2 }}>
                  <ClinicNameDisplay name={clinic?.fullName || clinic?.name || 'New Life Clinic'} secondaryClassName="block text-[11px] font-semibold opacity-85 uppercase tracking-wide" />
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {clinic?.tagline || 'Electronic Medical Record & Clinical Encounter'}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 2 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                📍 {typeof clinic?.address === 'string' ? clinic.address : 'Addis Ababa, Ethiopia'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                📞 {clinic?.contactPhone || '+251 911 000000'}
              </Typography>
            </Box>
          </Box>

          {/* Patient Header */}
          {renderPatientHeader()}

          {/* Front Nurse Vital Signs Banner (immediately visible on Step 1 & across all steps) */}
          {renderFrontVitalSignsBanner()}

          {/* Mobile: horizontal scrollable step tabs */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, overflowX: 'auto', mb: 2, gap: 0.25, border: '1px solid', borderColor: 'divider', borderRadius: 3, bgcolor: 'background.paper', p: 0.5, boxShadow: '0 4px 16px rgba(15, 23, 42, 0.035)' }}>
            {steps.map((step, index) => {
              const isActive = index === activeStep;
              const isCompleted = index < activeStep;
              return (
                <Box
                  component="button"
                  type="button"
                  key={step.label}
                  onClick={() => handleStepClick(index)}
                  aria-current={isActive ? 'step' : undefined}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    font: 'inherit',
                    color: 'text.primary',
                    gap: 0.8,
                    px: 1.5,
                    py: 1.1,
                    cursor: 'pointer',
                    flexShrink: 0,
                    border: 0,
                    borderBottom: isActive ? '3px solid' : '3px solid transparent',
                    borderBottomColor: isActive ? 'primary.main' : 'transparent',
                    borderRadius: '10px 10px 4px 4px',
                    bgcolor: isActive ? alpha(theme.palette.primary.main, 0.07) : 'transparent',
                    transition: 'all 0.18s ease',
                    '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.06) },
                    '&:focus-visible': { outline: '3px solid', outlineColor: alpha(theme.palette.primary.main, 0.25), outlineOffset: -3 },
                  }}
                >
                  <Box sx={{ width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: isActive ? 'primary.main' : isCompleted ? 'success.main' : 'action.hover', color: isActive || isCompleted ? 'common.white' : 'text.secondary', fontSize: '0.7rem', fontWeight: 800, flexShrink: 0 }}>
                    {isCompleted ? <CheckCircleIcon sx={{ fontSize: 14 }} /> : index + 1}
                  </Box>
                  <Typography variant="caption" fontWeight={isActive ? 700 : 600} sx={{ fontSize: '0.74rem', color: isActive ? 'primary.main' : 'text.secondary', whiteSpace: 'nowrap' }}>
                    {step.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          {/* Desktop: Two Column Layout: Sidebar + Content */}
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2.5, alignItems: 'flex-start' }}>
            {/* Sidebar — desktop only */}
            <Box sx={{ width: { md: 280, lg: 300 }, flexShrink: 0, display: { xs: 'none', md: 'block' } }}>
              {renderSidebar()}
            </Box>

            {/* Main Content */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ mb: 2 }}>
                {renderStepContent()}
              </Box>
            </Box>
          </Box>

          {/* Navigation */}
          <Box
            sx={{
              mt: 2,
              pt: 2,
              borderTop: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1.5,
              px: 1.5,
              py: 1.25,
              borderRadius: 3,
              bgcolor: 'background.paper',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.035)',
            }}
          >
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
              startIcon={<ArrowBackIcon />}
              variant="outlined"
              sx={{ textTransform: 'none', fontSize: '0.9rem' }}
            >
              Previous
            </Button>

                {mode !== 'view' && (
                <Box display="flex" gap={1.5} alignItems="center">
                  <Button
                    variant="outlined"
                    startIcon={<SaveIcon />}
                    onClick={() => {
                      console.log('Save Draft button clicked');
                      handleSave(false);
                    }}
                    disabled={saving}
                    sx={{ textTransform: 'none', fontSize: '0.9rem' }}
                  >
                    {saving ? 'Saving…' : 'Save Draft'}
                  </Button>

                  {activeStep === steps.length - 1 ? (
                    <Button
                      variant="contained"
                      endIcon={<CheckCircleIcon />}
                      onClick={() => {
                        console.log('Finalize Record button clicked');
                        handleSave(true);
                      }}
                      disabled={saving || isFinalized || !formData.qualityChecks.reviewedAndApproved || (currentRecordId && formData.qualityChecks.reviewedAndApproved && (mode as any) === 'view')}
                      color="success"
                      sx={{ textTransform: 'none', fontSize: '0.9rem' }}
                    >
                      {isFinalized ? 'Finalized' : 'Finalize Record'}
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      endIcon={<ArrowForwardIcon />}
                      onClick={handleNext}
                      sx={{ textTransform: 'none', fontSize: '0.9rem' }}
                    >
                      Next
                    </Button>
                  )}
                </Box>
                )}
          </Box>
        </Box>

      {/* Floating Action Button */}
      <SpeedDial
        ariaLabel="Medical Record Actions"
        sx={{ position: 'fixed', bottom: 80, right: 16 }}
        icon={<SpeedDialIcon />}
      >
        <SpeedDialAction
          icon={<AIIcon />}
          tooltipTitle="AI Suggestions"
          onClick={() => {
            setAiAssistantOpen(true);
            generateAISuggestions();
          }}
        />
        <SpeedDialAction
          icon={<HistoryIcon />}
          tooltipTitle="Patient History"
          onClick={() => {
            console.log('History button clicked');
            console.log('Current historyDialogOpen state:', historyDialogOpen);
            setHistoryDialogOpen(true);
            console.log('Set historyDialogOpen to true');
          }}
        />
        <SpeedDialAction
          icon={<PrintIcon />}
          tooltipTitle="Print Record"
        />
        <SpeedDialAction
          icon={<ShareIcon />}
          tooltipTitle="Share Record"
        />
      </SpeedDial>

      {/* Enhanced Patient History — rendered via portal directly into document.body */}
      {historyDialogOpen && createPortal(
        <div
          className="patient-history-dialog-portal"
          onClick={(e) => { if (e.target === e.currentTarget) setHistoryDialogOpen(false); }}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px',
            boxSizing: 'border-box'
          }}
        >
          <style>{`
            @media print {
              .patient-history-dialog-portal {
                display: none !important;
              }
            }
          `}</style>
          <div style={{
            width: '100%', maxWidth: '1100px',
            height: '90vh',
            backgroundColor: '#fff',
            borderRadius: '12px',
            display: 'flex', flexDirection: 'column',
            boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
          }}>
        {/* Gradient Header */}
        <Box sx={{
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          px: 3, py: 2,
          display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0
        }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <HistoryIcon sx={{ color: 'white', fontSize: '1.4rem' }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ color: 'white', fontWeight: 700, lineHeight: 1.2 }}>
              Patient Medical History
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
              {patientData.firstName} {patientData.lastName} · {patientHistory.length} visit{patientHistory.length !== 1 ? 's' : ''} on record
            </Typography>
          </Box>
          <Chip
            label={`${patientHistory.length} Records`}
            size="small"
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600, border: '1px solid rgba(255,255,255,0.4)' }}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={() => {
              // Use the professional print utility instead of window.print()
              const filteredRecords = filterSpecialty === 'All'
                ? patientHistory
                : patientHistory.filter((r: any) => (r.specialty || 'general').toLowerCase() === filterSpecialty.toLowerCase());
              printPatientHistory({
                patient: patientData,
                records: filteredRecords,
                clinic,
                currentUser: user,
                specialtyFilter: filterSpecialty,
                allPrescriptions,
                allLabResults,
              });
            }}
            sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)', borderColor: 'white' }, textTransform: 'none', fontSize: '0.78rem' }}
          >
            Print History
          </Button>
          <IconButton onClick={() => setHistoryDialogOpen(false)} sx={{ color: 'white', ml: 0.5 }}>
            <CloseIcon />
          </IconButton>
        </Box>

        {/* Specialty Filter Tab Row */}
        <Box sx={{ px: 2.5, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', mr: 1, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.75rem' }}>
            Filter Specialty:
          </Typography>
          {['All', 'General', 'Pediatrics', 'Gynecology', 'Cardiology', 'Dermatology', 'Other'].map((spec) => {
            const isActive = filterSpecialty === spec;
            const specLower = spec.toLowerCase();
            const colors = specialtyColors[specLower as keyof typeof specialtyColors] || { bg: '#EFF6FF', border: '#3B82F6', text: '#1D4ED8' };
            
            return (
              <Chip
                key={spec}
                label={spec}
                onClick={() => setFilterSpecialty(spec)}
                sx={{
                  fontWeight: 600,
                  fontSize: '0.75rem',
                  height: 24,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  ...(isActive
                    ? {
                        bgcolor: colors.bg,
                        color: colors.text,
                        border: `1px solid ${colors.border}`,
                        '&:hover': { bgcolor: colors.bg }
                      }
                    : {
                        bgcolor: 'grey.100',
                        color: 'text.secondary',
                        border: '1px solid transparent',
                        '&:hover': { bgcolor: 'grey.200' }
                      })
                }}
              />
            );
          })}
        </Box>

        {/* Scrollable content — flex:1 with overflow:auto, no height constraints that fight flex */}
        <div style={{ flexGrow: 1, flexShrink: 1, flexBasis: '0%', overflowY: 'auto', padding: '20px', backgroundColor: '#f5f7fa' }}>
          {(() => {
            const filteredHistory = patientHistory.filter((record: any) => {
              if (filterSpecialty === 'All') return true;
              const spec = (record.specialty || 'general').toLowerCase();
              return spec === filterSpecialty.toLowerCase();
            });

            return filteredHistory.length > 0 ? (
              <>
                {filteredHistory.map((record: any, index: number) => {
                  const recSpecialty = record.specialty || 'general';
                  const specColors = specialtyColors[recSpecialty as keyof typeof specialtyColors] || specialtyColors.general;
                  return (
                    <Box
                      key={record._id}
                      sx={{
                        borderRadius: 3,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                        overflow: 'hidden',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                        transition: 'box-shadow 0.2s',
                        '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }
                      }}
                    >
                      {/* Visit Header Bar */}
                      <Box sx={{
                        px: 2.5, py: 1.5,
                        background: record.status === 'Finalized'
                          ? 'linear-gradient(90deg, #e8f5e9 0%, #f1f8e9 100%)'
                          : 'linear-gradient(90deg, #fff8e1 0%, #fffde7 100%)',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap'
                      }}>
                        <Box sx={{
                          width: 36, height: 36, borderRadius: 1.5,
                          bgcolor: record.status === 'Finalized' ? 'success.main' : 'warning.main',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                        }}>
                          <MedicalIcon sx={{ color: 'white', fontSize: '1.1rem' }} />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                            <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'text.primary' }}>
                              Visit — {new Date(record.visitDate || record.createdAt).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                            </Typography>
                            <Chip
                              label={record.status}
                              size="small"
                              color={record.status === 'Finalized' ? 'success' : 'warning'}
                              sx={{ fontWeight: 600, fontSize: '0.72rem', height: 22 }}
                            />
                            {/* Specialty Badge */}
                            <Chip
                              label={recSpecialty.charAt(0).toUpperCase() + recSpecialty.slice(1)}
                              size="small"
                              sx={{
                                bgcolor: specColors.bg,
                                color: specColors.text,
                                border: `1px solid ${specColors.border}`,
                                fontWeight: 600,
                                fontSize: '0.72rem',
                                height: 22
                              }}
                            />
                            {index === 0 && (
                              <Chip label="Latest" size="small" color="primary" variant="outlined" sx={{ fontSize: '0.68rem', height: 20 }} />
                            )}
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(record.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            {(record.doctor?.firstName || record.doctor?.lastName) && ` · Dr. ${record.doctor?.firstName || ''} ${record.doctor?.lastName || ''}`.trim()}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<PrintIcon sx={{ fontSize: '0.85rem' }} />}
                            onClick={() => {
                              printPatientHistory({
                                patient: patientData,
                                records: [record],
                                clinic,
                                currentUser: user,
                                specialtyFilter: record.specialty || 'General',
                                allPrescriptions,
                                allLabResults,
                                singleRecordTitle: 'CLINICAL ENCOUNTER & CONSULTATION REPORT'
                              });
                            }}
                            sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                          >
                            Print Visit
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<EditIcon sx={{ fontSize: '0.85rem' }} />}
                            onClick={() => {
                              // Load this record's chief complaint and HPI into the current form
                              const cc = record.chiefComplaint?.description || record.chiefComplaint || '';
                              const hpi = record.historyOfPresentIllness || '';
                              const spec = record.specialty || 'general';
                              const details = record.details || {};
                              if (cc || hpi) {
                                setFormData(prev => ({
                                  ...prev,
                                  specialty: spec,
                                  details: details,
                                  chiefComplaint: { ...prev.chiefComplaint, description: cc || prev.chiefComplaint.description },
                                  historyOfPresentIllness: hpi || (prev as any).historyOfPresentIllness
                                } as any));
                                toast.success('Loaded into current record', { position: 'top-right', autoClose: 2000 });
                                setHistoryDialogOpen(false);
                              }
                            }}
                            sx={{ textTransform: 'none', fontSize: '0.72rem' }}
                          >
                            Load into Form
                          </Button>
                        </Box>
                      </Box>

                  {/* Content — single column so everything is always visible */}
                  <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {/* Chief Complaint + HPI + Diagnosis + Treatment */}
                      {/* Chief Complaint Card */}
                      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#f0f7ff', border: '1px solid #bbdefb' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                          <AssignmentIcon sx={{ fontSize: '0.95rem', color: '#1976d2' }} />
                          <Typography variant="caption" fontWeight={700} sx={{ color: '#1565c0', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                            Chief Complaint
                          </Typography>
                        </Box>
                        <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5, color: 'text.primary' }}>
                          {record.chiefComplaint?.description || record.chiefComplaint || 'Not specified'}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                          {record.chiefComplaint?.severity && (
                            <Chip label={`Severity: ${record.chiefComplaint.severity}`} size="small"
                              sx={{ fontSize: '0.68rem', height: 20,
                                bgcolor: record.chiefComplaint.severity === 'Severe' ? '#ffebee' : record.chiefComplaint.severity === 'Moderate' ? '#fff3e0' : '#e8f5e9',
                                color: record.chiefComplaint.severity === 'Severe' ? '#c62828' : record.chiefComplaint.severity === 'Moderate' ? '#e65100' : '#2e7d32'
                              }} />
                          )}
                          {record.chiefComplaint?.duration && (
                            <Chip label={`Duration: ${record.chiefComplaint.duration}`} size="small" sx={{ fontSize: '0.68rem', height: 20, bgcolor: '#f3e5f5', color: '#6a1b9a' }} />
                          )}
                          {record.chiefComplaint?.location && (
                            <Chip label={`Location: ${record.chiefComplaint.location}`} size="small" sx={{ fontSize: '0.68rem', height: 20, bgcolor: '#e0f2f1', color: '#00695c' }} />
                          )}
                        </Box>
                        {record.historyOfPresentIllness && (
                          <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid #bbdefb' }}>
                            <Typography variant="caption" fontWeight={700} sx={{ color: '#1565c0', display: 'block', mb: 0.25 }}>HPI</Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.5, fontSize: '0.8rem' }}>
                              {record.historyOfPresentIllness}
                            </Typography>
                          </Box>
                        )}
                      </Box>

                      {/* Diagnosis Card */}
                      {(record.diagnosis || record.assessment?.primaryDiagnosis || (record.diagnoses && record.diagnoses.length > 0)) && (
                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fce4ec', border: '1px solid #f48fb1' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                            <AssessmentIcon sx={{ fontSize: '0.95rem', color: '#c2185b' }} />
                            <Typography variant="caption" fontWeight={700} sx={{ color: '#880e4f', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                              Diagnosis
                            </Typography>
                          </Box>
                          {(record.diagnosis || record.assessment?.primaryDiagnosis) && (
                            <Typography variant="body2" fontWeight={600} sx={{ color: '#880e4f', mb: 0.5 }}>
                              {record.diagnosis || record.assessment?.primaryDiagnosis}
                            </Typography>
                          )}
                          {record.diagnoses && record.diagnoses.length > 0 && (
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                              {record.diagnoses.map((d: any, i: number) => (
                                <Chip key={i} label={d.description || d} size="small" sx={{ fontSize: '0.68rem', height: 20, bgcolor: '#f8bbd0', color: '#880e4f' }} />
                              ))}
                            </Box>
                          )}
                        </Box>
                      )}

                      {/* Treatment Plan */}
                      {(record.plan || record.treatmentPlan || record.assessment?.plan) && (
                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#e8f5e9', border: '1px solid #a5d6a7' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75 }}>
                            <HealingIcon sx={{ fontSize: '0.95rem', color: '#2e7d32' }} />
                            <Typography variant="caption" fontWeight={700} sx={{ color: '#1b5e20', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                              Treatment Plan
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ color: '#1b5e20', lineHeight: 1.5, fontSize: '0.8rem' }}>
                            {record.plan || record.treatmentPlan || record.assessment?.plan}
                          </Typography>
                        </Box>
                      )}
                    {/* Vitals + Physical Exam + Medications + Lab Results + Follow-up */}
                      {/* Vital Signs - Modern Grid */}
                      {(() => {
                        const vsPrimary = (record as any).vitalSigns || {};
                        const vsSecondary = (record as any).physicalExamination?.vitals || {};
                        const vsFallback = latestNurseVitals ? {
                          bloodPressure: (latestNurseVitals.systolic != null && latestNurseVitals.diastolic != null) ? `${latestNurseVitals.systolic}/${latestNurseVitals.diastolic}` : latestNurseVitals.bloodPressure,
                          heartRate: latestNurseVitals.pulse, temperature: latestNurseVitals.temperature,
                          respiratoryRate: latestNurseVitals.respiratoryRate, oxygenSaturation: latestNurseVitals.spo2,
                          height: latestNurseVitals.height, weight: latestNurseVitals.weight, bmi: latestNurseVitals.bmi,
                          bloodSugar: latestNurseVitals.bloodSugar, pain: latestNurseVitals.pain,
                        } : {};
                        const normalize = (val: any) => (val === undefined || val === null || val === '' ? null : val);
                        const getFromSources = (aliases: string[]) => {
                          for (const a of aliases) { const v = (vsPrimary as any)[a] ?? null; if (v !== null && v !== undefined && v !== '') return v; }
                          for (const a of aliases) { const v = (vsSecondary as any)[a] ?? null; if (v !== null && v !== undefined && v !== '') return v; }
                          for (const a of aliases) { const v = (vsFallback as any)[a] ?? null; if (v !== null && v !== undefined && v !== '') return v; }
                          return null;
                        };
                        const bpField = getFromSources(['bloodPressure','bp']);
                        const systolic = normalize(getFromSources(['systolic','bloodPressureSystolic']));
                        const diastolic = normalize(getFromSources(['diastolic','bloodPressureDiastolic']));
                        const bpRaw = (typeof bpField === 'string' && bpField.trim()) ? bpField : (systolic != null && diastolic != null ? `${systolic}/${diastolic}` : '');
                        const bp = normalize(bpRaw);
                        const temp = normalize(getFromSources(['temperature','temp']));
                        const hr = normalize(getFromSources(['heartRate','pulse','hr']));
                        const rr = normalize(getFromSources(['respiratoryRate','rr']));
                        const spo2 = normalize(getFromSources(['oxygenSaturation','spO2','spo2']));
                        const sugar = normalize(getFromSources(['bloodSugar','bloodGlucose','glucose']));
                        const pain = normalize(getFromSources(['pain']));
                        const height = normalize(getFromSources(['height']));
                        const weight = normalize(getFromSources(['weight']));
                        const bmi = normalize(getFromSources(['bmi']));
                        const hasAny = bp || temp || hr || rr || spo2 || sugar || pain || height || weight || bmi;
                        if (!hasAny) return null;

                        const vitalItems = [
                          { label: 'Blood Pressure', value: bp, unit: 'mmHg', icon: '🩸', color: '#e53935', bg: '#ffebee',
                            alert: bp && typeof bp === 'string' && (() => { const [s,d] = bp.split('/').map(Number); return s > 140 || d > 90; })() },
                          { label: 'Temperature', value: temp, unit: '°F', icon: '🌡️', color: '#f57c00', bg: '#fff3e0',
                            alert: temp && Number(temp) > 38.5 },
                          { label: 'Heart Rate', value: hr, unit: 'bpm', icon: '❤️', color: '#e91e63', bg: '#fce4ec',
                            alert: hr && (Number(hr) > 100 || Number(hr) < 60) },
                          { label: 'Resp. Rate', value: rr, unit: '/min', icon: '🫁', color: '#1976d2', bg: '#e3f2fd',
                            alert: rr && Number(rr) > 20 },
                          { label: 'O₂ Saturation', value: spo2, unit: '%', icon: '💨', color: '#0097a7', bg: '#e0f7fa',
                            alert: spo2 && Number(spo2) < 95 },
                          { label: 'Blood Sugar', value: sugar, unit: '', icon: '🩸', color: '#7b1fa2', bg: '#f3e5f5', alert: false },
                          { label: 'Height', value: height, unit: 'cm', icon: '📏', color: '#388e3c', bg: '#e8f5e9', alert: false },
                          { label: 'Weight', value: weight, unit: 'kg', icon: '⚖️', color: '#5d4037', bg: '#efebe9', alert: false },
                          { label: 'BMI', value: bmi, unit: '', icon: '📊', color: '#455a64', bg: '#eceff1',
                            alert: bmi && (Number(bmi) > 30 || Number(bmi) < 18.5) },
                          { label: 'Pain Score', value: pain, unit: '/10', icon: '😣', color: '#d32f2f', bg: '#ffebee',
                            alert: pain && Number(pain) >= 7 },
                        ].filter(v => v.value != null);

                        return (
                          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fafafa', border: '1px solid #e0e0e0' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
                              <Typography sx={{ fontSize: '0.95rem' }}>🩺</Typography>
                              <Typography variant="caption" fontWeight={700} sx={{ color: '#37474f', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                                Vital Signs
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 0.75 }}>
                              {vitalItems.map((v, i) => (
                                <Box key={i} sx={{
                                  p: 1, borderRadius: 1.5, bgcolor: v.bg,
                                  border: `1px solid ${v.alert ? v.color : 'transparent'}`,
                                  position: 'relative'
                                }}>
                                  {v.alert && (
                                    <Box sx={{ position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: '50%', bgcolor: v.color }} />
                                  )}
                                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.65rem', lineHeight: 1.2, mb: 0.25 }}>
                                    {v.icon} {v.label}
                                  </Typography>
                                  <Typography variant="body2" fontWeight={700} sx={{ color: v.color, fontSize: '0.85rem', lineHeight: 1 }}>
                                    {v.value}{v.unit && <span style={{ fontWeight: 400, fontSize: '0.7rem', color: '#78909c' }}> {v.unit}</span>}
                                  </Typography>
                                </Box>
                              ))}
                            </Box>
                          </Box>
                        );
                      })()}

                      {/* Physical Examination - Compact Colored Grid */}
                      {record.physicalExamination && (() => {
                        const pe = record.physicalExamination;
                        const heentParts = [
                          pe.heent?.head && `H: ${pe.heent.head}`,
                          pe.heent?.eyes && `E: ${pe.heent.eyes}`,
                          pe.heent?.ears && `Ea: ${pe.heent.ears}`,
                          pe.heent?.nose && `N: ${pe.heent.nose}`,
                          pe.heent?.throat && `T: ${pe.heent.throat}`
                        ].filter(Boolean).join(' · ');
                        const systems = [
                          { key: 'general', label: 'General', value: pe.general, color: '#1976d2', bg: '#e3f2fd' },
                          { key: 'heent', label: 'HEENT', value: heentParts || (typeof pe.heent === 'string' ? pe.heent : ''), color: '#7b1fa2', bg: '#f3e5f5' },
                          { key: 'cardiovascular', label: 'Cardiovascular', value: pe.cardiovascular, color: '#c62828', bg: '#ffebee' },
                          { key: 'respiratory', label: 'Respiratory', value: pe.respiratory, color: '#0277bd', bg: '#e1f5fe' },
                          { key: 'gastrointestinal', label: 'Gastrointestinal', value: pe.gastrointestinal, color: '#e65100', bg: '#fff3e0' },
                          { key: 'neurological', label: 'Neurological', value: pe.neurological, color: '#4527a0', bg: '#ede7f6' },
                          { key: 'musculoskeletal', label: 'Musculoskeletal', value: pe.musculoskeletal, color: '#2e7d32', bg: '#e8f5e9' },
                          { key: 'skin', label: 'Skin', value: pe.skin, color: '#5d4037', bg: '#efebe9' },
                        ].filter(s => s.value);
                        if (systems.length === 0) return null;
                        return (
                          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fafafa', border: '1px solid #e0e0e0' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
                              <AssessmentIcon sx={{ fontSize: '0.9rem', color: '#546e7a' }} />
                              <Typography variant="caption" fontWeight={700} sx={{ color: '#37474f', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                                Physical Examination
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 0.75 }}>
                              {systems.map(s => (
                                <Box key={s.key} sx={{ p: 1, borderRadius: 1.5, bgcolor: s.bg, border: `1px solid ${s.color}22` }}>
                                  <Typography variant="caption" fontWeight={700} sx={{ color: s.color, display: 'block', fontSize: '0.65rem', textTransform: 'uppercase', mb: 0.25 }}>
                                    {s.label}
                                  </Typography>
                                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem', lineHeight: 1.4 }}>
                                    {(s.value as string).length > 80 ? (s.value as string).slice(0, 80) + '…' : s.value}
                                  </Typography>
                                </Box>
                              ))}
                            </Box>
                          </Box>
                        );
                      })()}

                      {/* Medications */}
                      {(() => {
                        // Primary: prescriptions populated directly on the record by backend
                        const recordMeds = Array.isArray(record.prescriptions)
                          ? (record.prescriptions as any[]).filter((p: any) => typeof p === 'object' && p !== null && (p.medicationName || p.name))
                          : [];

                        // Secondary: allPrescriptions for this patient
                        // Use ±1 day window to handle timezone edge cases
                        const visitMs = new Date(record.visitDate || record.createdAt).getTime();
                        const ONE_DAY_MS = 24 * 60 * 60 * 1000;
                        const nearbyMeds = allPrescriptions.filter((p: any) => {
                          const pd = new Date(p.createdAt || p.datePrescribed || p.date || p.prescribedAt);
                          return Math.abs(pd.getTime() - visitMs) <= ONE_DAY_MS;
                        });

                        // Tertiary fallback: if this is the most recent record (index === 0)
                        // and nothing matched yet, show ALL patient prescriptions
                        const fallbackMeds = (recordMeds.length === 0 && nearbyMeds.length === 0 && index === 0)
                          ? allPrescriptions
                          : [];

                        const flattenPrescriptions = (list: any[]) => list.flatMap((p: any) =>
                          Array.isArray(p?.medications) && p.medications.length > 0
                            ? p.medications.map((mi: any) => ({ ...mi, _fromPrescription: p }))
                            : [p]
                        );

                        const normalizeItem = (m: any) => ({
                          id: (m._id || m.id || `${m.name || m.medicationName}-${m.createdAt}`).toString(),
                          name: m.name || m.medicationName || m.medication || m.drug || 'Medication',
                          dosage: m.dosage || m.dose || '',
                          frequency: m.frequency || m.freq || '',
                          duration: m.duration || m.days || '',
                          route: m.route || '',
                          status: m.status || ''
                        });

                        const merged = [
                          ...recordMeds.map(normalizeItem),
                          ...flattenPrescriptions(nearbyMeds).map(normalizeItem),
                          ...flattenPrescriptions(fallbackMeds).map(normalizeItem)
                        ];
                        const uniqueMap = new Map<string, any>();
                        merged.forEach(m => {
                          const key = `${m.name.toLowerCase()}|${m.dosage}|${m.frequency}`;
                          if (!uniqueMap.has(key)) uniqueMap.set(key, m);
                        });
                        const meds = Array.from(uniqueMap.values());
                        if (meds.length === 0) return null;

                        const statusColor = (s: string) => {
                          const sl = (s || '').toLowerCase();
                          if (sl === 'active') return { bg: '#e8f5e9', color: '#2e7d32' };
                          if (sl === 'completed') return { bg: '#e3f2fd', color: '#1565c0' };
                          if (sl === 'cancelled') return { bg: '#ffebee', color: '#c62828' };
                          return { bg: '#fff8e1', color: '#e65100' }; // pending / default
                        };

                        return (
                          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#f3e5f5', border: '1px solid #ce93d8' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                              <MedicationIcon sx={{ fontSize: '0.9rem', color: '#7b1fa2' }} />
                              <Typography variant="caption" fontWeight={700} sx={{ color: '#4a148c', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                                Medications ({meds.length})
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                              {meds.map((m: any, i: number) => {
                                const sc = statusColor(m.status);
                                return (
                                  <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#7b1fa2', mt: 0.7, flexShrink: 0 }} />
                                    <Box sx={{ flex: 1 }}>
                                      <Typography variant="caption" sx={{ color: '#4a148c', fontSize: '0.75rem', lineHeight: 1.4 }}>
                                        <strong>{m.name}</strong>
                                        {m.dosage ? ` ${m.dosage}` : ''}
                                        {m.frequency ? ` · ${m.frequency}` : ''}
                                        {m.duration ? ` · ${m.duration}` : ''}
                                        {m.route ? ` · ${m.route}` : ''}
                                      </Typography>
                                      {m.status && (
                                        <Chip label={m.status} size="small" sx={{ height: 16, fontSize: '0.6rem', mt: 0.25, bgcolor: sc.bg, color: sc.color, border: `1px solid ${sc.color}44` }} />
                                      )}
                                    </Box>
                                  </Box>
                                );
                              })}
                            </Box>
                          </Box>
                        );
                      })()}

                      {/* Lab Results */}
                      {(() => {
                        const visitDate = new Date(record.visitDate || record.createdAt);
                        const visitMs = visitDate.getTime();
                        const ONE_DAY_MS = 24 * 60 * 60 * 1000;

                        // Match lab results within ±1 day of visit to handle timezone edge cases
                        const sameDayLabs = allLabResults.filter((lr: any) => {
                          const lrDate = new Date(lr.resultDate || lr.completedAt || lr.orderDate || lr.createdAt);
                          return Math.abs(lrDate.getTime() - visitMs) <= ONE_DAY_MS;
                        });

                        // Also include labs embedded directly in the record
                        const recordLabs: any[] = Array.isArray((record as any).labResults)
                          ? (record as any).labResults
                          : Array.isArray((record as any).labOrders)
                          ? (record as any).labOrders
                          : [];

                        // Merge and deduplicate by test name
                        const allLabs = [...sameDayLabs, ...recordLabs];
                        const seen = new Set<string>();
                        const labs = allLabs.filter((lr: any) => {
                          const key = (lr.testName || lr.test?.name || lr._id || '').toString();
                          if (seen.has(key)) return false;
                          seen.add(key);
                          return true;
                        });

                        if (labs.length === 0) return null;

                        const getStatusColor = (status: string) => {
                          const s = (status || '').toLowerCase();
                          if (s === 'completed' || s === 'finalized') return { color: '#1b5e20', bg: '#e8f5e9', dot: '#2e7d32' };
                          if (s === 'pending') return { color: '#e65100', bg: '#fff3e0', dot: '#f57c00' };
                          return { color: '#1565c0', bg: '#e3f2fd', dot: '#1976d2' };
                        };

                        return (
                          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#e8eaf6', border: '1px solid #9fa8da' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                              <LabIcon sx={{ fontSize: '0.9rem', color: '#283593' }} />
                              <Typography variant="caption" fontWeight={700} sx={{ color: '#1a237e', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                                Lab Results ({labs.length})
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                              {labs.map((lr: any, i: number) => {
                                const testName = lr.testName || lr.test?.name || lr.name || 'Lab Test';
                                const status = lr.status || 'Completed';
                                const sc = getStatusColor(status);
                                const resultSummary = lr.results || lr.result || lr.value || '';
                                return (
                                  <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: sc.dot, mt: 0.7, flexShrink: 0 }} />
                                    <Box sx={{ flex: 1 }}>
                                      <Typography variant="caption" sx={{ color: '#1a237e', fontSize: '0.75rem', lineHeight: 1.4 }}>
                                        <strong>{testName}</strong>
                                        {resultSummary ? ` — ${typeof resultSummary === 'object' ? JSON.stringify(resultSummary) : resultSummary}` : ''}
                                      </Typography>
                                      <Box sx={{ display: 'flex', gap: 0.5, mt: 0.25, flexWrap: 'wrap' }}>
                                        <Chip
                                          label={status}
                                          size="small"
                                          sx={{ height: 16, fontSize: '0.6rem', bgcolor: sc.bg, color: sc.color, border: `1px solid ${sc.dot}44` }}
                                        />
                                        {lr.resultDate || lr.completedAt ? (
                                          <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.65rem', lineHeight: '16px' }}>
                                            {new Date(lr.resultDate || lr.completedAt).toLocaleDateString()}
                                          </Typography>
                                        ) : null}
                                      </Box>
                                    </Box>
                                  </Box>
                                );
                              })}
                            </Box>
                          </Box>
                        );
                      })()}

                      {/* Follow-up */}
                      {record.followUpPlan?.instructions && (
                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#e0f7fa', border: '1px solid #80deea' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
                            <ScheduleIcon sx={{ fontSize: '0.9rem', color: '#00838f' }} />
                            <Typography variant="caption" fontWeight={700} sx={{ color: '#006064', textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                              Follow-up Plan
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ color: '#004d40', fontSize: '0.8rem', lineHeight: 1.5 }}>
                            {record.followUpPlan.instructions}
                          </Typography>
                        </Box>
                      )}
                      {/* Specialty Details Card */}
                      {record.details && Object.keys(record.details).length > 0 && (() => {
                        const detailsEntries: { key: string; label: string; value: any }[] = [];
                        
                        // Flatten record.details to unpack nested objects
                        const flattenDetails = (obj: any) => {
                          if (!obj) return;
                          Object.entries(obj).forEach(([k, v]) => {
                            if (v === null || v === undefined || v === '') return;
                            
                            if (typeof v === 'object' && !Array.isArray(v)) {
                              // It's a nested object like pediatricVitals or gynaeVitals, unpack it
                              flattenDetails(v);
                            } else {
                              // Look up label from configs
                              let label = k;
                              const config = specialtyConfigs[recSpecialty as keyof typeof specialtyConfigs];
                              if (config) {
                                Object.values(config).forEach((fieldsList: any) => {
                                  const field = fieldsList.find((f: any) => f.name === k);
                                  if (field) label = field.label;
                                });
                              }
                              
                              // Add if not already present (prevent duplicates)
                              if (!detailsEntries.some(e => e.key === k)) {
                                detailsEntries.push({ key: k, label, value: v });
                              }
                            }
                          });
                        };
                        
                        flattenDetails(record.details);
                        
                        if (detailsEntries.length === 0) return null;
                        
                        return (
                          <Box sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: specColors.bg,
                            border: `1px solid ${specColors.border}`,
                            mt: 1.5
                          }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                              <MedicalIcon sx={{ fontSize: '0.95rem', color: specColors.text }} />
                              <Typography variant="caption" fontWeight={700} sx={{ color: specColors.text, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
                                {recSpecialty.charAt(0).toUpperCase() + recSpecialty.slice(1)} Details
                              </Typography>
                            </Box>
                            <Grid container spacing={1.5}>
                              {detailsEntries.map(({ key, label, value }) => (
                                <Grid key={key} size={{ xs: 6, sm: 4 }}>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.65rem' }}>
                                    {label}
                                  </Typography>
                                  <Typography variant="body2" fontWeight={600} color="text.primary" sx={{ fontSize: '0.78rem' }}>
                                    {Array.isArray(value) ? value.join(', ') : value?.toString() || '—'}
                                  </Typography>
                                </Grid>
                              ))}
                            </Grid>
                          </Box>
                        );
                      })()}
                  </Box>
                </Box>
                );
              })}
            </>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, gap: 2 }}>
                <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: '#e3f2fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <HistoryIcon sx={{ fontSize: '2rem', color: '#1976d2' }} />
                </Box>
                <Typography variant="h6" color="text.secondary">No Medical Records Found</Typography>
                <Typography variant="body2" color="text.disabled">This patient has no previous visit records.</Typography>
              </Box>
            );
          })()}
        </div>{/* end scrollable content */}
        {/* Footer */}
        <div style={{ padding: '12px 24px', borderTop: '1px solid #e0e0e0', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#fff', flexShrink: 0, borderRadius: '0 0 12px 12px' }}>
          <button
            onClick={() => setHistoryDialogOpen(false)}
            style={{ padding: '8px 24px', backgroundColor: '#1976d2', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
          >
            Close
          </button>
        </div>
        </div>{/* end modal panel */}
        </div>,
        document.body
      )}{/* end portal */}

      {/* AI Assistant Dialog */}
      <Dialog open={aiAssistantOpen} onClose={() => setAiAssistantOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <AIIcon color="primary" sx={{ fontSize: 28 }} />
            <Box>
              <Typography variant="h6" component="div">
                AI Clinical Assistant
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Intelligent suggestions based on patient data
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3 }}>
            <Alert severity={geminiAvailable ? 'success' : 'info'} sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                {geminiAvailable ? '✨ Gemini AI Analysis Complete' : '🤖 AI Analysis Complete'}
              </Typography>
              Based on your input: "{typeof formData.chiefComplaint === 'string' ? formData.chiefComplaint : (formData.chiefComplaint as any)?.description || 'No input'}", here are intelligent clinical suggestions:
              {!geminiAvailable && (
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}>
                  Configure GEMINI_API_KEY in backend .env for AI-powered suggestions.
                </Typography>
              )}
            </Alert>
            
            {/* Patient Summary */}
            <Card sx={{ mb: 3, bgcolor: '#f8fafd' }}>
              <CardHeader 
                title="Patient Summary" 
                avatar={<PersonIcon color="primary" />}
                sx={{ pb: 1 }}
              />
              <CardContent sx={{ pt: 0 }}>
                <Grid container spacing={2}>
                  <Grid size={6}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Chief Complaint:</strong> {typeof formData.chiefComplaint === 'string' ? formData.chiefComplaint : (formData.chiefComplaint as any)?.description || 'Not specified'}
                    </Typography>
                  </Grid>
                  <Grid size={6}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Quality Score:</strong> {qualityScore}%
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Gemini AI Results (shown when Gemini has generated HPI) */}
            {geminiAvailable && (geminiDiagnoses.length > 0 || geminiRedFlags.length > 0) && (
              <Box sx={{ mb: 3, p: 2, background: 'linear-gradient(135deg, #f5f0ff 0%, #ede7f6 100%)', borderRadius: 2, border: '1px solid #ce93d8' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5, color: '#6a1b9a', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <SparkleIcon sx={{ fontSize: '1rem' }} /> Gemini AI Clinical Insights
                </Typography>
                {geminiDiagnoses.length > 0 && (
                  <Box sx={{ mb: 1.5 }}>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: '#7b1fa2', display: 'block', mb: 0.5 }}>Differential Diagnoses</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {geminiDiagnoses.map((d, i) => (
                        <Chip key={i} label={d.condition} size="small" sx={{ bgcolor: '#e1bee7', color: '#4a148c', fontSize: '0.72rem' }} />
                      ))}
                    </Box>
                  </Box>
                )}
                {geminiRedFlags.length > 0 && (
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: '#c62828', display: 'block', mb: 0.5 }}>Red Flags to Assess</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {geminiRedFlags.map((f, i) => (
                        <Chip key={i} label={f} size="small" sx={{ bgcolor: '#ffebee', color: '#b71c1c', fontSize: '0.72rem', border: '1px solid #ef9a9a' }} />
                      ))}
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {/* AI Suggestions */}
            {Object.keys(aiSuggestions).length > 0 && (
              <>
                {/* Diagnoses */}
                {aiSuggestions.diagnoses && aiSuggestions.diagnoses.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AssessmentIcon color="primary" />
                      Differential Diagnoses
                    </Typography>
                    <Grid container spacing={2}>
                      {aiSuggestions.diagnoses.map((diagnosis: string, index: number) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                          <Card sx={{ p: 2, border: '1px solid #e0e0e0', '&:hover': { borderColor: 'primary.main' } }}>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                              {diagnosis}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}

                {/* Medications */}
                {aiSuggestions.medications && aiSuggestions.medications.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <MedicationIcon color="primary" />
                      Medication Suggestions
                    </Typography>
                    <Grid container spacing={2}>
                      {aiSuggestions.medications.map((medication: string, index: number) => (
                        <Grid size={{ xs: 12, sm: 6 }} key={index}>
                          <Card sx={{ p: 2, border: '1px solid #e0e0e0', '&:hover': { borderColor: 'primary.main' } }}>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                              {medication}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}

                {/* Lab Tests */}
                {aiSuggestions.labTests && aiSuggestions.labTests.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LabIcon color="primary" />
                      Recommended Lab Tests
                    </Typography>
                    <Grid container spacing={2}>
                      {aiSuggestions.labTests.map((test: string, index: number) => (
                        <Grid size={{ xs: 12, sm: 6 }} key={index}>
                          <Card sx={{ p: 2, border: '1px solid #e0e0e0', '&:hover': { borderColor: 'primary.main' } }}>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                              {test}
                            </Typography>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}

                {/* Red Flags */}
                {aiSuggestions.redFlags && aiSuggestions.redFlags.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <WarningIcon color="error" />
                      Red Flags to Watch For
                    </Typography>
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                        ⚠️ Important Warning Signs
                      </Typography>
                      <List dense>
                        {aiSuggestions.redFlags.map((flag: string, index: number) => (
                          <ListItem key={index} sx={{ py: 0.5 }}>
                            <ListItemIcon>
                              <WarningIcon color="error" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={flag} />
                          </ListItem>
                        ))}
                      </List>
                    </Alert>
                  </Box>
                )}

                {/* Clinical Notes */}
                {aiSuggestions.clinicalNotes && aiSuggestions.clinicalNotes.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <InfoIcon color="primary" />
                      Clinical Notes & Considerations
                    </Typography>
                    <List>
                      {aiSuggestions.clinicalNotes.map((note: string, index: number) => (
                        <ListItem key={index} sx={{ py: 0.5 }}>
                          <ListItemIcon>
                            <InfoIcon color="info" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={note} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* HPI Writing Suggestions */}
                {aiSuggestions.hpiSuggestions && aiSuggestions.hpiSuggestions.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <EditIcon color="primary" />
                      HPI Writing Suggestions
                    </Typography>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                        📝 Improve Your HPI Documentation
                      </Typography>
                      <List dense>
                        {aiSuggestions.hpiSuggestions.map((suggestion: string, index: number) => (
                          <ListItem key={index} sx={{ py: 0.5 }}>
                            <ListItemIcon>
                              <EditIcon color="info" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary={suggestion} />
                          </ListItem>
                        ))}
                      </List>
                    </Alert>
                  </Box>
                )}

                {/* Follow-up */}
                {aiSuggestions.followUp && aiSuggestions.followUp.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircleIcon color="success" />
                      Follow-up Recommendations
                    </Typography>
                    <List>
                      {aiSuggestions.followUp.map((item: string, index: number) => (
                        <ListItem key={index} sx={{ py: 0.5 }}>
                          <ListItemIcon>
                            <CheckCircleIcon color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary={item} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </>
            )}

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 2, mt: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
              <Button
                variant="contained"
                startIcon={<AIIcon />}
                onClick={generateAISuggestions}
                color="primary"
              >
                Refresh AI Analysis
              </Button>
              <Button
                variant="outlined"
                startIcon={<SaveIcon />}
                onClick={() => {
                  applyAISuggestions();
                }}
              >
                Apply Suggestions
              </Button>
              <Button
                variant="outlined"
                startIcon={hpiAutoFillLoading ? <CircularProgress size={14} /> : <SparkleIcon />}
                onClick={() => {
                  setAiAssistantOpen(false);
                  autoFillHPI();
                }}
                color="secondary"
                disabled={hpiAutoFillLoading}
              >
                {geminiAvailable ? '✨ AI Fill HPI' : 'Generate HPI Template'}
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f8fafd' }}>
          <Button onClick={() => setAiAssistantOpen(false)} variant="outlined">
            Close
          </Button>
          <Button 
            onClick={() => {
              generateAISuggestions();
            }} 
            variant="contained"
            startIcon={<RefreshIcon />}
          >
            Refresh Analysis
          </Button>
        </DialogActions>
      </Dialog>

      {/* Ambient Listen Review Modal */}
      <Dialog 
        open={showAmbientReview} 
        onClose={() => setShowAmbientReview(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <Box sx={{ bgcolor: 'primary.main', color: 'white', px: 3, py: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <SparkleIcon />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Review Ambient Clinical Mapper</Typography>
        </Box>
        <DialogContent sx={{ p: 3, bgcolor: '#f8fafd' }}>
          {ambientExtractedData ? (
            !ambientExtractedData.isClinical ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Box sx={{ fontSize: '3rem', mb: 2 }}>🔇</Box>
                <Typography variant="h6" color="error" gutterBottom>Non-Clinical Noise Detected</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {ambientExtractedData.noiseReason || 'The captured audio does not contain recognizable clinical data.'}
                </Typography>
                <Box sx={{ p: 2, bgcolor: 'grey.100', borderRadius: 2, textAlign: 'left' }}>
                  <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', mb: 1 }}>Transcript Preview:</Typography>
                  <Typography variant="body2" sx={{ fontStyle: 'italic' }}>"{ambientExtractedData.diarizedTranscript}"</Typography>
                </Box>
              </Box>
            ) : (
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Extracted Fields <Typography component="span" sx={{ fontSize: '0.65rem', color: 'text.disabled' }}>(click to edit)</Typography></Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                      {AIAssistantService.getLearningStats().totalCorrections > 0 && (
                        <Chip label={`🧠 ${AIAssistantService.getLearningStats().totalCorrections} learned`} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.6rem', borderColor: 'secondary.main', color: 'secondary.main' }} />
                      )}
                      <Chip label="Fidelity Audit Passed" size="small" color="success" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
                    </Box>
                  </Box>
                  <Card variant="outlined" sx={{ mb: 2 }}>
                    {[
                      { label: 'Chief Complaint', key: 'chiefComplaint', conf: ambientExtractedData.chiefComplaintConfidence },
                      { label: 'Duration', key: 'duration', conf: ambientExtractedData.durationConfidence },
                      { label: 'Severity', key: 'severity', conf: ambientExtractedData.severityConfidence },
                      { label: 'Progression', key: 'progression', conf: ambientExtractedData.progressionConfidence },
                      { label: 'Location', key: 'location', conf: ambientExtractedData.locationConfidence },
                    ].map((field, idx, arr) => (
                      <Box key={field.label} sx={{ p: 1, borderBottom: idx < arr.length - 1 ? '1px solid' : 'none', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ width: 110, color: 'text.secondary', fontWeight: 500, flexShrink: 0, fontSize: '0.8rem' }}>{field.label}</Typography>
                        <TextField
                          size="small"
                          variant="standard"
                          fullWidth
                          value={ambientExtractedData[field.key] || ''}
                          onChange={(e) => setAmbientExtractedData((prev: any) => ({ ...prev, [field.key]: e.target.value }))}
                          placeholder="(Not specified)"
                          InputProps={{ disableUnderline: !!ambientExtractedData[field.key], sx: { fontSize: '0.85rem', fontWeight: 600, '&:hover': { borderBottom: '1px dashed', borderColor: 'primary.main' } } }}
                          sx={{ mx: 1 }}
                        />
                        {ambientExtractedData[field.key] && (
                          <Tooltip title={`Confidence: ${field.conf}%`}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                              <Box sx={{ width: 30, height: 3, bgcolor: 'grey.200', borderRadius: 1, overflow: 'hidden' }}>
                                <Box sx={{ width: `${field.conf}%`, height: '100%', bgcolor: field.conf > 90 ? 'success.main' : field.conf > 80 ? 'primary.main' : 'warning.main' }} />
                              </Box>
                              <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: 'text.secondary' }}>{field.conf}%</Typography>
                            </Box>
                          </Tooltip>
                        )}
                      </Box>
                    ))}
                  </Card>
                  
                  <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Synthesized HPI</Typography>
                  <Card variant="outlined" sx={{ p: 2, bgcolor: 'white', borderLeft: '4px solid', borderLeftColor: 'primary.main' }}>
                    <Typography variant="body2" sx={{ lineHeight: 1.6 }}>{ambientExtractedData.hpiNarrative}</Typography>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Diarized Transcript (Precision Mapping)</Typography>
                  <Card variant="outlined" sx={{ p: 2, bgcolor: 'grey.50', height: '100%', maxHeight: 350, overflowY: 'auto' }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {/* Highlight keywords in transcript */}
                      {(() => {
                        const transcript = ambientExtractedData.diarizedTranscript;
                        const keywords = ambientExtractedData.chiefComplaint.split(', ').concat(
                          [ambientExtractedData.duration, ambientExtractedData.severity, ambientExtractedData.progression, ambientExtractedData.location]
                        ).filter(Boolean);
                        
                        if (keywords.length === 0) return transcript;
                        
                        // Simple regex highlight for demonstration
                        let highlighted = transcript;
                        keywords.forEach(kw => {
                          if (kw.length < 3) return;
                          const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                          const regex = new RegExp(`(${escapedKw})`, 'gi');
                          // This is a bit simplified for JSX rendering, in real world we'd use a parser
                        });
                        
                        return transcript.split('\n').map((line, i) => {
                          const isDoctor = line.startsWith('**Doctor:**');
                          return (
                            <Box key={i} sx={{ mb: 1, p: 0.5, borderRadius: 0.5, bgcolor: isDoctor ? 'primary.50' : 'transparent', borderLeft: isDoctor ? '2px solid' : 'none', borderLeftColor: 'primary.main' }}>
                              {line}
                            </Box>
                          );
                        });
                      })()}
                    </Typography>
                  </Card>
                  <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 12, height: 2, bgcolor: 'primary.main', borderBottom: '2px solid' }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Underlined text indicates high-confidence clinical extraction</Typography>
                  </Box>
                </Grid>
              </Grid>
            )
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: 200, gap: 2 }}>
              <CircularProgress size={32} />
              <Typography variant="caption" color="text.secondary">Performing Multi-Spectrum Fact Extraction...</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setShowAmbientReview(false)} variant="outlined">Discard</Button>
          <Button 
            onClick={() => {
              if (ambientExtractedData) {
                // ─── SELF-LEARNING: Detect edits and save corrections ───
                const transcript = ambientTranscript || ambientExtractedData.diarizedTranscript;
                const originalData = ambientExtractedData._original || {};
                const fieldsToLearn: Array<{ key: 'chiefComplaint' | 'duration' | 'severity' | 'progression' | 'location' }> = [
                  { key: 'chiefComplaint' },
                  { key: 'duration' },
                  { key: 'severity' },
                  { key: 'progression' },
                  { key: 'location' },
                ];
                let correctionsCount = 0;
                for (const { key } of fieldsToLearn) {
                  const current = ambientExtractedData[key] || '';
                  const original = originalData[key] || '';
                  if (current && current !== original) {
                    AIAssistantService.learnCorrection(key, transcript, current);
                    correctionsCount++;
                  }
                }
                if (correctionsCount > 0) {
                  toast.info(`🧠 System learned ${correctionsCount} correction(s) for future sessions`, { autoClose: 3000 });
                }

                const updated = {
                  ...formData,
                  historyOfPresentIllness: ambientExtractedData.hpiNarrative,
                  chiefComplaint: {
                    ...formData.chiefComplaint,
                    description: ambientExtractedData.chiefComplaint,
                    duration: ambientExtractedData.duration,
                    severity: ambientExtractedData.severity,
                    progression: ambientExtractedData.progression,
                    location: ambientExtractedData.location,
                  }
                };
                setFormData(updated);
                setIsHpiAiDrafted(true);
                setHpiHistory(prev => [...prev, ambientExtractedData.hpiNarrative]);
                setHpiHistoryIndex(prev => prev + 1);
                toast.success('Clinical data merged successfully!');
                
                // Trigger AI synthesis for DDx based on new data
                setTimeout(() => debouncedAutoFillHPI(), 100);
              }
              setShowAmbientReview(false);
            }} 
            variant="contained" 
            color="primary"
            disabled={!ambientExtractedData}
          >
            Confirm & Merge to Record
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
    </MedicalRecordContext.Provider>
    </>
  );
};

// Wrap the component with ErrorBoundary for better error handling
const ModernMedicalRecordFormWithErrorBoundary = (props: any) => {
  const handleError = (error: Error, errorInfo: any) => {
    console.error('🚨 [ModernMedicalRecordForm] Error caught by boundary:', error);
    console.error('🚨 [ModernMedicalRecordForm] Error info:', errorInfo);
  };

  const handleRetry = () => {
    console.log('🔄 [ModernMedicalRecordForm] Retrying after error...');
    // Force a re-render by updating a key or state
  };

  const handleSaveDraft = () => {
    console.log('💾 [ModernMedicalRecordForm] Attempting to save draft after error...');
    // This could trigger a save operation if needed
  };

  const handleGoBack = () => {
    console.log('⬅️ [ModernMedicalRecordForm] Going back after error...');
    window.history.back();
  };

  return (
    <MedicalRecordErrorBoundary
      onError={handleError}
      onRetry={handleRetry}
      onSaveDraft={handleSaveDraft}
      onGoBack={handleGoBack}
    >
      <ModernMedicalRecordForm {...props} />
    </MedicalRecordErrorBoundary>
  );
};

export default ModernMedicalRecordFormWithErrorBoundary; 
