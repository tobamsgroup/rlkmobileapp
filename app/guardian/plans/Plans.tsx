import { fetchLibrary } from '@/actions/library';
import { fetchKids } from '@/actions/learners';
import {
  previewPlanChange,
  reactivateKidSubscription,
} from '@/actions/subscription';
import { ICONS } from '@/assets/icons';
import PlanChangeModal from '@/components/Subscription/PlanChangeModal';
import type { IGuardianKids } from '@/types';
import {
  currentChoice,
  isDowngrade,
  learnerPlanState,
  sameChoice,
} from '@/utils/planChange';
import { showToast } from '@/utils/toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import TopBackButton from '@/components/TopBackButton';
import { CheckRow, Radio, Sheet } from '@/components/Selection';
import {
  AccessPeriod,
  EXPERIENCE_LABEL,
  formatGBP,
  LearningExperience,
  monthlyPrice,
  planName,
} from '@/constants/pricing';
import { formatDate, PLAN_DETAILS } from '@/constants/subscription';
import { useParentalGate } from '@/context/ParentalGateContext';
import {
  COLLECTION_PLANS,
  PaidPlan,
  planSize,
  pushInFlow,
  useSelection,
  useSelectionStore,
} from '@/context/SelectionContext';
import useGuardian from '@/hooks/useGuardianProfile';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { twMerge } from 'tailwind-merge';

// View Plans, step 2: the plans of one learning experience, priced for 30
// days or per month over 12 months (assets/todo/View Plans/Active Change
// Plans*.png). CHOOSE PLAN keeps the plan and moves on to choosing books.
//
// With a `kid` param it is "Choose a Plan for {name}" from the Subscription
// screen (assets/todo/Subscription: Mobile Change Plan Subscription.png,
// Settings/Subscription/Active Change Plans.png, Reactivate/Renew Child's
// Plan.png). Upgrades go to checkout now (books are added after paying);
// downgrades start at the end of the billing period, after the parent
// picks the books to keep if the lower plan holds fewer.

// Parent-facing wording from "RLKids_Subscription Plans_v1.docx"
const PLAN_COPY: Record<
  LearningExperience,
  Record<PaidPlan, { desc: string; features: string[] }>
> = {
  read: {
    starter: {
      desc: "A simple way to begin your child's RLKids journey.",
      features: ['Illustrated stories with audio narration', 'Track reading progress'],
    },
    explorer: {
      desc: 'More stories and more opportunities to build a regular reading habit.',
      features: ['Illustrated stories with audio narration', 'Track reading progress'],
    },
    builder: {
      desc: 'Build strong reading habits with essential progress tracking.',
      features: ['Track current reading and progress', 'Monitor reading time'],
    },
    future_skills: {
      desc: 'Broad reading access across the future skills series.',
      features: ['Track current reading and progress', 'Monitor reading time'],
    },
    library_pass: {
      desc: 'The complete RLKids library: every book in every series.',
      features: ['Track current reading and progress', 'Monitor reading time'],
    },
  },
  read_play: {
    starter: {
      desc: 'A first step into interactive learning.',
      features: ['Everything in Read Only', 'Core interactive activities'],
    },
    explorer: {
      desc: 'More reading with core activities to build familiarity through practice.',
      features: ['Everything in Read Only', 'Core interactive activities'],
    },
    builder: {
      desc: 'A balanced choice for children who are ready to explore, practise and apply what they learn.',
      features: ['Videos, quizzes and missions', 'Achievements and progress insights'],
    },
    future_skills: {
      desc: 'More ways to challenge your child with broader learning experiences.',
      features: ['Videos, quizzes and missions', 'Achievements and progress insights'],
    },
    library_pass: {
      desc: 'The broadest RLKids experience, with access to the full library.',
      features: ['Videos, quizzes and missions', 'Achievements and progress insights'],
    },
  },
};

const PERIODS: { value: AccessPeriod; label: string; access: string }[] = [
  { value: '30_days', label: '30 Days', access: '30-Day Access' },
  { value: '12_months', label: '12 Months', access: '12-Month Access' },
];

const HELP_LINKS = [
  { label: 'Compare All Plan Benefits', url: 'https://rlkids.ai/pricing/read' },
  { label: "Changing a Learner's Plan", url: 'https://rlkids.ai/pricing/read' },
  { label: 'Parent FAQ', url: 'https://rlkids.ai/faqs?category=parent' },
  { label: 'Cancellations & Refunds', url: 'https://rlkids.ai/contact' },
  { label: 'Payment Issues', url: 'https://rlkids.ai/contact' },
];

const isExperience = (v?: string): v is LearningExperience =>
  v === 'read' || v === 'read_play';

const PlanCard = ({
  plan,
  experience,
  period,
  selected,
  open,
  onPress,
  current,
}: {
  plan: PaidPlan;
  experience: LearningExperience;
  period: AccessPeriod;
  selected: boolean;
  open: boolean;
  onPress: () => void;
  // The learner's plan now (greyed, can't be chosen again)
  current?: boolean;
}) => {
  const details = PLAN_DETAILS[plan];
  const copy = PLAN_COPY[experience][plan];
  const badged = details.isPopular || current;
  return (
    <View className={badged ? 'pt-3' : ''}>
      <Pressable
        onPress={onPress}
        style={current ? { opacity: 0.45 } : undefined}
        className={twMerge(
          'bg-white rounded-[12px] border overflow-hidden',
          current
            ? 'border-[#D3D2D3] border-[1.5px]'
            : selected
              ? 'border-[#3F9243] border-[1.5px]'
              : 'border-[#EDEDED]',
        )}
      >
        <View className={twMerge('p-4', open && 'bg-[#FFFDF3]')}>
          <View className="flex-row items-center justify-between">
            <Text className="text-[16px] font-sansSemiBold text-dark">
              {planName(experience, plan)}
            </Text>
            <Text className="text-[16px] font-sansSemiBold text-dark">
              {formatGBP(monthlyPrice(experience, plan, period))}
              <Text className="text-[14px] font-sans text-[#474348]"> /mo</Text>
            </Text>
          </View>
          <View className="flex-row items-center justify-between mt-4">
            <View
              style={{ backgroundColor: details.themeBg }}
              className="rounded-full px-3 py-1.5"
            >
              <Text
                style={{ color: details.themeText }}
                className="text-[16px] font-sansMedium"
              >
                {planSize(plan)} Books
              </Text>
            </View>
            <Feather
              name={open ? 'chevron-up' : 'chevron-down'}
              size={22}
              color="#221D23"
            />
          </View>
        </View>
        {open && (
          <View className="px-4 pb-4 pt-4 border-t border-t-[#EDEDED]">
            <Text className="text-[16px] font-sans text-[#474348] leading-[24px]">
              {copy.desc}
            </Text>
            <View className="gap-3 mt-4">
              {copy.features.map((f) => (
                <View key={f} className="flex-row items-center gap-4">
                  <View className="w-7 h-7 rounded-full bg-[#EDEDED] items-center justify-center">
                    <View className="w-5 h-5 rounded-full bg-[#221D23] items-center justify-center">
                      <Feather name="check" size={12} color="#FFFFFF" />
                    </View>
                  </View>
                  <Text className="flex-1 text-[16px] font-sans text-dark leading-[24px]">
                    {f}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </Pressable>
      {selected && !current && (
        <View
          style={{ top: badged ? 2 : -10, right: -10 }}
          className="absolute w-7 h-7 rounded-full bg-[#099137] border-2 border-white items-center justify-center"
        >
          <Feather name="check" size={14} color="#FFFFFF" />
        </View>
      )}
      {current && (
        <View className="absolute top-0 self-center bg-[#EDEDED] border border-[#D3D2D3] rounded-full px-2.5 py-1">
          <Text className="text-[12px] font-sansMedium text-[#474348]">
            Current Plan
          </Text>
        </View>
      )}
      {details.isPopular && !current && (
        <View className="absolute top-0 self-center flex-row items-center gap-1 bg-[#C61DC6] rounded-full px-2.5 py-1">
          <Ionicons name="bulb" size={12} color="#FFFFFF" />
          <Text className="text-[12px] font-sansMedium text-white">
            Most Popular
          </Text>
        </View>
      )}
    </View>
  );
};

const SCREEN_COPY = {
  activate: {
    title: (n: string) => `Choose a Plan for ${n}`,
    subtitle: (n: string) => `Select a plan to activate ${n}'s learner profile.`,
    button: 'ACTIVATE PLAN',
  },
  change: {
    title: (n: string) => `Choose a Plan for ${n}`,
    subtitle: (n: string) =>
      `Select how many books ${n} can access each month.`,
    button: 'CHOOSE PLAN',
  },
  reactivate: {
    title: (n: string) => `Reactivate ${n}'s Plan`,
    subtitle: (n: string) => `Select a plan to restore ${n}'s access.`,
    button: 'REACTIVATE PLAN',
  },
  renew: {
    title: (n: string) => `Reactivate ${n}'s Plan`,
    subtitle: (n: string) => `Select a plan to restore ${n}'s access.`,
    button: 'RENEW PLAN',
  },
};

type Confirm =
  | { kind: 'upgrade' }
  | { kind: 'downgrade' }
  | { kind: 'reactivate' };

const PlansView = ({ learner }: { learner?: IGuardianKids }) => {
  const params = useLocalSearchParams<{ experience?: string }>();
  const selection = useSelection('plans');
  const store = useSelectionStore();
  const queryClient = useQueryClient();
  const { openExternalLink } = useParentalGate();
  const { data: guardian } = useGuardian();
  const firstLearner = !learner && (guardian?.totalKids ?? 0) === 0;

  // Choosing a plan for an existing learner
  const sub = learner?.subscription;
  const state = learnerPlanState(sub);
  const paid = state === 'change' || state === 'reactivate';
  const now = paid && sub ? currentChoice(sub) : null;
  const firstName = learner?.name.split(' ')[0] ?? '';
  const copy = learner ? SCREEN_COPY[state] : null;

  const [experience, setExperience] = useState<LearningExperience>(
    now
      ? now.experience
      : isExperience(params.experience)
        ? params.experience
        : (selection.experience ?? 'read'),
  );
  const [period, setPeriod] = useState<AccessPeriod>(
    now
      ? now.accessPeriod
      : selection.accessPeriod === '12_months'
        ? '12_months'
        : '30_days',
  );
  // Builder is the recommended centre of the range
  const [plan, setPlan] = useState<PaidPlan>(
    now && now.plan !== 'free'
      ? (now.plan as PaidPlan)
      : selection.planChosen && selection.plan
        ? selection.plan
        : 'builder',
  );
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);

  const chosen = { plan, experience, accessPeriod: period };
  // Active plan: the same choice is the plan they have
  const isCurrent = (p: PaidPlan) =>
    state === 'change' &&
    !!now &&
    sameChoice(now, { plan: p, experience, accessPeriod: period });
  const downgrade = !!now && isDowngrade(now, chosen);
  // Checkout bills monthly over 12 months unless upfront is picked there
  const billing = period === '30_days' ? 'upfront' : 'monthly';

  const { data: preview, isFetching: previewLoading } = useQuery({
    queryKey: ['plan-preview', learner?._id, plan, experience, period],
    queryFn: () =>
      previewPlanChange(learner!._id, plan, {
        experience,
        accessPeriod: period,
        billing,
      }),
    enabled: confirm?.kind === 'upgrade' && !!learner,
  });
  const [openPlan, setOpenPlan] = useState<PaidPlan | null>(plan);
  const [experienceOpen, setExperienceOpen] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);

  const pick = (p: PaidPlan) => {
    setPlan(p);
    setOpenPlan((prev) => (prev === p ? null : p));
  };

  // On to checkout for this learner (the 'change' journey)
  const toCheckout = (keepAll: boolean) => {
    store.start('change', {
      kid: { _id: learner!._id, name: learner!.name },
      plan,
      planChosen: true,
      experience,
      accessPeriod: period,
      downgrade,
      keep: keepAll ? null : [],
    });
    pushInFlow('change', '/guardian/selection/Checkout');
  };

  // Downgrade: pick the books to keep when the lower plan holds fewer
  const continueSwitching = async () => {
    setBusy(true);
    try {
      const library = await queryClient.fetchQuery({
        queryKey: ['library', learner!._id],
        queryFn: () => fetchLibrary(learner!._id, {}),
      });
      setConfirm(null);
      if (library.books.length + library.promoCount <= planSize(plan)) {
        toCheckout(true);
        return;
      }
      store.start('change', {
        kid: { _id: learner!._id, name: learner!.name },
        plan,
        planChosen: true,
        experience,
        accessPeriod: period,
        downgrade: true,
        keep: [],
      });
      pushInFlow('change', '/guardian/selection/AdjustCollection');
    } catch (e: any) {
      showToast('error', e?.response?.data?.message ?? 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const reactivate = async () => {
    setBusy(true);
    try {
      await reactivateKidSubscription(learner!._id);
      queryClient.invalidateQueries({ queryKey: ['guardian-kids'] });
      setConfirm(null);
      showToast('success', `${firstName}'s plan has been reactivated.`);
      router.back();
    } catch (e: any) {
      showToast('error', e?.response?.data?.message ?? 'Could not reactivate');
    } finally {
      setBusy(false);
    }
  };

  const chooseForLearner = () => {
    if (isCurrent(plan)) return;
    if (!paid) {
      // No running plan: pay now, choose books after
      toCheckout(true);
      return;
    }
    if (state === 'reactivate' && now && sameChoice(now, chosen)) {
      setConfirm({ kind: 'reactivate' });
      return;
    }
    setConfirm({ kind: downgrade ? 'downgrade' : 'upgrade' });
  };

  const choose = () => {
    if (learner) {
      chooseForLearner();
      return;
    }
    selection.setExperience(experience);
    selection.setAccessPeriod(period);
    selection.setPlan(plan, true);
    router.push({
      pathname: '/guardian/GetStarted',
      params: { step: 'books' },
    });
  };

  const access = PERIODS.find((p) => p.value === period)!.access;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#DBEFDC' }}>
      <ScrollView
        style={{ backgroundColor: '#F7FAF7' }}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-[#DBEFDC] px-6 pt-5 pb-6">
          <TopBackButton />
          <Text className="text-[20px] font-sansSemiBold text-dark mt-5">
            {copy ? copy.title(firstName) : 'Choose the Right Learning Plan'}
          </Text>
          <Text className="text-[16px] font-sans text-[#474348] leading-[24px] mt-2">
            {copy
              ? copy.subtitle(firstName)
              : 'Compare plans, explore what each option includes and choose the best fit for the learner.'}
          </Text>
          <View className="bg-white rounded-full p-1.5 mt-6">
            <Pressable
              onPress={() => setExperienceOpen(true)}
              className="bg-[#3F9243] rounded-full flex-row items-center justify-center"
              style={{ paddingVertical: 12 }}
            >
              <Text className="text-[14px] font-sansSemiBold text-white">
                {EXPERIENCE_LABEL[experience].toUpperCase()}
              </Text>
              <View className="absolute right-5">
                <Feather name="chevron-down" size={20} color="#FFFFFF" />
              </View>
            </Pressable>
          </View>
        </View>

        <View className="px-6 pt-6">
          <Text className="text-[16px] font-sansMedium text-dark">
            Access Period
          </Text>
          <View className="flex-row bg-[#EDEDED] rounded-[12px] mt-3">
            {PERIODS.map((p) => {
              const active = period === p.value;
              return (
                <Pressable
                  key={p.value}
                  onPress={() => setPeriod(p.value)}
                  className={twMerge(
                    'flex-row items-center gap-1.5  rounded-[12px] px-3 py-3',
                    active && 'bg-[#0F2310]',
                    p.value === '12_months' && 'flex-1',
                    p.value === '30_days' && 'px-10',
                  )}
                >
                  <Text
                    className={twMerge(
                      'text-[14px]',
                      active
                        ? 'text-white font-sansMedium'
                        : 'text-[#474348] font-sans',
                    )}
                  >
                    {p.label}
                  </Text>
                  {active && (
                    <Ionicons name="star-outline" size={16} color="#FFFFFF" />
                  )}
                  {p.value === '12_months' && (
                    <View
                      className={twMerge(
                        'flex-row items-center gap-1 rounded-[6px] px-1.5 py-0.5',
                        active ? 'bg-white/20' : 'bg-[#DBEFDC]',
                      )}
                    >
                      <Ionicons
                        name="pricetag-outline"
                        size={11}
                        color={active ? '#FFFFFF' : '#3F9243'}
                      />
                      <Text
                        className={twMerge(
                          'text-[11px] font-sansMedium',
                          active ? 'text-white' : 'text-[#3F9243]',
                        )}
                      >
                        Save more yearly
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          <View className="gap-6 mt-6">
            {COLLECTION_PLANS.map((p) => (
              <PlanCard
                key={p}
                plan={p}
                experience={experience}
                period={period}
                selected={plan === p}
                open={openPlan === p}
                onPress={() => pick(p)}
                current={isCurrent(p)}
              />
            ))}
          </View>

          {/* The free trial is for a guardian's first learner only */}
          {firstLearner && (
            <View className="bg-[#F7FAFF] border border-[#D9E5F2] rounded-[12px] p-4 mt-6">
              <View
                style={{ width: scaleWidth(62), height: scaleWidth(62) }}
                className="rounded-full bg-white border border-[#EAECED] items-center justify-center overflow-hidden"
              >
                <Image
                  source={IMAGES.PlanRead}
                  style={{ width: scaleWidth(56), height: scaleWidth(56) }}
                  resizeMode="contain"
                />
              </View>
              <Text className="text-[18px] font-sansSemiBold text-dark mt-4">
                New Here? Try Reading for Free
              </Text>
              <Text className="text-[14px] font-sans text-[#474348] leading-[21px] mt-2">
                Explore one chapter from one book for 30 days before choosing a
                paid plan. Available for your first learner only.
              </Text>
              <View className="bg-[#EEF4FC] border border-[#D9E5F2] rounded-[8px] px-3 py-1 mt-4">
                {['30 Days', 'No Payment Card Required'].map((item) => (
                  <View key={item} className="flex-row items-center gap-3 py-2">
                    <View className="w-5 h-5 rounded-full bg-[#1671D9] items-center justify-center">
                      <Feather name="check" size={12} color="#FFFFFF" />
                    </View>
                    <Text className="text-[14px] font-sansMedium text-dark">
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
              <Pressable
                onPress={() => setTrialOpen((v) => !v)}
                className="flex-row items-center justify-between border-t border-t-[#D9E5F2] mt-4 pt-4"
              >
                <Text className="text-[14px] font-sansMedium text-dark">
                  What&apos;s Included
                </Text>
                <Feather
                  name={trialOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#221D23"
                />
              </Pressable>
              {trialOpen && (
                <View className="mt-2">
                  <CheckRow text="Chapter 1 of one book of your choice" />
                  <CheckRow text="The Read Only experience" />
                  <CheckRow text="Choose a paid plan whenever you're ready" />
                </View>
              )}
            </View>
          )}
        </View>

        <View className="bg-[#DBEFDC] h-6 mt-6" />
        <View className="px-6 pt-6">
          <Text className="text-[18px] font-sansMedium text-[#474348]">
            Need help?
          </Text>
          <View className="bg-white border border-[#D3D2D366] rounded-[16px] mt-6 p-4 gap-4">
            {HELP_LINKS.map((l) => (
              <Pressable
                key={l.label}
                onPress={() => openExternalLink(l.url)}
                className="flex-row items-center gap-2"
              >
                <Text className="text-[16px] font-sans text-dark">
                  {l.label}
                </Text>
                <ICONS.ArrowUpRight />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View
        style={{
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -2 },
          elevation: 8,
        }}
        className="bg-white px-4 pt-3 pb-8"
      >
        <Button
          text={
            isCurrent(plan) ? 'CURRENT PLAN' : (copy?.button ?? 'CHOOSE PLAN')
          }
          disabled={isCurrent(plan)}
          onPress={choose}
        />
        <Text className="text-center text-[12px] font-sansMedium text-dark mt-3">
          {access}
        </Text>
      </View>

      {learner && (
        <>
          <PlanChangeModal
            open={confirm?.kind === 'upgrade'}
            tone="info"
            title={`Upgrade ${firstName} to ${planName(experience, plan)} Plan?`}
            primary="CONTINUE"
            secondary="CANCEL"
            loading={previewLoading}
            onPrimary={() => {
              setConfirm(null);
              toCheckout(true);
            }}
            onSecondary={() => setConfirm(null)}
          >
            {`You are upgrading from ${now ? planName(now.experience, now.plan as PaidPlan) : ''} to ${planName(experience, plan)}. The new plan will start immediately.`}
            {preview
              ? `\nYou will be charged ${formatGBP(preview.amountDue)} today (prorated).\nYour next billing date will be ${formatDate(preview.nextBillingDate)}.`
              : `\nYou'll be charged the difference for the rest of this billing period (prorated).`}
          </PlanChangeModal>
          <PlanChangeModal
            open={confirm?.kind === 'downgrade'}
            tone="warning"
            title={`Switch ${firstName} to ${planName(experience, plan)} Plan?`}
            primary="KEEP CURRENT PLAN"
            secondary={busy ? 'PLEASE WAIT…' : 'CONTINUE SWITCHING'}
            onPrimary={() => setConfirm(null)}
            onSecondary={continueSwitching}
            onClose={() => setConfirm(null)}
          >
            {`You're switching from ${now ? planName(now.experience, now.plan as PaidPlan) : ''} to ${planName(experience, plan)}. The current plan will remain active until ${formatDate(sub?.currentPeriodEnd)}. After that, this learner will lose access to the books and progress attached to the higher plan. You'll need to select books again based on the new plan limit.`}
          </PlanChangeModal>
          <PlanChangeModal
            open={confirm?.kind === 'reactivate'}
            tone="info"
            title={`Reactivate ${firstName}'s Plan?`}
            primary={busy ? 'PLEASE WAIT…' : 'REACTIVATE PLAN'}
            secondary="CANCEL"
            onPrimary={reactivate}
            onSecondary={() => setConfirm(null)}
          >
            {`${firstName}'s ${planName(experience, plan)} plan will continue and renew on ${formatDate(sub?.currentPeriodEnd)}.`}
          </PlanChangeModal>
        </>
      )}

      <Sheet open={experienceOpen} onClose={() => setExperienceOpen(false)}>
        <Text className="text-[18px] font-sansSemiBold text-dark mb-4">
          Learning Experience
        </Text>
        {(['read', 'read_play'] as LearningExperience[]).map((e) => (
          <Pressable
            key={e}
            onPress={() => {
              setExperience(e);
              setExperienceOpen(false);
            }}
            className={twMerge(
              'flex-row items-center gap-3 rounded-[8px] border px-3 py-4 mb-3',
              experience === e
                ? 'bg-[#F1F9F1] border-[#3F9243]'
                : 'bg-[#FAFDFF] border-[#EDEDED]',
            )}
          >
            <Radio checked={experience === e} />
            <Text className="text-[16px] font-sansMedium text-dark">
              {EXPERIENCE_LABEL[e]}
            </Text>
          </Pressable>
        ))}
      </Sheet>
    </SafeAreaView>
  );
};

/** Loads the learner named by the `kid` param before showing their plans. */
const LearnerPlans = ({ kidId }: { kidId: string }) => {
  const { data: kids, isLoading } = useQuery({
    queryKey: ['guardian-kids'],
    queryFn: fetchKids,
  });
  const learner = kids?.find((k) => k._id === kidId);
  if (!learner) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#DBEFDC' }}>
        <View className="px-6 pt-5">
          <TopBackButton />
        </View>
        <View className="flex-1 items-center justify-center">
          {isLoading ? (
            <ActivityIndicator color="#3F9243" />
          ) : (
            <Text className="text-[16px] font-sans text-[#474348]">
              Learner not found.
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }
  return <PlansView key={learner._id} learner={learner} />;
};

const Plans = () => {
  const { kid } = useLocalSearchParams<{ kid?: string }>();
  return kid ? <LearnerPlans kidId={kid} /> : <PlansView />;
};

export default Plans;
