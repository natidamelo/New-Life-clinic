/**
 * NEWS2 (National Early Warning Score 2) — bedside early-warning scoring.
 *
 * Computes a deterioration risk score from a vital-signs record. Missing
 * parameters are treated as 0 (they simply do not contribute); the returned
 * `completeness` flag lets the UI warn when the score is based on partial data.
 *
 * Reference: Royal College of Physicians NEWS2 (2017).
 */

export type News2Risk = 'low' | 'low-medium' | 'medium' | 'high';

export interface News2BreakdownItem {
  parameter: string;
  value: string;
  score: number;
}

export interface News2Result {
  total: number;
  risk: News2Risk;
  label: string;
  /** Tailwind classes for badges/panels. */
  badgeClass: string;
  panelClass: string;
  breakdown: News2BreakdownItem[];
  hasSingleParam3: boolean;
  completeness: 'full' | 'partial';
  /** True when the score cannot be computed at all (no parameters). */
  empty: boolean;
}

export interface News2Input {
  respiratoryRate?: number | null;
  spo2?: number | null;
  systolic?: number | null;
  diastolic?: number | null;
  pulse?: number | null;
  temperature?: number | null;
  /** ACVPU: 'alert' (A) or anything else (new confusion, V, P, U) => 3. */
  consciousness?: string | null;
  /** Whether the patient is on supplemental oxygen. */
  onOxygen?: boolean | null;
}

const scoreRespiratoryRate = (v: number): number => {
  if (v <= 8) return 3;
  if (v <= 11) return 1;
  if (v <= 20) return 0;
  if (v <= 24) return 2;
  return 3;
};

const scoreSpo2 = (v: number): number => {
  if (v <= 91) return 3;
  if (v <= 93) return 2;
  if (v <= 95) return 1;
  return 0;
};

const scoreSystolic = (v: number): number => {
  if (v <= 90) return 3;
  if (v <= 100) return 2;
  if (v <= 110) return 1;
  if (v <= 219) return 0;
  return 3;
};

const scorePulse = (v: number): number => {
  if (v <= 40) return 3;
  if (v <= 50) return 1;
  if (v <= 90) return 0;
  if (v <= 110) return 1;
  if (v <= 130) return 2;
  return 3;
};

const scoreTemperature = (v: number): number => {
  if (v <= 35.0) return 3;
  if (v <= 36.0) return 1;
  if (v <= 38.0) return 0;
  if (v <= 39.0) return 1;
  return 2;
};

const RISK_STYLES: Record<News2Risk, { label: string; badgeClass: string; panelClass: string }> = {
  low: {
    label: 'Low risk — routine monitoring',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    panelClass: 'border-emerald-200 bg-emerald-50'
  },
  'low-medium': {
    label: 'Low-medium — nurse assessment',
    badgeClass: 'bg-amber-100 text-amber-800',
    panelClass: 'border-amber-200 bg-amber-50'
  },
  medium: {
    label: 'Medium — urgent review',
    badgeClass: 'bg-orange-100 text-orange-800',
    panelClass: 'border-orange-200 bg-orange-50'
  },
  high: {
    label: 'High — emergency response',
    badgeClass: 'bg-red-100 text-red-800',
    panelClass: 'border-red-200 bg-red-50'
  }
};

const riskFromScore = (total: number, hasSingleParam3: boolean): News2Risk => {
  if (total >= 7) return 'high';
  if (total >= 5) return 'medium';
  if (hasSingleParam3 || total >= 1) return 'low-medium';
  return 'low';
};

export const computeNews2 = (input: News2Input): News2Result => {
  const breakdown: News2BreakdownItem[] = [];
  let total = 0;
  let paramCount = 0;

  const add = (parameter: string, value: number | string, display: string, score: number) => {
    if (value == null || Number.isNaN(value)) return;
    paramCount += 1;
    total += score;
    breakdown.push({ parameter, value: display, score });
  };

  if (typeof input.respiratoryRate === 'number') {
    add('Respiration rate', input.respiratoryRate, `${input.respiratoryRate} /min`, scoreRespiratoryRate(input.respiratoryRate));
  }
  if (typeof input.spo2 === 'number') {
    add('SpO₂', input.spo2, `${input.spo2}%`, scoreSpo2(input.spo2));
  }
  if (typeof input.systolic === 'number') {
    add('Systolic BP', input.systolic, `${input.systolic} mmHg`, scoreSystolic(input.systolic));
  }
  if (typeof input.pulse === 'number') {
    add('Pulse', input.pulse, `${input.pulse} bpm`, scorePulse(input.pulse));
  }
  if (typeof input.temperature === 'number') {
    add('Temperature', input.temperature, `${input.temperature}°C`, scoreTemperature(input.temperature));
  }
  // Consciousness (ACVPU) — only scored when explicitly provided.
  if (input.consciousness != null) {
    const isAlert = String(input.consciousness).toLowerCase() === 'alert' || String(input.consciousness).toLowerCase() === 'a';
    add('Consciousness', isAlert ? 'Alert' : 'CVPU', isAlert ? 'Alert' : 'Confusion / V / P / U', isAlert ? 0 : 3);
  }
  // Supplemental oxygen — scored as 2 when the patient is on oxygen.
  if (input.onOxygen != null) {
    add('Oxygen', 'Supplemental O₂', input.onOxygen ? 'Yes' : 'Air', input.onOxygen ? 2 : 0);
  }

  const hasSingleParam3 = breakdown.some((b) => b.score === 3);
  const risk = riskFromScore(total, hasSingleParam3);
  const style = RISK_STYLES[risk];

  return {
    total,
    risk,
    label: style.label,
    badgeClass: style.badgeClass,
    panelClass: style.panelClass,
    breakdown,
    hasSingleParam3,
    completeness: paramCount >= 5 ? 'full' : 'partial',
    empty: paramCount === 0
  };
};

/** Map a NEWS2 result to the IPD acuity band stored against the admission. */
export const news2ToAcuity = (result: News2Result): 'stable' | 'watch' | 'critical' => {
  if (result.empty) return 'stable';
  if (result.total >= 7) return 'critical';
  if (result.total >= 5) return 'watch';
  return 'stable';
};
