import { getAllNotifications } from '@/actions/notification';
import { ICONS } from '@/assets/icons';
import { IMAGES } from '@/assets/images';
import Container from '@/components/Container';
import ActiveLearningTracks from '@/components/Home/ActiveLearningTracks';
import CreateChildProfile from '@/components/Home/CreateChildProfile';
import LearnersProgress from '@/components/Home/LearnersProgress';
import NameCollectionModal from '@/components/Home/NameCollectionModal';
import RecommendedLearningTracks from '@/components/Home/RecommendedLearningTracks';
import Skeleton from '@/components/Skeleton';
import TrialLockModal from '@/components/Subscription/TrialLockModal';
import useGuardian from '@/hooks/useGuardianProfile';
import { ensureHttps } from '@/utils';
import { scaleWidth } from '@/utils/scale';
import { showToast } from '@/utils/toast';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const [openModal, setOpenModal] = useState(false);
  const { data, isLoading } = useGuardian();
  const [hasUnread, setHasUnread] = useState(false);
  const [openTrialBanner, setOpenTrialBanner] = useState(true);
  const [openLock, setOpenLock] = useState(false);
  const [openTrialEnded, setOpenTrialEnded] = useState(false);

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      return await getAllNotifications();
    },
  });

  useEffect(() => {
    if (!notifications) return;
    const unreadCount = notifications.filter((n) => !n.isRead);
    setHasUnread(unreadCount?.length > 0);
  }, [notifications]);

  // A guardian without learners starts by choosing books for their first
  // one (once per app session, so they can still look around)
  const sentToStart = useRef(false);
  useEffect(() => {
    if (!data || sentToStart.current) return;
    if ((data.totalKids ?? 0) === 0) {
      sentToStart.current = true;
      router.push('/guardian/GetStarted');
    }
  }, [data]);

  const onAddKids = () => {
    if (isLoading) {
      showToast('info', 'Please wait...');
      return;
    }

    if ((data?.totalKids || 0) >= 5) {
      setOpenLock(true);
      return;
    }

    router.push('/guardian/GetStarted');
  };

  return (
    <>
      <Container edges={['top']} scrollable backgroundColor="#DBEFDC">
        <View className="flex-1 px-6 py-5 relative z-10">
          <View className="flex-row gap-2 items-center">
            {isLoading ? (
              <Skeleton
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                  borderRadius: 100,
                }}
              />
            ) : (
              <View
                className="border border-[#3F9243]"
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                  borderRadius: 100,
                }}
              >
                <Image
                  source={
                    data?.picture
                      ? { uri: ensureHttps(data?.picture) }
                      : IMAGES.KidProfilePlaceholder
                  }
                  className="w-full h-full rounded-full"
                />
              </View>
            )}

            <View className="flex-1">
              <Text className="text-[16px] font-sansSemiBold text-[#474348] leading-[1.5]">
                Hello 👋
              </Text>
              {isLoading ? (
                <Skeleton className="rounded-full w-2/3" />
              ) : (
                <Text
                  numberOfLines={1}
                  className="text-[#221D23] text-[16px] font-sansSemiBold leading-[1.5]"
                >
                  {data?.firstName}
                </Text>
              )}
            </View>
            <Pressable
              onPress={() => router.push('/notifications')}
              style={{
                height: scaleWidth(44),
                width: scaleWidth(44),
              }}
              className="rounded-[100px] bg-white items-center justify-center"
            >
              <View className="relative">
                <ICONS.Notifications width={20} height={20} fill={'#4CAF50'} />
                {hasUnread && (
                  <View className="w-3 border-2 border-white absolute top-[-2px] right-[-2px] h-3 bg-[#DE2121] rounded-full" />
                )}
              </View>
            </Pressable>
          </View>

          <View className="mt-7 bg-white px-4 py-3 rounded-bl-[16px] rounded-tr-[16px] rounded-[4px] border border-[#4CAF50]">
            <Text className="font-sansMedium text-[14px] leading-[1.5] text-[#221D23]">
              Let’s check in on the learners you’re{'\n'}guiding today.
            </Text>
          </View>

          <View className=" mt-7 rounded-[16px] bg-[#3F9243] py-4 px-3 flex-row justify-around items-center relative">
            <View className="items-center gap-2 z-10">
              <View
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                }}
                className=" bg-[#D3D2D333] rounded-full items-center justify-center"
              >
                <ICONS.ChildCare
                  width={scaleWidth(24)}
                  height={scaleWidth(24)}
                  fill={'#FFFFFF'}
                />
              </View>
              {isLoading ? (
                <Skeleton className="w-20 rounded-full" />
              ) : (
                <Text className="text-[16px] text-white font-sansBold">
                  {data?.totalKids || 0}
                </Text>
              )}

              <Text className="text-[14px] text-white font-sansMedium">
                Learners
              </Text>
            </View>
            <View className="items-center gap-2 z-10">
              <View
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                }}
                className="w-12 h-12 bg-[#D3D2D333] rounded-full items-center justify-center"
              >
                <ICONS.Curriculum
                  width={scaleWidth(24)}
                  height={scaleWidth(24)}
                  fill={'#FFFFFF'}
                />
              </View>
              {isLoading ? (
                <Skeleton className="w-20 rounded-full" />
              ) : (
                <Text className="text-[16px] text-white font-sansBold">
                  {data?.activeTrackCount || 0}
                </Text>
              )}
              <Text className="text-[14px] text-white font-sansMedium">
                Active Tracks
              </Text>
            </View>
            <View className="items-center gap-2 z-10">
              <View
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                }}
                className="w-12 h-12 bg-[#D3D2D333] rounded-full items-center justify-center"
              >
                <ICONS.Activity
                  width={scaleWidth(24)}
                  height={scaleWidth(24)}
                  fill={'#FFFFFF'}
                />
              </View>
              {isLoading ? (
                <Skeleton className="w-20 rounded-full" />
              ) : (
                <Text className="text-[16px] text-white font-sansBold">0</Text>
              )}
              <Text className="text-[14px] text-white font-sansMedium">
                Activities
              </Text>
            </View>
            <LinearGradient
              colors={['#265828', '#3F9243']}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{
                ...StyleSheet.absoluteFillObject,
                zIndex: 0,
                borderRadius: 20,
              }}
            />
          </View>
          <LearnersProgress onAddChild={() => setOpenModal(true)} />
          <View className="bg-white rounded-[16px] p-5 mt-7">
            <Text className="font-sansSemiBold text-[18px] text-dark mb-7">
              Quick Actions
            </Text>
            <View className="border-2 border-[#1671D9] bg-[#1671D91A] rounded-[20px] p-4 flex-row gap-4">
              <View
                className="bg-white rounded-full items-center justify-center"
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                }}
              >
                <ICONS.ChildCare
                  width={scaleWidth(32)}
                  height={scaleWidth(32)}
                  fill={'#1671D9'}
                />
              </View>
              <Pressable onPress={onAddKids} className="flex-1">
                <Text className="font-sansMedium text-[16px] text-dark leading-[1.5]">
                  Set Up New Child{'\n'}Profile
                </Text>
                <Text className="font-sans text-dark flex-shrink text-[14px] mt-2 leading-[1.5]">
                  Create a new profile to start a child's learning journey!
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/curriculum')}
              className="border-2 border-[#D5B300] bg-[#D5B3001A] rounded-[20px] p-4 flex-row gap-4 mt-7"
            >
              <View
                className="bg-white rounded-full items-center justify-center"
                style={{
                  height: scaleWidth(48),
                  width: scaleWidth(48),
                }}
              >
                <ICONS.Curriculum
                  width={scaleWidth(32)}
                  height={scaleWidth(32)}
                  fill={'#D5B300'}
                />
              </View>
              <View className="flex-1">
                <Text className="font-sansMedium text-[16px] text-dark leading-[1.5]">
                  Assign New Book
                </Text>
                <Text className="font-sans text-dark flex-shrink text-[14px] mt-2 leading-[1.5]">
                  Pick a new book for a child to explore!
                </Text>
              </View>
            </Pressable>
          </View>
          <ActiveLearningTracks />
          <RecommendedLearningTracks />
        </View>
      </Container>
      <NameCollectionModal
        open={!!data && (!data.firstName?.trim() || !data.lastName?.trim())}
      />
      <CreateChildProfile
        open={openModal}
        onClose={() => setOpenModal(false)}
      />
      <Pressable
        onPress={onAddKids}
        style={{
          position: 'absolute',
          bottom: 30,
          right: 24,
        }}
        className="flex-row gap-2 bg-[#3F9243] h-[58px] w-[58px] items-center justify-center rounded-full z-50 shadow-md shadow-[#332B0066]"
      >
        <ICONS.Add width={20} height={20} />
      </Pressable>
      <TrialLockModal
        title="Free Trial Ended!"
        desc="To continue, upgrade your plan to allow your child  access their full reading journey, including all chapters, and more books."
        open={openTrialEnded}
        buttonText1="UPGRADE NOW TO CONTINUE"
        onProceed={() => {
          router.push('/guardian/ChoosePlan');
          setOpenTrialEnded(false);
        }}
        showChevron
      />
      <TrialLockModal
        title="Child Profile Limit Reached"
        desc="Your account currently supports up to 5 child profiles. Contact support to increase this limit."
        open={openLock}
        onClose={() => setOpenLock(false)}
        onProceed={() => {
          setOpenLock(false);
        }}
      />
    </>
  );
}
