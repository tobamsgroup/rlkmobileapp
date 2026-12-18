import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import { PageTitle, Radio } from '@/components/Selection';
import { EXPERIENCES } from '@/components/Selection/experiences';
import { LearningExperience, useSelection } from '@/context/SelectionContext';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { twMerge } from 'tailwind-merge';

// Choose the Right Learning Plan (assets/todo/BrowseAndSelect/Mobile
// Track-6.png). Picking a plan moves on to the learner's details.

const LearningPlan = () => {
  const { experience, setExperience, push } = useSelection();

  const choose = (value: LearningExperience) => {
    setExperience(value);
    push('/guardian/selection/LearnerDetails');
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
          {EXPERIENCES.map((p) => {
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
                    {p.image()}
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
