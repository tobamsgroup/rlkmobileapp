import type {
  SubscriptionData,
  SubscriptionPlan,
} from '@/actions/subscription';
import type { AccessPeriod, LearningExperience } from '@/constants/pricing';

// Mirrors RL4KIDS-BE src/subscription (PLAN_RANK, isDowngrade,
// getEffectivePlan) so the app shows the change the backend will make.

const PLAN_RANK: Record<SubscriptionPlan, number> = {
  free: 0,
  starter: 1,
  explorer: 2,
  builder: 3,
  future_skills: 4,
  library_pass: 5,
};

export type PlanChoice = {
  plan: SubscriptionPlan;
  experience: LearningExperience;
  accessPeriod: AccessPeriod;
};

/**
 * A downgrade (cheaper) waits for the end of the billing period: fewer
 * books, or with the same books Read + Play & Learn → Read Only, or 12
 * months → 30 days. Anything else is an upgrade, applied at once.
 */
export const isDowngrade = (from: PlanChoice, to: PlanChoice) => {
  if (PLAN_RANK[to.plan] !== PLAN_RANK[from.plan]) {
    return PLAN_RANK[to.plan] < PLAN_RANK[from.plan];
  }
  if (to.experience !== from.experience) return to.experience === 'read';
  return from.accessPeriod === '12_months' && to.accessPeriod === '30_days';
};

export const sameChoice = (a: PlanChoice, b: PlanChoice) =>
  a.plan === b.plan &&
  a.experience === b.experience &&
  a.accessPeriod === b.accessPeriod;

/**
 * Where a learner's plan stands:
 * - activate: no paid plan
 * - change: a paid plan that renews
 * - reactivate: cancelled, still running until the period ends
 * - renew: cancelled and the period has ended
 */
export type LearnerPlanState = 'activate' | 'change' | 'reactivate' | 'renew';

export const learnerPlanState = (
  sub?: SubscriptionData | null,
): LearnerPlanState => {
  if (!sub || sub.plan === 'free') return 'activate';
  if (!sub.cancelAtPeriodEnd) return 'change';
  const ended =
    !!sub.currentPeriodEnd && new Date(sub.currentPeriodEnd) < new Date();
  return ended ? 'renew' : 'reactivate';
};

/** The learner's current plan choice; plans from before the choice existed
 * are Read + Play & Learn for 30 days. */
export const currentChoice = (sub: SubscriptionData): PlanChoice => ({
  plan: sub.plan,
  experience: sub.experience ?? 'read_play',
  accessPeriod: sub.accessPeriod ?? '30_days',
});
