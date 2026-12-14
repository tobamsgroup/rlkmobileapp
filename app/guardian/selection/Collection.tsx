import { fetchRecommendations, Interest } from '@/actions/library';
import Button from '@/components/Button';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCard,
  BookGrid,
  cardWidth,
  CollectionBar,
  GREEN,
  MoreBooksTile,
  OutlineButton,
  PageTitle,
  Radio,
  Sheet,
  ViewLessButton,
} from '@/components/Selection';
import { PLAN_DETAILS } from '@/constants/subscription';
import {
  COLLECTION_PLANS,
  PaidPlan,
  planSize,
  recommendedPlan,
  useSelection,
} from '@/context/SelectionContext';
import { showToast } from '@/utils/toast';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { twMerge } from 'tailwind-merge';

// Build My Collection (assets/todo/BrowseAndSelect/Mobile Track-1..5, 7).

// Cards shown before "+N more books"
const PREVIEW = 5;

// Learning series title -> interest, to recommend books like the ones picked
const SERIES_INTEREST: Record<string, Interest> = {
  'Think AI': 'ai',
  'Think Leadership': 'leadership',
  'Think Sustainability': 'sustainability',
  'Think Strategy': 'strategy',
  'Think Entrepreneurship': 'entrepreneurship',
  'Think Finance': 'finance',
};

const PlanSheet = ({
  open,
  onClose,
  plan,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  plan: PaidPlan;
  onSave: (plan: PaidPlan) => void;
}) => {
  const [value, setValue] = useState(plan);
  useEffect(() => {
    if (open) setValue(plan);
  }, [open, plan]);

  return (
    <Sheet open={open} onClose={onClose}>
      <Text className="text-[18px] font-sansSemiBold text-dark">
        Your Reading Plan
      </Text>
      <Text className="text-[14px] font-sans text-[#474348] leading-[21px] mt-3 mb-5">
        Choose the plan you&apos;d like to build your collection for
      </Text>
      <View className="gap-2">
        {COLLECTION_PLANS.map((p) => {
          const active = value === p;
          return (
            <Pressable
              key={p}
              onPress={() => setValue(p)}
              className={twMerge(
                'flex-row items-center gap-3 rounded-[8px] border px-5 py-4',
                active
                  ? 'bg-[#F1F9F1] border-[#3F9243]'
                  : 'bg-white border-[#EDEDED]',
              )}
            >
              <Radio checked={active} />
              <Text className="flex-1 text-[16px] font-sansMedium text-dark">
                {PLAN_DETAILS[p].name}
              </Text>
              <Text className="text-[16px] font-sans text-[#474348]">
                {planSize(p)} Books
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        text="UPDATE PLAN"
        className="mt-6"
        onPress={() => {
          onSave(value);
          onClose();
        }}
      />
      <OutlineButton
        text="CANCEL"
        onPress={onClose}
        className="mt-4"
        borderColor="#221D23"
      />
    </Sheet>
  );
};

const Collection = () => {
  const {
    flow,
    selected,
    setSelected,
    removeBook,
    plan: chosenPlan,
    planChosen,
    setPlan,
    experience,
  } = useSelection();
  const [planOpen, setPlanOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [recommending, setRecommending] = useState(false);

  // Until the parent picks one, the plan follows the number of books
  const plan: PaidPlan =
    planChosen && chosenPlan ? chosenPlan : recommendedPlan(selected.length);
  const size = planSize(plan);
  const name = PLAN_DETAILS[plan].name;
  const count = selected.length;
  const missing = size - count;
  const complete = missing === 0;
  const isFull = plan === 'library_pass';

  const message = complete
    ? `Your ${name} collection is complete! You're ready to continue to the next step.`
    : missing > 0
      ? `${name} includes ${size} books. Add ${missing === 1 ? 'one more book' : `${missing} more books`} to complete your collection, or let RLKids recommend ${missing === 1 ? 'one' : 'some'}.`
      : `${name} includes ${size} books. Remove ${-missing === 1 ? 'one book' : `${-missing} books`} or choose a bigger plan.`;

  const getRecommendations = async () => {
    if (missing <= 0 || recommending) return;
    setRecommending(true);
    try {
      // Books like the ones already picked; AI when nothing is picked yet
      const interests = [
        ...new Set(
          selected.map((b) => SERIES_INTEREST[b.book?.title]).filter(Boolean),
        ),
      ].slice(0, 3) as Interest[];
      const books = await fetchRecommendations({
        interests: interests.length ? interests : ['ai'],
        count: Math.min(54, count + missing),
      });
      const have = new Set(selected.map((b) => b._id));
      const extra = books.filter((b) => !have.has(b._id)).slice(0, missing);
      setSelected([...selected, ...extra]);
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not get recommendations',
      );
    }
    setRecommending(false);
  };

  const onContinue = () => {
    setPlan(plan, planChosen);
    // Choose for Me already asked for the learning experience
    if (flow === 'choose' && experience) {
      router.back();
      return;
    }
    router.push('/guardian/selection/LearningPlan');
  };

  const width = cardWidth();
  const collapsed = !expanded && count > PREVIEW + 1;
  const shown = collapsed ? selected.slice(0, PREVIEW) : selected;

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: '#F7FAF7' }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32 }}
      >
        <TopBackButton className="mt-5" />
        <PageTitle
          title="Build My Collection"
          subtitle="Review your selected books and find a plan that’s right for your child."
        />

        <View className="bg-[#DBEFDC] border border-[#C3E4C5] rounded-[16px] p-4 mt-8">
          <Text className="text-[18px] font-sansSemiBold text-dark">
            Your Reading Plan
          </Text>
          <Pressable
            onPress={() => setPlanOpen(true)}
            className="self-start flex-row items-center gap-2 bg-white border border-[#3F9243] rounded-full px-3 py-1.5 mt-3"
          >
            <Feather name="edit-2" size={14} color={GREEN} />
            <Text className="text-[14px] font-sansMedium text-[#3F9243]">
              Change Plan
            </Text>
          </Pressable>

          <View className="bg-[#FAFDFF] border border-[#EAECED] rounded-[12px] p-3 mt-4">
            <View className="flex-row items-center gap-4">
              <Text className="text-[20px] font-sansSemiBold text-dark">
                {name}
              </Text>
              {(isFull || !planChosen) && (
                <View className="bg-[#DBEFDC] rounded-full px-3 py-1.5">
                  <Text className="text-[14px] font-sansMedium text-[#3F9243]">
                    {isFull ? 'Full Access' : 'Recommended'}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-[18px] font-sansSemiBold text-dark mt-4">
              {count} of {size} Books
            </Text>
            <View className="h-[10px] rounded-full bg-[#EDEDED] mt-3 overflow-hidden">
              <View
                style={{ width: `${Math.min(100, (count / size) * 100)}%` }}
                className="h-full rounded-full bg-[#4CAF50]"
              />
            </View>
            <View className="bg-[#E3EEFA] rounded-[12px] p-3 mt-3">
              <Text className="text-[14px] font-sans text-dark leading-[21px]">
                {message}
              </Text>
            </View>
          </View>

          {missing > 0 && (
            <>
              <Button
                className="mt-6"
                loading={recommending}
                onPress={getRecommendations}
              >
                <View className="flex-row items-center gap-2">
                  <Feather name="star" size={16} color="#FFFFFF" />
                  <Text className="text-[16px] font-sansMedium text-white">
                    GET RECOMMENDATIONS
                  </Text>
                </View>
              </Button>
              <OutlineButton
                text="ADD MORE BOOKS"
                color={GREEN}
                borderColor={GREEN}
                className="mt-4"
                icon={<Feather name="plus" size={18} color={GREEN} />}
                onPress={() =>
                  flow === 'browse'
                    ? router.back()
                    : router.push('/guardian/selection/Catalogue')
                }
              />
            </>
          )}
        </View>

        <Text className="text-[18px] font-sansSemiBold text-dark mt-8 mb-6">
          Selected Books ({count})
        </Text>
        <BookGrid>
          {shown.map((b) => (
            <BookCard
              key={b._id}
              book={b}
              width={width}
              action="remove"
              onAction={() => removeBook(b._id)}
            />
          ))}
          {collapsed && (
            <MoreBooksTile
              width={width}
              hidden={count - PREVIEW}
              total={count}
              onPress={() => setExpanded(true)}
            />
          )}
        </BookGrid>
        {expanded && count > PREVIEW + 1 && (
          <View className="border-t border-t-[#EDEDED] mt-6 pt-4">
            <ViewLessButton onPress={() => setExpanded(false)} />
          </View>
        )}
      </ScrollView>
      <CollectionBar
        title="My Selection"
        subtitle={`${name} Plan`}
        buttonText="CONTINUE"
        disabled={!complete}
        onPress={onContinue}
      />
      <PlanSheet
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        plan={plan}
        onSave={(p) => setPlan(p, true)}
      />
    </SafeAreaView>
  );
};

export default Collection;
