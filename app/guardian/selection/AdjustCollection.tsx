import { fetchLibrary } from '@/actions/library';
import Skeleton from '@/components/Skeleton';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCard,
  BookGrid,
  cardWidth,
  Check,
  CollectionBar,
  GREEN,
  PageTitle,
} from '@/components/Selection';
import { PLAN_DETAILS } from '@/constants/subscription';
import { planSize, useSelection } from '@/context/SelectionContext';
import { scaleWidth } from '@/utils/scale';
import { showToast } from '@/utils/toast';
import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Adjust Your Book Collection: switching a learner to a plan with fewer
// books (assets/todo/Subscription/Downgrade Build Collection - CTA
// Active*.png, ANNOTATION*.png). The parent selects the books to keep, up
// to the new plan's total; promo books count towards it. Assigned books
// start selected; a sticker shows each book's assigned status, and an
// assigned book the parent removes is unassigned when the change is
// confirmed (CONFIRM at checkout). CONTINUE goes on to checkout, where the
// change is confirmed for the end of the billing period.

const AdjustCollection = () => {
  const { kid, plan, keep: savedKeep, setKeep, push } = useSelection();

  const { data: library, isLoading } = useQuery({
    queryKey: ['library', kid?._id],
    queryFn: () => fetchLibrary(kid!._id, {}),
    enabled: !!kid,
  });

  const books = useMemo(() => library?.books ?? [], [library]);
  const assigned = useMemo(
    () => new Set(books.filter((b) => b.assigned).map((b) => b._id)),
    [books],
  );
  // Books picked to keep. Until the parent changes anything: the books
  // kept last time, or else the assigned ones.
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const keep = useMemo(
    () => picked ?? new Set(savedKeep ?? assigned),
    [picked, savedKeep, assigned],
  );
  const first = kid?.name.split(' ')[0] ?? '';

  if (!kid || !plan) return <Redirect href="/guardian/Subscription" />;

  const name = PLAN_DETAILS[plan].name;
  const size = planSize(plan);
  const promo = library?.promoCount ?? 0;
  // Places for the learner's own books
  const room = Math.max(0, size - promo);
  const count = keep.size + promo;
  const full = keep.size >= room;
  const complete = keep.size === Math.min(room, books.length);
  const over = keep.size > room;

  const unassigning = [...assigned].filter((id) => !keep.has(id));
  const message = over
    ? `${name} includes ${size} books. Remove ${keep.size - room === 1 ? 'one more book' : `${keep.size - room} more books`} to continue.`
    : complete
      ? `Your ${name} collection is complete! You're ready to continue to the next step.`
      : `${name} includes ${size} books${promo ? `, including ${promo} free promo book${promo === 1 ? '' : 's'}` : ''}. Select ${room - keep.size === 1 ? 'one more book' : `${room - keep.size} more books`} to keep.`;

  const toggle = (id: string) => {
    const next = new Set(keep);
    if (next.has(id)) {
      next.delete(id);
      if (assigned.has(id)) {
        showToast(
          'info',
          `This book will be unassigned from ${first} when you confirm the change.`,
        );
      }
    } else if (!full) next.add(id);
    else {
      showToast('info', `${name} is full. Remove a book to keep this one.`);
      return;
    }
    setPicked(next);
  };

  const allSelected = books.length > 0 && full;
  const toggleAll = () => {
    if (allSelected) {
      setPicked(new Set());
      return;
    }
    // Assigned books first
    const next = new Set(keep);
    const order = [
      ...books.filter((b) => assigned.has(b._id)),
      ...books.filter((b) => !assigned.has(b._id)),
    ];
    for (const b of order) {
      if (next.size >= room) break;
      next.add(b._id);
    }
    setPicked(next);
  };

  const onContinue = () => {
    setKeep(
      [...keep],
      unassigning.length ? [...assigned].filter((id) => keep.has(id)) : null,
    );
    push('/guardian/selection/Checkout');
  };

  const width = cardWidth();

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
          title="Adjust Your Book Collection"
          subtitle="Review your current book collection and remove books to fit your selected plan."
        />

        <View className="bg-[#DBEFDC] border border-[#C3E4C5] rounded-[16px] p-4 mt-8">
          <Text className="text-[18px] font-sansSemiBold text-dark">
            Your Reading Plan
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="self-start flex-row items-center gap-2 bg-white border border-[#3F9243] rounded-full px-3 py-1.5 mt-3"
          >
            <Feather name="edit-2" size={14} color={GREEN} />
            <Text className="text-[14px] font-sansMedium text-[#3F9243]">
              Change Plan
            </Text>
          </Pressable>

          <View className="bg-[#FAFDFF] border border-[#EAECED] rounded-[12px] p-3 mt-4">
            <Text className="text-[20px] font-sansSemiBold text-dark">
              {name}
            </Text>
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
        </View>

        <Text className="text-[18px] font-sansSemiBold text-dark mt-8">
          Books ({books.length})
        </Text>
        {books.length > 0 && (
          <Pressable
            onPress={toggleAll}
            className="self-start flex-row items-center gap-2 bg-[#0F2310] rounded-[8px] px-3 h-11 mt-5"
          >
            <Check checked={allSelected} borderColor="#FFFFFF" />
            <Text className="text-[14px] font-sansMedium text-white">
              Select All
            </Text>
          </Pressable>
        )}

        {full && !over && books.length > room && (
          <View className="bg-[#FFF2AA] border border-[#F5D94A] rounded-[16px] px-4 py-4 mt-6">
            <Text className="text-[16px] font-sans text-dark leading-[26px]">
              You&apos;ve reached the maximum number of books you can remove
              for your selected plan.
            </Text>
          </View>
        )}

        <View className="mt-6">
          {isLoading ? (
            <View className="flex-row flex-wrap gap-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton
                  key={i}
                  style={{ width, height: scaleWidth(270), borderRadius: 16 }}
                />
              ))}
            </View>
          ) : (
            <BookGrid>
              {books.map((b) => {
                const kept = keep.has(b._id);
                return (
                  <BookCard
                    key={b._id}
                    book={b}
                    width={width}
                    action="keep"
                    selected={kept}
                    // Greyed only once the plan is full, as in the design
                    disabled={!kept && full}
                    onAction={() => toggle(b._id)}
                    sticker={
                      !assigned.has(b._id)
                        ? { label: 'Not Assigned', tone: 'unassigned' }
                        : kept
                          ? { label: 'Assigned', tone: 'assigned' }
                          : { label: 'Currently Assigned', tone: 'assigned' }
                    }
                  />
                );
              })}
            </BookGrid>
          )}
        </View>
      </ScrollView>
      <CollectionBar
        title="My Selection"
        subtitle={`${name} Plan`}
        buttonText="CONTINUE"
        disabled={!complete || over}
        onPress={onContinue}
      />
    </SafeAreaView>
  );
};

export default AdjustCollection;
