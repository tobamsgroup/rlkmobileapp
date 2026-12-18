import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import Container from '@/components/Container';
import TopBackButton from '@/components/TopBackButton';
import { handleLogout } from '@/actions/logout';
import { useAppDispatch } from '@/hooks/redux';
import useGuardian from '@/hooks/useGuardianProfile';
import {
  pushInFlow,
  SelectionFlow,
  useSelectionStore,
} from '@/context/SelectionContext';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import React, { JSX } from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  Text,
  View,
} from 'react-native';
import Svg, { Path, XmlProps } from 'react-native-svg';
import { ICONS } from '@/assets/icons';



type Option = {
  flow: SelectionFlow;
  title: string;
  desc: string;
  link: string;
  image: JSX.Element
  colors: [string, string];
  border: string;
  linkColor: string;
  href: string;
};

const OPTIONS: Option[] = [
  {
    flow: 'browse',
    title: 'Browse & Select',
    desc: 'Explore the full book catalogue and choose the books you want for the learner.',
    link: 'BROWSE BOOKS',
    image: <ICONS.BooksHorizontalColored/>,
    colors: ['#DAE4EF', '#ECF2F8'],
    border: '#AAC4DD',
    linkColor: '#1D61A5',
    href: '/guardian/selection/Catalogue',
  },
  {
    flow: 'choose',
    title: 'Choose for Me',
    desc: "Tell us about your child and we'll recommend a ready-made book collection.",
    link: 'GET RECOMMENDATIONS',
    image: <ICONS.BulbYellow/>,
    colors: ['#FFF7CD', '#FFFBE5'],
    border: '#FFF2AA',
    linkColor: '#AA8F00',
    href: '/guardian/selection/ChooseForMe',
  },
  {
    flow: 'plans',
    title: 'View Plans',
    desc: 'Compare our book packages, access duration and prices to find the best fit.',
    link: 'COMPARE PLANS',
    image: <ICONS.Crown/>,
    colors: ['#E2F1E2', '#F0F8F0'],
    border: '#C3E4C5',
    linkColor: '#337535',
    href: '/guardian/plans',
  },
];

const Sparkle = () => (
  <Svg width={26} height={26} viewBox="0 0 24 24">
    <Path
      d="M12 0C12.9 7 17 11.1 24 12C17 12.9 12.9 17 12 24C11.1 17 7 12.9 0 12C7 11.1 11.1 7 12 0Z"
      fill="#1671D9"
    />
  </Svg>
);

const IconCircle = ({ source }: { source: JSX.Element }) => (
  <View
    style={{ width: scaleWidth(78), height: scaleWidth(78) }}
    className="rounded-full bg-white/40 border border-white items-center justify-center overflow-hidden"
  >
   {source}
  </View>
);

const GetStarted = () => {
  const store = useSelectionStore();
  const dispatch = useAppDispatch();
  const { data: guardian } = useGuardian();
  const hasKids = (guardian?.totalKids ?? 0) > 0;
  // After choosing a plan in View Plans: only the two ways to pick books
  // (assets/todo/View Plans/LastStep.png)
  const afterPlan = useLocalSearchParams<{ step?: string }>().step === 'books';
  const options = afterPlan
    ? OPTIONS.filter((o) => o.flow === 'browse' || o.flow === 'choose')
    : OPTIONS;

  const open = (flow: SelectionFlow, href: string) => {
    // Each choice starts its own journey; only the step after View Plans
    // carries the plan chosen there
    const plans = store.get('plans');
    store.start(
      flow,
      afterPlan
        ? {
            plan: plans.plan,
            planChosen: true,
            experience: plans.experience,
            accessPeriod: plans.accessPeriod,
          }
        : {},
    );
    pushInFlow(flow, href);
  };

  return (
    <Container scrollable backgroundColor="#DBEFDC">
      <View className="px-6 pt-5 pb-8">
        {/* Adding another learner: the design's first-learner page has no
            back button */}
        {(hasKids || afterPlan) && <TopBackButton className="mb-4" />}
        <Text className="text-center font-sansSemiBold text-[18px] leading-[26px] text-dark px-6">
          How Would You Like to Get Started?
        </Text>
        <Text className="text-center font-sans text-[14px] leading-[24px] text-[#474348] mt-2">
          Choose the option that works best for you and your child.
        </Text>
        <View className="items-end -mt-1 -mr-2">
          <Sparkle />
        </View>

        <View className="bg-white rounded-[20px] border-b-[3px] border-b-[#FFD700] p-4 mt-3 gap-5">
          {options.map((o) => (
            <Pressable key={o.flow} onPress={() => open(o.flow, o.href)}>
              <LinearGradient
                colors={o.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: o.border,
                  padding: 16,
                }}
              >
                <IconCircle source={o.image} />
                <Text className="font-sansSemiBold text-[20px] text-dark mt-5">
                  {o.title}
                </Text>
                <Text className="font-sans text-[16px] leading-[150%] text-[#474348] mt-2">
                  {o.desc}
                </Text>
                <View className="flex-row items-center gap-2 mt-5">
                  <Text
                    style={{ color: o.linkColor }}
                    className="font-sansMedium text-[18px] underline"
                  >
                    {o.link}
                  </Text>
                  <Feather name="arrow-right" size={18} color={o.linkColor} />
                </View>
              </LinearGradient>
            </Pressable>
          ))}

          {/* The free trial is only for a guardian's first learner */}
          {!hasKids && !afterPlan && (
            <View className="rounded-[16px] border border-[#DFEFE4] bg-[#F7FAF7] p-4">
              <IconCircle source={<ICONS.BookStackColored/>} />
              <Text className="font-sansSemiBold text-[18px] text-dark mt-5">
                New Here? Try RLKids Free
              </Text>
              <Text className="font-sans text-[16px] leading-[24px] text-[#474348] mt-2">
                Explore RLKids with a free trial - no commitment needed.
              </Text>
              <View className="rounded-[8px] border border-[#DCEFE0] bg-[#F3F9F3] px-3 mt-4">
                {['30 Days', 'No Payment Card Required'].map((item, i) => (
                  <View
                    key={item}
                    className={`flex-row items-center gap-3 py-3 ${i === 0 ? 'border-b border-b-[#DCEFE0]' : ''}`}
                  >
                    <View className="w-7 h-7 rounded-full bg-[#DCEFE0] items-center justify-center">
                      <View className="w-[18px] h-[18px] rounded-full bg-[#099137] items-center justify-center">
                        <Feather name="check" size={12} color="#FFFFFF" />
                      </View>
                    </View>
                    <Text className="font-sansMedium text-[14px] text-dark">
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
              <Button
                onPress={() =>
                  open('trial', '/guardian/selection/LearnerDetails')
                }
                className="mt-6"
                // style={{ paddingVertical: 12 }}
                textClassname="text-[14px]"
                text="START FREE TRIAL"
              />
            </View>
          )}
        </View>

        {/* With no learner yet this page is a dead end, so offer a way out */}
        {!hasKids && !afterPlan && (
          <Pressable
            onPress={() => handleLogout(dispatch)}
            hitSlop={12}
            className="self-center mt-6"
          >
            <Text className="font-sansMedium text-[16px] text-[#DE2121]">
              Log Out
            </Text>
          </Pressable>
        )}
      </View>
    </Container>
  );
};

export default GetStarted;
