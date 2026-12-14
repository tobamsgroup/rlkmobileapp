import { IMAGES } from '@/assets/images';
import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import { PageTitle, Radio } from '@/components/Selection';
import { LearningExperience, useSelection } from '@/context/SelectionContext';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  Text,
  View,
} from 'react-native';
import { twMerge } from 'tailwind-merge';

// Choose the Right Learning Plan (assets/todo/BrowseAndSelect/Mobile
// Track-6.png). Picking a plan moves on to the learner's details.

const PLANS: {
  value: LearningExperience;
  title: string;
  desc: string;
  image: ImageSourcePropType;
  features: string[];
}[] = [
  {
    value: 'read',
    title: 'Read Only',
    desc: 'A comfortable digital reading experience that builds curiosity and strong reading habits',
    image: IMAGES.PlanRead,
    features: [
      'Read selected books and chapters',
      'Save bookmarks and track reading progress',
      'Choose and assign books to the learner',
    ],
  },
  {
    value: 'read_play',
    title: 'Read + Play & Learn',
    desc: 'Everything in Read Only, with a richer chapter experience that helps children practice and apply ideas',
    image: IMAGES.PlanPlay,
    features: [
      'Watch videos and play one game per chapter',
      'Take quizzes and try real world missions',
      'Receive age-appropriate guidance and learning insights',
    ],
  },
];

const LearningPlan = () => {
  const { experience, setExperience } = useSelection();

  const choose = (value: LearningExperience) => {
    setExperience(value);
    router.push('/guardian/selection/LearnerDetails');
  };

  return (
    <Container scrollable backgroundColor="#F7FAF7">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Choose the Right Learning Plan"
          subtitle="Compare plans, explore what each option includes and choose the best fit for the learner."
        />
        <View className="gap-8 mt-8">
          {PLANS.map((p) => {
            const active = experience === p.value;
            return (
              <Pressable
                key={p.value}
                onPress={() => choose(p.value)}
                className={twMerge(
                  'bg-white rounded-[16px] border p-4',
                  active ? 'border-[#3F9243]' : 'border-[#EDEDED]',
                )}
              >
                <View className="flex-row items-start justify-between">
                  <View
                    style={{ width: scaleWidth(80), height: scaleWidth(80) }}
                    className="rounded-full bg-[#F7FAFC] border border-[#EAECED] items-center justify-center overflow-hidden"
                  >
                    <Image
                      source={p.image}
                      style={{ width: scaleWidth(80), height: scaleWidth(80) }}
                      resizeMode="contain"
                    />
                  </View>
                  <View className="mt-6">
                    <Radio checked={active} />
                  </View>
                </View>
                <Text className="text-[18px] font-sansSemiBold text-dark mt-4">
                  {p.title}
                </Text>
                <Text className="text-[16px] font-sans text-[#221D23] leading-[24px] mt-3">
                  {p.desc}
                </Text>
                <View className="h-px bg-[#EDEDED] my-4" />
                <View className="gap-3">
                  {p.features.map((f) => (
                    <View key={f} className="flex-row gap-3">
                      <View className="w-6 h-6 rounded-full bg-[#F6F6F6] items-center justify-center">
                        <Feather name="check" size={13} color="#221D23" />
                      </View>
                      <Text className="flex-1 text-[16px] font-sans text-dark leading-[24px]">
                        {f}
                      </Text>
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Container>
  );
};

export default LearningPlan;
