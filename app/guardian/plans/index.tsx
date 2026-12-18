import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import { PageTitle } from '@/components/Selection';
import { EXPERIENCES } from '@/components/Selection/experiences';
import type { LearningExperience } from '@/constants/pricing';
import { useSelection } from '@/context/SelectionContext';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';

// View Plans, step 1: Read Only or Read + Play & Learn
// (assets/todo/View Plans/Step1.png). Each opens its plans.

const STYLE: Record<
  LearningExperience,
  { colors: [string, string]; button: string; text: string }
> = {
  read: {
    colors: ['#2C6A2F', '#4A9E4D'],
    button: 'EXPLORE READ ONLY',
    text: '#3F9243',
  },
  read_play: {
    colors: ['#04101F', '#014A99'],
    button: 'EXPLORE PLAY & LEARN',
    text: '#3F9243',
  },
};

const ViewPlans = () => {
  const { setExperience } = useSelection('plans');

  const explore = (experience: LearningExperience) => {
    setExperience(experience);
    router.push({ pathname: '/guardian/plans/Plans', params: { experience } });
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
          {EXPERIENCES.map((e) => {
            const style = STYLE[e.value];
            return (
              <LinearGradient
                key={e.value}
                colors={style.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ borderRadius: 12, padding: 16 }}
              >
                <View
                  style={{ width: scaleWidth(80), height: scaleWidth(80) }}
                  className="rounded-full bg-white items-center justify-center overflow-hidden"
                >
                  {e.image()}
                </View>
                <Text className="text-[20px] font-sansSemiBold text-white mt-4">
                  {e.title}
                </Text>
                <Text className="text-[16px] font-sansMedium text-white leading-[24px] mt-3">
                  {e.desc}
                </Text>
                <View className="h-px bg-white/20 my-4" />
                <View className="gap-3">
                  {e.features.map((f) => (
                    <View key={f} className="flex-row gap-4 items-center">
                      <View className="w-6 h-6 rounded-full bg-[#F6F6F6] items-center justify-center">
                        <Feather name="check" size={13} color="#221D23" />
                      </View>
                      <Text className="flex-1 text-[16px] font-sansMedium text-white leading-[24px]">
                        {f}
                      </Text>
                    </View>
                  ))}
                </View>
                <Pressable
                  onPress={() => explore(e.value)}
                  className="bg-white rounded-full flex-row items-center justify-center gap-2 mt-5"
                  style={{ paddingVertical: 13 }}
                >
                  <Text
                    style={{ color: style.text }}
                    className="text-[16px] font-sansMedium"
                  >
                    {style.button}
                  </Text>
                  <Feather name="arrow-right" size={18} color={style.text} />
                </Pressable>
              </LinearGradient>
            );
          })}
        </View>
      </View>
    </Container>
  );
};

export default ViewPlans;
