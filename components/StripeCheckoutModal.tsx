import { ICONS } from '@/assets/icons';
import Constants from 'expo-constants';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

// Stripe Checkout in a full-screen WebView. Stripe redirects to these URLs
// (STRIPE_SUCCESS_URL / STRIPE_CANCEL_URL on the backend) when done.
const SUCCESS_URL =
  'https://staging.recycledlearningkids.com/subscription/success';
const CANCEL_URL =
  'https://staging.recycledlearningkids.com/subscription/cancel';

const StripeCheckoutModal = ({
  url,
  onClose,
  onSuccess,
  onCancel,
}: {
  url: string | null;
  onClose: () => void;
  onSuccess: () => void;
  onCancel: () => void;
}) => {
  const [loading, setLoading] = useState(true);
  const handled = useRef(false);

  const onNavigation = ({ url: current }: { url: string }) => {
    if (handled.current) return;
    if (current.startsWith(SUCCESS_URL)) {
      handled.current = true;
      onSuccess();
    } else if (current.startsWith(CANCEL_URL)) {
      handled.current = true;
      onCancel();
    }
  };

  return (
    <Modal
      isVisible={!!url}
      style={{ margin: 0 }}
      onBackButtonPress={onClose}
      onModalShow={() => {
        handled.current = false;
      }}
    >
      <SafeAreaView className="flex-1 bg-white">
        <View
          style={{ paddingTop: Constants.statusBarHeight }}
          className="flex-row items-center justify-between px-4 py-3 border-b border-[#D3D2D366]"
        >
          <Pressable
            onPress={onClose}
            className="w-9 h-9 items-center justify-center rounded-full bg-[#F5F5F5]"
          >
            <ICONS.Close width={18} height={18} stroke="#221D23" />
          </Pressable>
          <Text className="font-sansMedium text-[#221D23] text-[16px]">
            Secure Checkout
          </Text>
          <View className="w-9" />
        </View>

        {url && (
          <WebView
            source={{ uri: url }}
            onNavigationStateChange={onNavigation}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            // Block non-http schemes (stripe://, itms-appss://, ...) that
            // Stripe's page injects for Apple Pay / deep links
            onShouldStartLoadWithRequest={(request) =>
              request.url.startsWith('https://') ||
              request.url.startsWith('http://')
            }
            originWhitelist={['https://*', 'http://*']}
            javaScriptEnabled
            domStorageEnabled
            style={{ flex: 1 }}
          />
        )}

        {loading && (
          <View className="absolute inset-0 items-center justify-center bg-white">
            <ActivityIndicator size="large" color="#3F9243" />
            <Text className="font-sans text-[#474348] mt-3 text-[14px]">
              Loading secure checkout...
            </Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

export default StripeCheckoutModal;
