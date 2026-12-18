import { fetchCatalogueBook } from '@/actions/library';
import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import { StatusRows } from '@/components/LearnerProgress';
import Skeleton from '@/components/Skeleton';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCover,
  CollectionBar,
  GREEN,
  SeriesChip,
} from '@/components/Selection';
import {
  planSize,
  pushInFlow,
  useSelection,
  useSelectionStore,
} from '@/context/SelectionContext';
import { showToast } from '@/utils/toast';
import useGuardian from '@/hooks/useGuardianProfile';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import React, { ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// A book in the catalogue (assets/todo/BrowseAndSelect/Mobile Track.png,
// Mobile Track-8.png). The design repeats the stats box; it is shown once.

const CHAPTERS_PREVIEW = 4;

const Stat = ({
  icon,
  bg,
  label,
}: {
  icon: ReactNode;
  bg: string;
  label: string;
}) => (
  <View className="flex-row items-center gap-4 bg-white border border-[#EDEDED] rounded-[12px] px-4 py-3">
    <View
      style={{ backgroundColor: bg }}
      className="w-10 h-10 rounded-full items-center justify-center"
    >
      {icon}
    </View>
    <Text className="text-[16px] font-sans text-dark">{label}</Text>
  </View>
);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const Book = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    flow,
    selected,
    isSelected,
    toggleBook,
    setTrialBook,
    goTo,
    plan,
    owned,
  } = useSelection();
  const store = useSelectionStore();
  const { data: guardian } = useGuardian();
  const [showAllChapters, setShowAllChapters] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['catalogue-book', id],
    queryFn: () => fetchCatalogueBook(id),
    enabled: !!id,
  });

  const picking = flow !== 'trial';
  const added = !!id && isSelected(id);
  // The free trial is only for a guardian's first learner
  const canTry = flow === 'trial' || (guardian?.totalKids ?? 0) === 0;

  const toggle = () => {
    if (!data) return;
    // Fill: no more than the empty places of the learner's plan
    const places = plan ? planSize(plan) - owned.length : 0;
    if (flow === 'fill' && !added && selected.length >= places) {
      showToast(
        'info',
        `This plan has room for ${places} more book${places === 1 ? '' : 's'}.`,
      );
      return;
    }
    toggleBook(data);
  };

  const tryForFree = () => {
    if (!data) return;
    if (flow === 'trial') {
      // Trial book picked (or changed): on to the trial review
      setTrialBook(data);
      goTo('/guardian/selection/FreeTrialReview');
    } else {
      // A separate free-trial journey with this book; this journey's
      // collection is left as it is for when the parent comes back
      store.start('trial', { trialBook: data });
      pushInFlow('trial', '/guardian/selection/LearnerDetails');
    }
  };

  const chapters = data?.chapters ?? [];
  const shownChapters = showAllChapters
    ? chapters
    : chapters.slice(0, CHAPTERS_PREVIEW);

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

        {/* Book */}
        <View className="bg-white rounded-[24px] border border-[#C3E4C5] p-5 mt-4">
          {isLoading || !data ? (
            <>
              <Skeleton
                style={{ width: scaleWidth(80), height: scaleWidth(80) }}
                className="rounded-[12px]"
              />
              <Skeleton className="w-2/3 h-6 rounded-full mt-4" />
            </>
          ) : (
            <>
              <BookCover
                uri={data.image}
                height={scaleWidth(80)}
                width={scaleWidth(80)}
              />
              <View className="mt-4">
                <SeriesChip title={data.book.title} />
              </View>
              <Text className="text-[18px] font-sansMedium text-dark mt-3">
                {data.title}
              </Text>
            </>
          )}
          {picking && (
            <Button
              className="mt-6"
              style={{ paddingVertical: 12 }}
              disabled={!data}
              onPress={toggle}
            >
              <View className="flex-row items-center gap-2">
                <Feather
                  name={added ? 'check' : 'plus'}
                  size={20}
                  color="#FFFFFF"
                />
                <Text className="text-[16px] font-sansMedium text-white">
                  {added ? 'ADDED TO COLLECTION' : 'ADD TO COLLECTION'}
                </Text>
              </View>
            </Button>
          )}
          {canTry && (
            <Pressable
              onPress={tryForFree}
              disabled={!data}
              className="flex-row items-center justify-center gap-2 mt-5"
            >
              <Text className="text-[14px] font-sansMedium text-[#3F9243]">
                TRY FOR FREE
              </Text>
              <Feather name="arrow-up-right" size={18} color={GREEN} />
            </Pressable>
          )}
        </View>

        {/* What's inside */}
        <View className="bg-white rounded-[24px] border border-[#DBEFDC] p-4 mt-4 gap-4">
          <Stat
            bg="#E8F1FB"
            icon={<Ionicons name="book" size={20} color="#1671D9" />}
            label={plural(data?.counts.chapters ?? 0, 'Chapter')}
          />
          <Stat
            bg="#FBF1EA"
            icon={<Ionicons name="play" size={18} color="#C8702A" />}
            label={plural(data?.counts.videos ?? 0, 'Video')}
          />
          <Stat
            bg="#FBF7E5"
            icon={<Ionicons name="game-controller" size={20} color="#D5B300" />}
            label={plural(
              data?.counts.missionChallenges ?? 0,
              'Mission Challenge',
            )}
          />
          <Stat
            bg="#E6F7F3"
            icon={<Feather name="help-circle" size={20} color="#23C2A5" />}
            label={`${data?.counts.quizzes ?? 0} Quiz`}
          />
          <Stat
            bg="#F6EEF8"
            icon={<Feather name="file-text" size={20} color="#A33BB3" />}
            label={plural(
              data?.counts.workbookExercises ?? 0,
              'Workbook Exercise',
            )}
          />
        </View>

        {/* Overview */}
        {!!(data?.overview.catchPhrase || data?.overview.description) && (
          <View className="bg-white rounded-[24px] border border-[#DBEFDC] mt-4 overflow-hidden">
            <Text className="text-[18px] font-sansSemiBold text-dark px-6 pt-6 pb-4">
              Series Overview
            </Text>
            <View className="h-px bg-[#EDEDED]" />
            <View className="px-6 pt-4 pb-6">
              {!!data.overview.catchPhrase && (
                <Text className="text-[16px] font-sansMedium text-dark leading-[24px]">
                  {data.overview.catchPhrase}
                </Text>
              )}
              <Text className="text-[16px] font-sans text-[#474348] leading-[24px] mt-2">
                {data.overview.description}
              </Text>
            </View>
          </View>
        )}

        {/* Chapters */}
        <View className="bg-[#FAFDFF] rounded-[24px] mt-4 overflow-hidden">
          <View className="px-6 pt-6 pb-4">
            <Text className="text-[18px] font-sansSemiBold text-dark">
              Chapters ({chapters.length})
            </Text>
            <Text className="text-[16px] font-sans text-[#474348] mt-2 leading-[24px]">
              Track progress for each chapter in this book
            </Text>
          </View>
          <View className="mx-2">
            <StatusRows
              rows={shownChapters.map((c, i) => ({
                key: c._id,
                position: c.index ?? i + 1,
                title: c.title,
                status: 'locked',
              }))}
            />
          </View>
          {chapters.length > CHAPTERS_PREVIEW && (
            <Pressable
              onPress={() => setShowAllChapters((v) => !v)}
              className="self-center flex-row items-center gap-2 border-b border-b-dark px-2 py-2 my-4"
            >
              <Text className="text-[13px] font-sansMedium text-dark">
                {showAllChapters ? 'View Less Chapters' : 'View All Chapters'}
              </Text>
              <Feather
                name={showAllChapters ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#221D23"
              />
            </Pressable>
          )}
        </View>

        {/* Learning outcomes */}
        <View className="bg-white rounded-[24px] border border-[#DBEFDC] mt-4 overflow-hidden">
          {!!data?.learningOutcomes.length && (
            <>
              <Text className="text-[18px] font-sansSemiBold text-dark px-4 pt-6 pb-4">
                Learning Outcomes
              </Text>
              <View className="h-px bg-[#EDEDED]" />
              <View className="px-4 pt-3">
                {data.learningOutcomes.map((o) => (
                  <View key={o} className="flex-row gap-3 py-2">
                    <View className="w-7 h-7 rounded-full bg-[#DCEFE0] items-center justify-center">
                      <View className="w-[18px] h-[18px] rounded-full bg-[#3F9243] items-center justify-center">
                        <Feather name="check" size={12} color="#FFFFFF" />
                      </View>
                    </View>
                    <Text className="flex-1 text-[15px] font-sans text-dark leading-[24px]">
                      {o}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
          <View className="bg-[#E8F1FB] rounded-[16px] p-3 m-4">
            <View className="w-8 h-8 rounded-full bg-[#FBF7E5] items-center justify-center">
              <Ionicons name="bulb" size={16} color="#D5B300" />
            </View>
            <Text className="text-[16px] font-sansSemiBold text-[#004D99] mt-3">
              Learning Tip
            </Text>
            <Text className="text-[13px] font-sans text-dark mt-2 leading-[20px]">
              Interactive learning activities are available with Read + Play &
              Learn plans
            </Text>
            <Image
              source={IMAGES.TipKidReading}
              style={{ width: scaleWidth(110), height: scaleWidth(120) }}
              resizeMode="contain"
              className="mt-2 ml-2"
            />
          </View>
        </View>

        {/* Explore more */}
        <View className="bg-[#EDF6EE] rounded-[16px] border border-[#DBEFDC] p-4 mt-4">
          <Image
            source={IMAGES.ExploreBooksStack}
            style={{ width: scaleWidth(80), height: scaleWidth(80) }}
            className="rounded-full"
          />
          <Text className="text-[16px] font-sansMedium text-[#1E3D1F] mt-4">
            Explore More Books
          </Text>
          <Text className="text-[16px] font-sans text-dark mt-2 leading-[24px]">
            Find other books your child may enjoy.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="self-start bg-[#3F9243] border-b-2 border-b-[#265828] rounded-full px-6 py-3 mt-5"
          >
            <Text className="text-white font-sansMedium text-[16px]">
              EXPLORE BOOKS
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      {picking && (
        <CollectionBar
          title="My Collection"
          subtitle={`${selected.length} Book${selected.length === 1 ? '' : 's'} Selected`}
          buttonText="VIEW"
          onPress={() => goTo('/guardian/selection/Collection')}
        />
      )}
    </SafeAreaView>
  );
};

export default Book;
