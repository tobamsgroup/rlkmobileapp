import { fetchKids } from '@/actions/learners';
import { saveAssignments } from '@/actions/library';
import {
  createCheckoutSession,
  fetchBillingOptions,
} from '@/actions/subscription';
import { formatDate, PLAN_DETAILS } from '@/constants/subscription';
import { useAddBooks } from '@/hooks/useAddBooks';
import { learnerPlanState } from '@/utils/planChange';
import Button from '@/components/Button';
import Container from '@/components/Container';
import StripeCheckoutModal from '@/components/StripeCheckoutModal';
import TopBackButton from '@/components/TopBackButton';
import {
  DarkPanel,
  LearnerSummary,
  OutlineButton,
  PageTitle,
  Radio,
  Steps,
} from '@/components/Selection';
import {
  AccessPeriod,
  billingAllowed,
  BillingOption,
  billingSummary,
  EXPERIENCE_LABEL,
  formatGBP,
  monthlyPrice,
  PERIOD_LABEL,
  PERIOD_MONTHS,
  planName,
  upfrontPrice,
} from '@/constants/pricing';
import { useParentalGate } from '@/context/ParentalGateContext';
import {
  planSize,
  recommendedPlan,
  useSelection,
} from '@/context/SelectionContext';
import {
  IS_APPLE_IAP,
  isPurchaseCancelled,
  useAppleSubscription,
} from '@/hooks/useAppleSubscription';
import { showToast } from '@/utils/toast';
import Feather from '@expo/vector-icons/Feather';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import React, { ReactNode, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';
import { twMerge } from 'tailwind-merge';

// Check Out (assets/todo/Checkout/Checkout*.png, ANNOTATION.png,
// Compact Confirmation Modals.png).
// - Every option is a subscription that renews until cancelled. 30 days
//   is billed in full every 30 days, so Pay Monthly is inactive for it.
// - Paying 12 months upfront stays hidden until the backend enables it
//   (after the first 100 users).
// - Stripe only (Paystack hidden). On iOS the App Store takes payment, and
//   its plans are 30 days.
// - Against a local backend with SKIP_STRIPE_PAYMENT, payment is skipped on
//   both platforms and the plan activates at once.
// - In the 'change' journey (a learner's plan change from the Subscription
//   screen, assets/todo/Subscription/Checkout - Subcription/Plan*.png):
//   an upgrade can take other learners on the same plan along, and books
//   are added after paying; a downgrade is confirmed (CONFIRM, nothing
//   charged) and starts at the end of the billing period.

const PERIODS: AccessPeriod[] = ['30_days', '12_months'];

const Option = ({
  active,
  disabled,
  onPress,
  badge,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onPress: () => void;
  badge?: string;
  children: ReactNode;
}) => (
  <View className={badge ? 'pt-2.5' : ''}>
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={twMerge(
        'flex-row gap-3 rounded-[8px] border px-3 py-4',
        active ? 'bg-[#F1F9F1] border-[#3F9243]' : 'bg-white border-[#D3D2D3]',
        disabled && 'opacity-40',
      )}
    >
      <Radio checked={active} />
      <View className="flex-1">{children}</View>
    </Pressable>
    {badge && (
      <View className="absolute top-0 right-5 bg-[#1E3D1F] rounded-full px-2.5 py-1">
        <Text className="text-[11px] font-sansSemiBold text-white">
          {badge}
        </Text>
      </View>
    )}
  </View>
);

const Tag = ({ text }: { text: string }) => (
  <View className="self-start bg-[#E3EEFA] rounded-[4px] px-2 py-1 mt-2">
    <Text className="text-[12px] font-sansSemiBold text-[#1671D9]">{text}</Text>
  </View>
);

const SummaryRow = ({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) => (
  <View className="flex-row justify-between items-center border-t border-t-[#EDEDED] py-4">
    <Text className="text-[14px] font-sans text-[#474348]">{label}</Text>
    <Text
      className={twMerge(
        'text-dark',
        bold ? 'text-[18px] font-sansSemiBold' : 'text-[14px] font-sansMedium',
      )}
    >
      {value}
    </Text>
  </View>
);

const SectionTitle = ({ text }: { text: string }) => (
  <Text className="text-[16px] font-sansSemiBold text-dark mt-6 mb-4">
    {text}
  </Text>
);

const StripeBadge = () => (
  <View className="w-7 h-7 rounded-full bg-[#635BFF] items-center justify-center">
    <Text className="text-[8px] font-sansSemiBold italic text-white">
      stripe
    </Text>
  </View>
);

const Checkout = () => {
  const selection = useSelection();
  const { kid, selected, experience: chosenExperience } = selection;
  const queryClient = useQueryClient();
  const apple = useAppleSubscription();
  const { requireParentalGate } = useParentalGate();

  const experience = chosenExperience ?? 'read';
  const plan = selection.plan ?? recommendedPlan(selected.length);

  const [chosenPeriod, setPeriod] = useState<AccessPeriod>(
    selection.accessPeriod,
  );
  // Pay Upfront is the default for every period (12 months included)
  const [chosenBilling, setBilling] = useState<BillingOption | null>(
    'upfront',
  );
  const [method, setMethod] = useState<'stripe' | null>('stripe');
  const [paying, setPaying] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // Downgrade confirmed: when it starts
  const [scheduled, setScheduled] = useState<string | null>(null);

  const changing = selection.flow === 'change';
  const downgrade = changing && selection.downgrade;
  const { addBooks } = useAddBooks();
  // Other learners upgraded along with this one
  const [others, setOthers] = useState<string[]>([]);
  const { data: kids = [] } = useQuery({
    queryKey: ['guardian-kids'],
    queryFn: fetchKids,
    enabled: changing,
  });
  const learner = kids.find((k) => k._id === kid?._id);
  const learnerPaid =
    !!learner && learnerPlanState(learner.subscription) === 'change';

  const { data: billingOptions } = useQuery({
    queryKey: ['billing-options'],
    queryFn: fetchBillingOptions,
  });
  const upfrontEnabled = billingOptions?.upfrontEnabled ?? false;
  const paymentSkipped = !!billingOptions?.paymentSkipped;
  // The App Store takes payment on iOS, unless a local backend skips it
  const appleIap = IS_APPLE_IAP && !paymentSkipped;
  const periods: AccessPeriod[] = appleIap ? ['30_days'] : PERIODS;
  const period = periods.includes(chosenPeriod) ? chosenPeriod : '30_days';
  // 30 days is always billed in full. Longer periods fall back to monthly
  // when upfront payment is switched off on the backend.
  const billing: BillingOption | null =
    period === '30_days'
      ? 'upfront'
      : chosenBilling && billingAllowed(period, chosenBilling, upfrontEnabled)
        ? chosenBilling
        : 'monthly';

  if (!kid) return <Redirect href="/guardian/GetStarted" />;

  // Learners on the same running plan, with their own Stripe subscription
  const eligible =
    changing && !downgrade && learnerPaid && !appleIap
      ? kids.filter(
          (k) =>
            k._id !== kid._id &&
            learnerPlanState(k.subscription) === 'change' &&
            k.subscription.plan === learner!.subscription.plan &&
            k.subscription.provider !== 'apple' &&
            (paymentSkipped || !!k.subscription.stripeSubscriptionId),
        )
      : [];
  const added = eligible.filter((k) => others.includes(k._id));
  const learners = 1 + added.length;
  const toggleOther = (id: string) =>
    setOthers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const startsOn = learner?.subscription.currentPeriodEnd;
  const bookCount = changing ? planSize(plan) : selected.length;

  const allowed = (b: BillingOption) =>
    billingAllowed(period, b, upfrontEnabled);
  const choosePeriod = (p: AccessPeriod) => {
    setPeriod(p);
    // Default back to Pay Upfront for the new period
    setBilling('upfront');
  };

  const months = PERIOD_MONTHS[period];
  const perMonth = monthlyPrice(experience, plan, period);
  const upfront = upfrontPrice(experience, plan, period);
  const summary = billing
    ? billingSummary(experience, plan, period, billing)
    : null;
  const ready = !!billing && allowed(billing) && (appleIap || !!method);

  // On iOS Apple shows its own (localised) price for the plan
  const applePrice = appleIap ? apple.getPlanDisplayPrice(plan) : undefined;
  const price = (n: number) => applePrice ?? formatGBP(n);

  // How often the subscription bills; every option renews until cancelled
  const every =
    billing === 'monthly'
      ? 'month'
      : period === '30_days'
        ? '30 days'
        : `${months} months`;
  const paymentOption = !billing
    ? '-'
    : billing === 'monthly'
      ? 'Monthly Installments'
      : `Recurring every ${every}`;

  const paid = () => {
    queryClient.invalidateQueries({ queryKey: ['subscription'] });
    queryClient.invalidateQueries({ queryKey: ['guardian-kids'] });
    queryClient.invalidateQueries({ queryKey: ['billing-history'] });
    queryClient.invalidateQueries({ queryKey: ['library'] });
    queryClient.invalidateQueries({ queryKey: ['guardian'] });
    setDone(true);
  };

  const pay = async () => {
    if (!ready || !billing || paying) return;
    setPaying(true);
    try {
      if (appleIap) {
        await apple.purchase(kid._id, plan);
        paid();
        return;
      }
      // Assigned books the parent removed are unassigned first, so the
      // downgrade can drop them
      if (downgrade && selection.assignedKept) {
        await saveAssignments(kid._id, selection.assignedKept);
        queryClient.invalidateQueries({ queryKey: ['library', kid._id] });
      }
      const result = await createCheckoutSession(kid._id, plan, {
        experience,
        accessPeriod: period,
        billing,
        ...(downgrade && selection.keep && { keepSeriesIds: selection.keep }),
        ...(added.length && { otherKidIds: added.map((k) => k._id) }),
      });
      if (result.scheduled) {
        queryClient.invalidateQueries({ queryKey: ['guardian-kids'] });
        queryClient.invalidateQueries({ queryKey: ['library', kid._id] });
        setScheduled(result.effectiveAt);
      } else if (result.upgraded) paid();
      else if (result.url) setCheckoutUrl(result.url);
    } catch (e: any) {
      if (appleIap && isPurchaseCancelled(e)) {
        showToast('info', 'Purchase cancelled. No charges were made.');
      } else {
        Alert.alert(
          'Payment Error',
          e?.response?.data?.message ??
            e?.message ??
            'Something went wrong. Please try again.',
        );
      }
    } finally {
      setPaying(false);
    }
  };

  const finish = (href: string) => {
    setDone(false);
    selection.resetAll();
    router.dismissAll();
    router.replace(href as never);
  };

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Check Out"
          subtitle="Just one step to go! Review your selected plan before checkout."
        />
        {!changing && <Steps current={2} />}

        <View className="mt-8">
          <LearnerSummary
            label="Subscription For"
            name={kid.name}
            onEdit={() => router.back()}
          />
        </View>

        <View className="bg-white rounded-[24px] px-4 py-5 mt-6">
          <Text className="text-[18px] font-sansSemiBold text-dark pb-4 border-b border-b-[#EDEDED]">
            Plan Summary
          </Text>

          <SectionTitle text="1. Choose Your Reading Plan" />
          <View className="gap-4">
            {periods.map((p) => (
              <Option
                key={p}
                active={period === p}
                onPress={() => choosePeriod(p)}
                badge={p === '12_months' ? 'BEST VALUE' : undefined}
              >
                <Text className="text-[16px] font-sans text-dark">
                  {PERIOD_LABEL[p]}
                </Text>
                <Text className="text-[18px] font-sansSemiBold text-dark mt-2">
                  {price(monthlyPrice(experience, plan, p))}
                  {p !== '30_days' && (
                    <Text className="text-[14px] font-sans text-[#474348]">
                      {' '}
                      /mo
                    </Text>
                  )}
                </Text>
              </Option>
            ))}
          </View>

          <SectionTitle text="2. How Would You Like to Pay?" />
          <View className="gap-4">
            <Option
              active={billing === 'monthly'}
              disabled={!allowed('monthly')}
              onPress={() => setBilling('monthly')}
            >
              <Text className="text-[16px] font-sansMedium text-dark">
                Pay Monthly
              </Text>
              <Text className="text-[14px] font-sans text-[#474348] mt-2">
                {period === '30_days'
                  ? 'Available on the 12-month plan'
                  : `${formatGBP(perMonth)} per month for ${months} months`}
              </Text>
              <Tag text="Spread your payments" />
            </Option>
            {allowed('upfront') && (
              <Option
                active={billing === 'upfront'}
                onPress={() => setBilling('upfront')}
              >
                <Text className="text-[16px] font-sansMedium text-dark">
                  Pay Upfront
                </Text>
                <Text className="text-[14px] font-sans text-[#474348] mt-2">
                  {price(upfront)} every{' '}
                  {period === '30_days' ? '30 days' : `${months} months`},
                  renews until you cancel
                </Text>
                {period !== '30_days' && summary && (
                  <Tag text={`Save ${formatGBP(summary.upfrontSaving)}`} />
                )}
              </Option>
            )}
          </View>

          {!appleIap && !downgrade && (
            <>
              <SectionTitle text="3. Choose Your Payment Method" />
              <Option
                active={method === 'stripe'}
                onPress={() => setMethod('stripe')}
              >
                <View className="flex-row items-center gap-3">
                  <Text className="text-[16px] font-sans text-dark">
                    Pay Via Stripe
                  </Text>
                  <StripeBadge />
                </View>
              </Option>
            </>
          )}

          {changing && !downgrade && (
            <>
              <SectionTitle
                text={`${appleIap ? '3' : '4'}. Learner (s)`}
              />
              <View className="flex-row flex-wrap gap-2">
                <View className="bg-[#221D23] rounded-[8px] px-2 py-1.5">
                  <Text className="text-[16px] font-sansMedium text-white">
                    {kid.name.split(' ')[0]}
                  </Text>
                </View>
                {added.map((k) => (
                  <Pressable
                    key={k._id}
                    onPress={() => toggleOther(k._id)}
                    className="flex-row items-center gap-2 bg-[#F7FAFF] border border-[#1671D9] rounded-[8px] px-2 py-1.5"
                  >
                    <Text className="text-[16px] font-sansMedium text-[#1671D9]">
                      {k.name.split(' ')[0]}
                    </Text>
                    <Feather name="x" size={16} color="#474348" />
                  </Pressable>
                ))}
              </View>
              {eligible.length > 0 && learner && (
                <>
                  <Text className="text-[16px] font-sansMedium text-dark mt-6">
                    Upgrade Other Learners in{' '}
                    {PLAN_DETAILS[learner.subscription.plan].name}
                  </Text>
                  <Text className="text-[14px] font-sansItalic text-[#474348] leading-[21px] mt-2">
                    Select any learners you&apos;d like to upgrade to{' '}
                    {planName(experience, plan)} too.
                  </Text>
                  <View className="flex-row flex-wrap gap-2 mt-4">
                    {eligible
                      .filter((k) => !others.includes(k._id))
                      .map((k) => (
                        <Pressable
                          key={k._id}
                          onPress={() => toggleOther(k._id)}
                          className="flex-row items-center gap-2 bg-white border border-[#EDEDED] rounded-[8px] px-2 py-1.5"
                        >
                          <Text className="text-[16px] font-sansMedium text-dark">
                            {k.name.split(' ')[0]}
                          </Text>
                          <Feather name="plus" size={16} color="#221D23" />
                        </Pressable>
                      ))}
                  </View>
                </>
              )}
            </>
          )}
        </View>

        <DarkPanel title="Your Billing Summary">
          <Text className="text-[12px] font-sansSemiBold text-[#3F9243]">
            {EXPERIENCE_LABEL[experience].toUpperCase()}
          </Text>
          <Text className="text-[20px] font-sansSemiBold text-dark mt-1">
            {planName(experience, plan)}
          </Text>
          <Text className="text-[12px] font-sans text-dark mt-1 mb-4">
            {bookCount} book{bookCount === 1 ? '' : 's'}{' '}
            {changing ? 'included' : 'selected'}
          </Text>
          <SummaryRow label="Access Period" value={PERIOD_LABEL[period]} />
          <SummaryRow label="Payment Option" value={paymentOption} />
          {/* Instalments: the rest of the term. Paid in full: when it renews */}
          {summary && billing === 'monthly' ? (
            <SummaryRow
              label="Remaining Payments"
              value={`${summary.remainingPayments} x ${formatGBP(summary.perPayment)}`}
            />
          ) : (
            <SummaryRow
              label="Renews"
              value={
                summary ? `${price(summary.perPayment)} every ${every}` : '-'
              }
            />
          )}
          <SummaryRow
            label="Full Contract Value"
            value={summary ? price(summary.contractValue) : '-'}
          />
          {learners > 1 && (
            <SummaryRow label="Learners" value={String(learners)} />
          )}
          {downgrade ? (
            <>
              <SummaryRow label="Starts On" value={formatDate(startsOn)} />
              <SummaryRow label="Due Today" value={formatGBP(0)} bold />
            </>
          ) : (
            <SummaryRow
              label="Total"
              value={summary ? price(summary.dueToday * learners) : '-'}
              bold
            />
          )}
          <Button
            text={downgrade ? 'CONFIRM' : 'COMPLETE PAYMENT'}
            className="mt-4"
            disabled={!ready}
            loading={paying}
            onPress={() => requireParentalGate(pay)}
          />
          {paymentSkipped && (
            <Text className="text-[12px] font-sansMedium text-[#C61DC6] text-center mt-3">
              Test mode: payment is skipped (local backend)
            </Text>
          )}
          <Text className="text-[12px] font-sansItalic text-[#474348] leading-[18px] mt-4">
            {downgrade
              ? `${kid.name} keeps their current plan until ${formatDate(startsOn)}. The new plan starts then, with the books you kept, and is charged from that date.${selection.assignedKept ? ' Assigned books you removed are unassigned when you confirm.' : ''}`
              : changing
                ? `The new plan starts immediately${learnerPaid ? ', and the difference for the rest of this billing period is charged today (prorated)' : ''}. You can then choose books for the new places in the plan.`
                : "The learner's reading plan is activated immediately upon checkout. You can assign the selected books directly to the learner, allowing them to start reading, listening, and learning straight away."}
          </Text>
        </DarkPanel>
      </View>

      <StripeCheckoutModal
        url={checkoutUrl}
        onClose={() => setCheckoutUrl(null)}
        onSuccess={() => {
          setCheckoutUrl(null);
          paid();
        }}
        onCancel={() => {
          setCheckoutUrl(null);
          showToast('info', 'Payment cancelled. No charges were made.');
        }}
      />

      <Modal isVisible={done}>
        <View className="bg-[#FAFDFF] rounded-[24px] border-b-[3px] border-b-[#3F9243] px-5 py-6 items-center">
          <View className="w-16 h-16 rounded-full bg-[#DBEFDC] items-center justify-center">
            <View className="w-8 h-8 rounded-full bg-[#099137] items-center justify-center">
              <Feather name="check" size={18} color="#FFFFFF" />
            </View>
          </View>
          <Text className="text-[20px] font-sansSemiBold text-dark text-center mt-6">
            Subscription Successful
          </Text>
          <Text className="text-[14px] font-sans text-dark text-center leading-[22px] mt-3">
            {changing
              ? `Your payment has been confirmed, and ${kid.name}'s ${planName(experience, plan)} plan is now active. Choose books for the new places in their plan now, or later from their library.`
              : `Your payment has been confirmed, and your plan is now active. ${kid.name} is ready to begin their learning journey. You can now assign books, track their progress, access your plan's features, and manage your subscription from their profile.`}
          </Text>
          {changing ? (
            <Button
              className="w-full mt-6"
              text="CHOOSE BOOKS"
              onPress={() => {
                const learnerKid = kid;
                // The draft stays (a new journey replaces it): clearing it
                // here would redirect this screen while it closes
                setDone(false);
                router.dismissAll();
                addBooks(learnerKid);
              }}
            />
          ) : (
            <Button
              className="w-full mt-6"
              text="ASSIGN BOOKS"
              onPress={() => finish(`/(tabs)/learners?kid=${kid._id}`)}
            />
          )}
          <OutlineButton
            text="MAYBE LATER"
            className="w-full mt-4"
            onPress={() => finish('/(tabs)')}
          />
        </View>
      </Modal>
      {/* Downgrade confirmed (assets/todo/Subscription/Component 53.png) */}
      <Modal isVisible={!!scheduled}>
        <View className="bg-[#FAFDFF] rounded-[24px] border-b-[3px] border-b-[#3F9243] px-5 py-6 items-center">
          <View className="w-16 h-16 rounded-full bg-[#DBEFDC] items-center justify-center">
            <View className="w-8 h-8 rounded-full bg-[#099137] items-center justify-center">
              <Feather name="check" size={18} color="#FFFFFF" />
            </View>
          </View>
          <Text className="text-[20px] font-sansSemiBold text-dark text-center mt-6">
            Plan Change Confirmed
          </Text>
          <Text className="text-[14px] font-sans text-dark text-center leading-[22px] mt-3">
            {`${kid.name} keeps their current plan until ${formatDate(scheduled)}. After that, ${planName(experience, plan)} starts with the books you kept.`}
          </Text>
          <OutlineButton
            text="CLOSE"
            className="w-full mt-6"
            onPress={() => {
              setScheduled(null);
              router.dismissTo({
                pathname: '/guardian/Subscription',
                params: { kidId: kid._id },
              });
            }}
          />
        </View>
      </Modal>
    </Container>
  );
};

export default Checkout;
