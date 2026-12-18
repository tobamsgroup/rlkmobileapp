import type { PaidPlan } from '@/constants/subscription';

// Prices and billing options from "RLKids_Subscription Plans_v1.docx" (repo
// root). Monthly (30-day) prices in GBP; 12-month prices are discounts on
// them, rounded to the penny. There is no 6-month plan. Must match RL4KIDS-BE
// src/subscription/constants/billing.constant.ts.

export type LearningExperience = 'read' | 'read_play';
export type AccessPeriod = '30_days' | '12_months';
export type BillingOption = 'monthly' | 'upfront';

export const EXPERIENCE_LABEL: Record<LearningExperience, string> = {
  read: 'Read Only',
  read_play: 'Read + Play & Learn',
};

export const MONTHLY_PRICE: Record<
  LearningExperience,
  Record<PaidPlan, number>
> = {
  read: {
    starter: 7.99,
    explorer: 13.99,
    builder: 24.99,
    future_skills: 39.99,
    library_pass: 79.99,
  },
  read_play: {
    starter: 11.99,
    explorer: 18.99,
    builder: 29.99,
    future_skills: 49.99,
    library_pass: 89.99,
  },
};

const PLAN_NAMES: Record<LearningExperience, Record<PaidPlan, string>> = {
  read: {
    starter: 'Read Starter',
    explorer: 'Read Explorer',
    builder: 'Read Builder',
    future_skills: 'Read Future Skills',
    library_pass: 'Read Library Pass',
  },
  read_play: {
    starter: 'Explorer Basic',
    explorer: 'Future Skills Starter',
    builder: 'Future Skills Builder',
    future_skills: 'RLKids Premium',
    library_pass: 'RLKids Unlimited',
  },
};

export const planName = (experience: LearningExperience, plan: PaidPlan) =>
  PLAN_NAMES[experience][plan];

export const PERIOD_MONTHS: Record<AccessPeriod, number> = {
  '30_days': 1,
  '12_months': 12,
};

export const PERIOD_LABEL: Record<AccessPeriod, string> = {
  '30_days': '30 Days',
  '12_months': '12 Months',
};

// 12-month discounts: 10% in monthly instalments, 15% paid upfront
const INSTALMENT_FACTOR: Record<AccessPeriod, number> = {
  '30_days': 1,
  '12_months': 0.9,
};
const UPFRONT_FACTOR: Record<AccessPeriod, number> = {
  '30_days': 1,
  '12_months': 0.85,
};

const pennies = (n: number) => Math.round(n * 100) / 100;

/** Price per month when paying in monthly instalments over the period. */
export const monthlyPrice = (
  experience: LearningExperience,
  plan: PaidPlan,
  period: AccessPeriod,
) => pennies(MONTHLY_PRICE[experience][plan] * INSTALMENT_FACTOR[period]);

/** One payment for the whole period. */
export const upfrontPrice = (
  experience: LearningExperience,
  plan: PaidPlan,
  period: AccessPeriod,
) =>
  pennies(
    MONTHLY_PRICE[experience][plan] *
      PERIOD_MONTHS[period] *
      UPFRONT_FACTOR[period],
  );

/**
 * 30 days is billed in full every 30 days (no instalments); 12 months
 * can be either. All of them renew until cancelled.
 */
export const billingAllowed = (
  period: AccessPeriod,
  billing: BillingOption,
  upfrontEnabled: boolean,
) =>
  period === '30_days'
    ? billing === 'upfront'
    : billing === 'monthly' || upfrontEnabled;

export type BillingSummary = {
  dueToday: number;
  /** Payments after today's, each of `perPayment` */
  remainingPayments: number;
  perPayment: number;
  contractValue: number;
  /** Saved by paying upfront instead of in instalments */
  upfrontSaving: number;
};

export const billingSummary = (
  experience: LearningExperience,
  plan: PaidPlan,
  period: AccessPeriod,
  billing: BillingOption,
): BillingSummary => {
  const months = PERIOD_MONTHS[period];
  const perMonth = monthlyPrice(experience, plan, period);
  const upfront = upfrontPrice(experience, plan, period);
  const instalmentTotal = pennies(perMonth * months);
  const upfrontSaving = pennies(instalmentTotal - upfront);
  if (billing === 'upfront') {
    return {
      dueToday: upfront,
      remainingPayments: 0,
      perPayment: upfront,
      contractValue: upfront,
      upfrontSaving,
    };
  }
  return {
    dueToday: perMonth,
    remainingPayments: months - 1,
    perPayment: perMonth,
    contractValue: instalmentTotal,
    upfrontSaving,
  };
};

export const formatGBP = (n: number) => `£${n.toFixed(2)}`;
