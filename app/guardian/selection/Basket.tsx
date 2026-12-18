import Button from '@/components/Button';
import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCard,
  BookGrid,
  cardWidth,
  MoreBooksTile,
  OutlineButton,
  PageTitle,
  Steps,
  ViewLessButton,
} from '@/components/Selection';
import { EXPERIENCE_LABEL, PERIOD_LABEL, planName } from '@/constants/pricing';
import { recommendedPlan, useSelection } from '@/context/SelectionContext';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

// Your Basket: Choose for Me, step 2 (assets/todo/Checkout/Choose - Step
// 10.png, Step 11.png).

const PREVIEW = 3;

const Basket = () => {
  const { selected, plan, experience, accessPeriod, push, goTo } =
    useSelection();
  const [expanded, setExpanded] = useState(false);

  const exp = experience ?? 'read';
  const name = planName(exp, plan ?? recommendedPlan(selected.length));
  const count = selected.length;
  const collapsed = !expanded && count > PREVIEW + 1;
  const shown = collapsed ? selected.slice(0, PREVIEW) : selected;
  const width = cardWidth(16);

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-10">
        <TopBackButton />
        <PageTitle
          title="Your Basket"
          subtitle="Review your child’s books and reading plan before choosing."
        />
        <Steps current={2} />

        <View className="bg-white rounded-[24px] px-4 py-5 mt-8">
          <Text className="text-[18px] font-sansSemiBold text-[#1E3D1F]">
            Selected Books ({count})
          </Text>
          <View className="flex-row items-center justify-between mt-4">
            <View className="flex-row items-center gap-2 bg-[#DBEFDC] rounded-full px-3 py-1.5">
              <Feather name="check" size={14} color="#3F9243" />
              <Text className="text-[12px] font-sansMedium text-[#3F9243]">
                Selection saved
              </Text>
            </View>
            <Pressable
              onPress={() => goTo('/guardian/selection/Collection')}
              className="flex-row items-center gap-2 border border-[#D3D2D3] rounded-full px-4 py-1.5"
            >
              <Text className="text-[12px] font-sansMedium text-dark">
                Edit selection
              </Text>
              <Feather name="edit-2" size={14} color="#221D23" />
            </Pressable>
          </View>
          <View className="h-px bg-[#EDEDED] my-6" />
          <BookGrid>
            {shown.map((b) => (
              <BookCard key={b._id} book={b} width={width} action="none" />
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
              <ViewLessButton
                label="Show less books"
                onPress={() => setExpanded(false)}
              />
            </View>
          )}
        </View>

        <View className="bg-[#1E3D1F] rounded-[24px] border-b-[4px] border-b-[#FFD700] p-4 mt-6">
          <View className="flex-row items-center gap-3 mb-4">
            <Feather name="archive" size={18} color="#FFFFFF" />
            <Text className="text-[18px] font-sansSemiBold text-white">
              Your Plan
            </Text>
          </View>
          <View className="bg-white rounded-[16px] p-4">
            <Text className="text-[12px] font-sansSemiBold text-[#3F9243]">
              {EXPERIENCE_LABEL[exp].toUpperCase()}
            </Text>
            <Text className="text-[20px] font-sansSemiBold text-dark mt-1">
              {name}
            </Text>
            <Text className="text-[12px] font-sans text-dark mt-1">
              {count} book{count === 1 ? '' : 's'} · One child
            </Text>
            <View className="flex-row justify-between border-t border-t-[#EDEDED] mt-4 pt-4">
              <Text className="text-[14px] font-sans text-dark">
                Assigned at a time
              </Text>
              <Text className="text-[14px] font-sansSemiBold text-dark">
                Up to 6
              </Text>
            </View>
            <View className="flex-row justify-between border-t border-t-[#EDEDED] mt-4 pt-4">
              <Text className="text-[14px] font-sans text-dark">
                Subscription Duration
              </Text>
              <Text className="text-[14px] font-sansSemiBold text-dark">
                {PERIOD_LABEL[accessPeriod]}
              </Text>
            </View>
            <View className="bg-[#E3EEFA] rounded-[12px] p-3 mt-5">
              <Text className="text-[12px] font-sansItalic text-[#1671D9] leading-[18px]">
                Your reading learner&apos;s plan is activated immediately upon
                checkout. You can assign the selected books directly to the
                learner&apos;s reading profile, allowing them to start reading,
                listening, and learning straight away.
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row gap-4 mt-8">
          <OutlineButton
            text="Back"
            onPress={() => router.back()}
            className="flex-1"
            borderColor="#FFFFFF"
          />
          <Button
            text="PAY NOW"
            className="flex-1"
            onPress={() => push('/guardian/selection/LearnerDetails')}
          />
        </View>
      </View>
    </Container>
  );
};

export default Basket;
