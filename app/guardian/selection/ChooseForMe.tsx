import {
  booksForInterests,
  fetchCatalogue,
  fetchRecommendations,
  Interest,
} from '@/actions/library';
import Button from '@/components/Button';
import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import {
  Check,
  OutlineButton,
  PageTitle,
  Radio,
  Steps,
} from '@/components/Selection';
import { planName } from '@/constants/pricing';
import { PLAN_DETAILS } from '@/constants/subscription';
import {
  COLLECTION_PLANS,
  LearningExperience,
  PaidPlan,
  planSize,
  useSelection,
} from '@/context/SelectionContext';
import { showToast } from '@/utils/toast';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { twMerge } from 'tailwind-merge';

// Choose for Me, step 1: Learner's Interest (assets/todo/CHOOSE).
// Coming from View Plans, the plan and learning experience are already
// chosen, so only the topics are asked.

const MAX_INTERESTS = 3;

const INTERESTS: { value: Interest; label: string }[] = [
  { value: 'ai', label: 'AI' },
  { value: 'leadership', label: 'Leadership' },
  { value: 'sustainability', label: 'Sustainability' },
  { value: 'strategy', label: 'Strategy' },
  { value: 'entrepreneurship', label: 'Entrepreneurship' },
  { value: 'finance', label: 'Finance' },
];

const EXPERIENCES: {
  value: LearningExperience;
  title: string;
  desc: string;
}[] = [
  {
    value: 'read',
    title: 'Read Only',
    desc: 'Digital books, comfortable reading and simple progress tracking.',
  },
  {
    value: 'read_play',
    title: 'Read + Play & Learn',
    desc: 'Everything in Read Only, plus videos, quizzes, missions and personalised feedback.',
  },
];

const optionClass = (active: boolean) =>
  twMerge(
    'rounded-[8px] border',
    active ? 'bg-[#F1F9F1] border-[#3F9243]' : 'bg-[#FAFDFF] border-[#D3D2D3]',
  );

const SectionTitle = ({ text }: { text: string }) => (
  <Text className="text-[18px] font-sansSemiBold text-[#3F9243] mx-1">
    {text}
  </Text>
);

const ChooseForMe = () => {
  const selection = useSelection();
  // Plan and experience chosen in View Plans
  const fixedPlan =
    selection.planChosen && selection.plan && selection.experience
      ? { plan: selection.plan, experience: selection.experience }
      : null;
  const [interests, setInterests] = useState<Interest[]>(selection.interests);
  const [experience, setExperience] = useState<LearningExperience | null>(
    selection.experience,
  );
  const [pickedPlan, setPlan] = useState<PaidPlan | null>(
    selection.planChosen ? selection.plan : null,
  );

  // A package can't hold more books than the chosen topics have: AI alone
  // (6 books) allows up to the 6-book package. Counts come from the catalogue.
  const { data: catalogue } = useQuery({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
    staleTime: 5 * 60 * 1000,
  });
  const available = catalogue
    ? booksForInterests(catalogue.filters, interests)
    : 0;
  const fits = (p: PaidPlan) => planSize(p) <= available;
  // A package picked earlier drops out if the topics no longer fill it.
  // A plan from View Plans stays; recommendations top it up from other
  // series when the topics have fewer books.
  const plan =
    fixedPlan?.plan ?? (pickedPlan && fits(pickedPlan) ? pickedPlan : null);
  const [loading, setLoading] = useState(false);

  const toggleInterest = (value: Interest) =>
    setInterests((prev) => {
      if (prev.includes(value)) return prev.filter((v) => v !== value);
      if (prev.length >= MAX_INTERESTS) {
        showToast('info', `Choose up to ${MAX_INTERESTS} topics`);
        return prev;
      }
      return [...prev, value];
    });

  const ready = interests.length > 0 && !!experience && !!plan;

  const next = async () => {
    if (!ready || loading || !plan || !experience) return;
    setLoading(true);
    try {
      const books = await fetchRecommendations({
        interests,
        count: planSize(plan),
      });
      selection.setInterests(interests);
      if (!fixedPlan) selection.setExperience(experience);
      selection.setPlan(plan, true);
      selection.setSelected(books);
      selection.push('/guardian/selection/Basket');
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not get recommendations',
      );
    }
    setLoading(false);
  };

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Learner’s Interest"
          subtitle="Tell us about the child and we'll recommend a ready-made collection."
        />
        <Steps current={1} />

        <View className="bg-white rounded-[24px] px-4 py-6 mt-8">
          <SectionTitle text="1. Learning Interest" />
          <Text className="text-[16px] font-sans text-dark leading-[24px] mt-5 mb-5">
            Select up to three key topics your child loves to explore.
          </Text>
          <View className="gap-4">
            {INTERESTS.map((i) => {
              const active = interests.includes(i.value);
              return (
                <Pressable
                  key={i.value}
                  onPress={() => toggleInterest(i.value)}
                  className={twMerge(
                    optionClass(active),
                    'flex-row items-center gap-4 px-3 py-4',
                  )}
                >
                  <Check checked={active} size={24} borderColor="#474348" />
                  <Text className="text-[16px] font-sansMedium text-dark">
                    {i.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {fixedPlan ? (
            <Text className="text-[14px] font-sans text-[#474348] leading-[21px] mt-5">
              {`Your ${planName(fixedPlan.experience, fixedPlan.plan)} plan includes ${planSize(fixedPlan.plan)} books.`}
              {!!interests.length &&
              catalogue &&
              available < planSize(fixedPlan.plan)
                ? ` Your topics have ${available}, so we'll add ${planSize(fixedPlan.plan) - available} more from other series.`
                : ''}
            </Text>
          ) : (
            <>
              <Text className="text-[16px] font-sans text-dark leading-[24px] mt-8 mb-5">
                Which Learning Experience Would You Prefer For Your Child?
              </Text>
              <View className="gap-4">
                {EXPERIENCES.map((e) => {
                  const active = experience === e.value;
                  return (
                    <Pressable
                      key={e.value}
                      onPress={() => setExperience(e.value)}
                      className={twMerge(
                        optionClass(active),
                        'flex-row gap-3 px-3 py-4',
                      )}
                    >
                      <Radio checked={active} />
                      <View className="flex-1">
                        <Text className="text-[16px] font-sansMedium text-dark">
                          {e.title}
                        </Text>
                        <Text className="text-[14px] font-sans text-[#474348] leading-[21px] mt-2">
                          {e.desc}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <View className="mt-8">
                <SectionTitle text="2. Number of Books" />
              </View>
              <Text className="text-[16px] font-sans text-dark leading-[24px] mt-5 mb-5">
                Choose a package size that fits the Learner&apos;s goals.
              </Text>
              <Text className="text-[14px] font-sans text-[#474348] leading-[21px] -mt-2 mb-5">
                {!interests.length
                  ? 'Pick at least one topic to see the packages available.'
                  : !catalogue
                    ? 'Checking the books in your topics…'
                    : `Your topics have ${available} book${available === 1 ? '' : 's'}, so packages of up to ${available} books are available.`}
              </Text>
              <View className="gap-4">
                {COLLECTION_PLANS.map((p) => {
                  const active = plan === p;
                  const disabled = !fits(p);
                  return (
                    <Pressable
                      key={p}
                      disabled={disabled}
                      onPress={() => setPlan(p)}
                      className={twMerge(
                        optionClass(active),
                        'flex-row items-center gap-3 px-3 py-3.5',
                        disabled && 'opacity-40',
                      )}
                    >
                      <Radio checked={active} />
                      <Text className="text-[16px] font-sansMedium text-dark">
                        {planSize(p)} books
                      </Text>
                      <Text className="text-[14px] font-sans text-[#474348]">
                        • {PLAN_DETAILS[p].name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </View>

        <View className="flex-row gap-4 mt-8">
          <OutlineButton
            text="Back"
            onPress={() => router.back()}
            className="flex-1"
            borderColor="#FFFFFF"
          />
          <Button
            text="NEXT"
            className="flex-1"
            disabled={!ready}
            loading={loading}
            onPress={next}
          />
        </View>
      </View>
    </Container>
  );
};

export default ChooseForMe;
