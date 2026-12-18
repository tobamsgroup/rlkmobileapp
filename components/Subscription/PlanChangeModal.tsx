import { ICONS } from '@/assets/icons';
import Button, { SecondaryButton } from '@/components/Button';
import Feather from '@expo/vector-icons/Feather';
import React, { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Modal from 'react-native-modal';

// Plan change confirmations (assets/todo/Subscription/Modal-4.png: switch
// to a lower plan, Modal-5.png: upgrade).

const PlanChangeModal = ({
  open,
  tone,
  title,
  children,
  primary,
  secondary,
  onPrimary,
  onSecondary,
  onClose,
  loading,
}: {
  open: boolean;
  // warning: red triangle (switching down); info: blue "!" (upgrade)
  tone: 'warning' | 'info';
  title: string;
  children: ReactNode;
  primary: string;
  secondary: string;
  onPrimary: () => void;
  onSecondary: () => void;
  // Tapping outside; the secondary button when not given
  onClose?: () => void;
  // Body still loading (e.g. the prorated price)
  loading?: boolean;
}) => (
  <Modal isVisible={open} onBackdropPress={onClose ?? onSecondary}>
    <View className="bg-[#DBEFDC] p-6 border-2 border-[#6ABC6D] rounded-[24px] items-center">
      <View className="bg-white rounded-[24px] p-5 items-center mb-6 w-full">
        <View
          style={{
            backgroundColor: tone === 'warning' ? '#EF43531A' : '#E3EEFA',
          }}
          className="w-16 h-16 rounded-full items-center justify-center"
        >
          {tone === 'warning' ? (
            <ICONS.AlertTriangle width={32} height={32} />
          ) : (
            <Feather name="alert-circle" size={28} color="#1671D9" />
          )}
        </View>
        <Text className="text-center font-sansSemiBold text-[#265828] text-[20px] mb-2 mt-6">
          {title}
        </Text>
        {loading ? (
          <ActivityIndicator color="#3F9243" className="my-4" />
        ) : (
          <Text className="text-center text-[#221D23] font-sans text-[16px] leading-[1.5]">
            {children}
          </Text>
        )}
      </View>
      <Button
        onPress={onPrimary}
        className="w-full"
        text={primary}
        disabled={loading}
      />
      <SecondaryButton
        onPress={onSecondary}
        className="w-full mt-4"
        text={secondary}
      />
    </View>
  </Modal>
);

export default PlanChangeModal;
