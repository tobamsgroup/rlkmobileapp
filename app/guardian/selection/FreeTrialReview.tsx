import {
  createLearner,
  fetchCatalogue,
  fetchCatalogueBook,
  startFreeTrial,
} from '@/actions/library';
import Button from '@/components/Button';
import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCover,
  CheckRow,
  DarkPanel,
  LearnerSummary,
  OutlineButton,
  PageTitle,
  SeriesChip,
  Steps,
} from '@/components/Selection';
import { useSelection } from '@/context/SelectionContext';
import { invalidateQueries } from '@/utils/query';
import { scaleWidth } from '@/utils/scale';
import { showToast } from '@/utils/toast';
import Feather from '@expo/vector-icons/Feather';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';

// Review Your Free Trial (assets/todo/FreeTrial/Step2.png) and the
// activation modal (FreeTrial/Compact Confirmation Modals.png).

const Card = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <View className="bg-white rounded-[24px] px-4 py-5 mt-6">
    <View className="flex-row items-center justify-between">
      <Text className="text-[18px] font-sansSemiBold text-dark">{title}</Text>
      {action}
    </View>
    <View className="h-px bg-[#EDEDED] mt-4 mb-8" />
    {children}
  </View>
);

const FreeTrialReview = () => {
  const { learner, trialBook, setTrialBook, kid, setKid, reset } =
    useSelection();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // No book picked yet: the first book of the catalogue
  const { data: catalogue } = useQuery({
    queryKey: ['catalogue', '', [], 'series'],
    queryFn: () => fetchCatalogue({ sort: 'series' }),
    enabled: !trialBook,
  });
  useEffect(() => {
    if (!trialBook && catalogue?.books[0]) setTrialBook(catalogue.books[0]);
  }, [trialBook, catalogue, setTrialBook]);

  const { data: detail } = useQuery({
    queryKey: ['catalogue-book', trialBook?._id],
    queryFn: () => fetchCatalogueBook(trialBook!._id),
    enabled: !!trialBook,
  });
  const firstChapter = detail?.chapters[0];

  const activate = async () => {
    if (!trialBook || loading) return;
    setLoading(true);
    try {
      // Kept if activation fails, so a retry doesn't create them again
      const created =
        kid ??
        (await createLearner({
          name: learner.name,
          username: learner.username,
          age: learner.age!,
          gender: learner.gender,
          password: learner.password,
          selectedSeriesIds: [trialBook._id],
        }));
      setKid({ _id: created._id, name: created.name ?? learner.name });
      await startFreeTrial(created._id, trialBook._id);
      invalidateQueries('guardian-kids');
      invalidateQueries('guardian');
      invalidateQueries('kids-courses');
      setDone(true);
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not activate the free trial',
      );
    }
    setLoading(false);
  };

  const finish = (href: string) => {
    setDone(false);
    reset();
    router.dismissAll();
    router.replace(href as never);
  };

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Review Your Free Trial"
          subtitle="Confirm the learner's details and selected book before activating the free trial."
        />
        <Steps current={2} />

        <Card title="Learner’s Details">
          <LearnerSummary
            label="Free Discovery For"
            name={learner.name}
            // The learner exists once activation has been tried
            onEdit={kid ? undefined : () => router.back()}
          />
        </Card>

        <Card
          title="Selected Trial Book"
          action={
            <Pressable
              onPress={() => router.push('/guardian/selection/Catalogue')}
              className="flex-row items-center gap-1"
            >
              <Feather name="edit-2" size={14} color="#265828" />
              <Text className="text-[12px] font-sansSemiBold text-[#265828]">
                Change
              </Text>
            </Pressable>
          }
        >
          {trialBook && (
            <View className="border border-[#EDEDED] rounded-[16px] p-3">
              <BookCover uri={trialBook.image} height={scaleWidth(185)} />
              <View className="mt-3">
                <SeriesChip title={trialBook.book?.title} />
              </View>
              <Text className="text-[14px] font-sansSemiBold text-dark mt-3">
                {trialBook.title}
              </Text>
              {firstChapter && (
                <Text className="text-[12px] font-sans text-[#474348] mt-3">
                  Selected Free Chapter: {firstChapter.title}
                </Text>
              )}
            </View>
          )}
        </Card>

        <DarkPanel title="Your Billing Summary">
          <Text className="text-[12px] font-sansSemiBold text-[#3F9243]">
            READ ONLY
          </Text>
          <View className="flex-row items-end justify-between mt-1">
            <View>
              <Text className="text-[20px] font-sansSemiBold text-dark">
                Free Discovery
              </Text>
              <Text className="text-[12px] font-sans text-dark mt-1">
                1 book selected • 30-day free trial
              </Text>
            </View>
            <Text className="text-[18px] font-sansSemiBold text-dark">£0</Text>
          </View>
          <View className="h-px bg-[#EDEDED] my-2" />
          <Text className="text-[14px] font-sans text-dark mb-1">
            What&apos;s Included
          </Text>
          <CheckRow text="1 Free Chapter" />
          <CheckRow text="Read at Your Own Pace" />
          <CheckRow text="Explore the Reading Experience" />
          <View className="rounded-[8px] border border-[#DCEFE0] bg-[#F3F9F3] px-2 mt-3">
            <View className="border-b border-b-[#DCEFE0]">
              <CheckRow text="No Payment Card Required" />
            </View>
            <CheckRow text="No Automatic Charge" />
          </View>
          <Button
            className="mt-5"
            loading={loading}
            disabled={!trialBook}
            text="ACTIVATE FREE TRIAL"
            onPress={activate}
          />
          <Text className="text-[14px] font-sansItalic text-dark text-center mt-4">
            Full book access requires a paid plan.
          </Text>
        </DarkPanel>
      </View>

      <Modal isVisible={done}>
        <View className="bg-[#FAFDFF] rounded-[24px] border-b-[3px] border-b-[#3F9243] px-5 py-6 items-center">
          <View className="w-16 h-16 rounded-full bg-[#DBEFDC] items-center justify-center">
            <View className="w-8 h-8 rounded-full bg-[#099137] items-center justify-center">
              <Feather name="check" size={18} color="#FFFFFF" />
            </View>
          </View>
          <Text className="text-[20px] font-sansSemiBold text-dark text-center mt-6">
            Free Trial Activated Successfully!
          </Text>
          <Text className="text-[14px] font-sans text-dark text-center leading-[22px] mt-3">
            {kid?.name ?? learner.name}&apos;s profile is ready!{' '}
            {trialBook?.title} has been added to the learner&apos;s library,
            with one chapter available to read during the 30-day free trial.
            Additional child profiles require an active subscription.
          </Text>
          <Button
            className="w-full mt-6"
            text="VIEW LIBRARY"
            onPress={() => finish('/(tabs)/learners')}
          />
          <OutlineButton
            text="CLOSE"
            className="w-full mt-4"
            onPress={() => finish('/(tabs)')}
          />
        </View>
      </Modal>
    </Container>
  );
};

export default FreeTrialReview;
