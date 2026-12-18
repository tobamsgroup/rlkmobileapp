import type { CatalogueBook } from '@/actions/library';
import Button from '@/components/Button';
import { ensureHttps } from '@/utils';
import { scaleWidth, SCREEN_WIDTH } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import React, { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { twMerge } from 'tailwind-merge';

// Pieces shared by the book selection screens (assets/todo/BrowseAndSelect,
// CHOOSE, Checkout, FreeTrial).

export const GREEN = '#3F9243';

/** Two columns inside 24px page padding (and `inset` of extra padding). */
export const cardWidth = (inset = 0) =>
  (SCREEN_WIDTH - 48 - inset * 2 - 12) / 2;

// ─── Inputs ────────────────────────────────────────────────────────────────

export const Radio = ({ checked }: { checked: boolean }) => (
  <View
    style={{ borderColor: checked ? GREEN : '#918E91' }}
    className="w-5 h-5 rounded-full border-[1.5px] items-center justify-center bg-white"
  >
    {checked && (
      <View
        style={{ backgroundColor: GREEN }}
        className="w-[10px] h-[10px] rounded-full"
      />
    )}
  </View>
);

export const Check = ({
  checked,
  size = 20,
  borderColor = '#9F9C9F',
}: {
  checked: boolean;
  size?: number;
  borderColor?: string;
}) => (
  <View
    style={{
      width: size,
      height: size,
      borderColor: checked ? GREEN : borderColor,
      backgroundColor: checked ? GREEN : 'transparent',
    }}
    className="rounded-[4px] border-[1.5px] items-center justify-center"
  >
    {checked && <Feather name="check" size={size * 0.7} color="#FFFFFF" />}
  </View>
);

// ─── Book card ─────────────────────────────────────────────────────────────

export const SeriesChip = ({ title }: { title: string }) => (
  <View className="self-start bg-[#F6F6F6] rounded-full px-2.5 py-1.5">
    <Text className="text-[12px] font-sans text-dark">{title}</Text>
  </View>
);

export const BookCover = ({
  uri,
  height,
  width,
}: {
  uri?: string;
  height: number;
  width?: number;
}) => (
  <Image
    source={uri ? { uri: ensureHttps(uri) } : undefined}
    style={{ height, width: width ?? '100%' }}
    className="rounded-[12px] bg-[#F6F6F6]"
    resizeMode="cover"
  />
);

// keep: Adjust Your Book Collection (downgrade). SELECTED keeps the book,
// REMOVE drops it; `disabled` greys a book once the plan is full.
type CardAction = 'add' | 'remove' | 'keep' | 'none';

export type StickerTone = 'assigned' | 'unassigned';
const STICKER_COLORS: Record<StickerTone, { bg: string; text: string }> = {
  assigned: { bg: '#3F9243', text: '#FFFFFF' },
  unassigned: { bg: '#EDEDED', text: '#474348' },
};

export const BookCard = ({
  book,
  action = 'add',
  selected,
  onAction,
  onPress,
  width,
  disabled,
  sticker,
}: {
  book: CatalogueBook;
  action?: CardAction;
  selected?: boolean;
  onAction?: () => void;
  onPress?: () => void;
  width: number;
  disabled?: boolean;
  /** A label over the cover, e.g. a book's assigned status */
  sticker?: { label: string; tone: StickerTone };
}) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    style={{
      width,
      borderColor: selected ? '#A6D7A8' : '#EDEDED',
      opacity: disabled ? 0.4 : 1,
    }}
    className="bg-white rounded-[16px] border p-[11px]"
  >
    <View>
      <BookCover uri={book.image} height={scaleWidth(112)} />
      {sticker && (
        <View
          style={{ backgroundColor: STICKER_COLORS[sticker.tone].bg }}
          className="absolute top-2 left-2 rounded-full px-2 py-1"
        >
          <Text
            style={{ color: STICKER_COLORS[sticker.tone].text }}
            className="text-[11px] font-sansSemiBold"
          >
            {sticker.label}
          </Text>
        </View>
      )}
    </View>
    <View className="mt-2">
      <SeriesChip title={book.book?.title} />
    </View>
    <Text
      numberOfLines={2}
      className="text-[14px] font-sansSemiBold text-dark mt-2 leading-[21px] min-h-[42px]"
    >
      {book.title}
    </Text>
    {action === 'add' && (
      <Pressable
        onPress={onAction}
        style={{ height: 44 }}
        className={twMerge(
          'mt-3 rounded-full border border-[#3F9243] flex-row items-center justify-center gap-2',
          selected && 'bg-[#F1F9F1]',
        )}
      >
        <Feather name={selected ? 'check' : 'plus'} size={20} color={GREEN} />
        <Text className="text-[16px] font-sansMedium text-[#3F9243]">
          {selected ? 'ADDED' : 'ADD'}
        </Text>
      </Pressable>
    )}
    {action === 'keep' && (
      <Pressable
        onPress={onAction}
        style={{ height: 44 }}
        className={twMerge(
          'mt-3 rounded-full border flex-row items-center justify-center gap-2',
          selected ? 'border-[#D3D2D3]' : 'border-[#3F9243] bg-[#F1F9F1]',
        )}
      >
        {/* Kept: REMOVE takes it out. Removed: KEEP brings it back. */}
        <Feather
          name={selected ? 'trash-2' : 'plus'}
          size={selected ? 18 : 20}
          color={GREEN}
        />
        <Text className="text-[14px] font-sansMedium text-[#3F9243]">
          {selected ? 'REMOVE' : 'KEEP'}
        </Text>
      </Pressable>
    )}
    {action === 'remove' && (
      <Pressable
        onPress={onAction}
        style={{ height: 44 }}
        className="mt-3 rounded-full border border-[#D3D2D3] flex-row items-center justify-center gap-2"
      >
        <Feather name="trash-2" size={18} color={GREEN} />
        <Text className="text-[14px] font-sansMedium text-[#3F9243]">
          REMOVE
        </Text>
      </Pressable>
    )}
  </Pressable>
);

/** "+49 more books / View All 54" tile. */
export const MoreBooksTile = ({
  hidden,
  total,
  onPress,
  width,
}: {
  hidden: number;
  total: number;
  onPress: () => void;
  width: number;
}) => (
  <Pressable
    onPress={onPress}
    style={{ width, borderStyle: 'dashed' }}
    className="rounded-[16px] border-[1.5px] border-[#C3E4C5] bg-[#F7FAF7] items-center justify-center"
  >
    <Text className="text-[20px] font-sansSemiBold text-dark">+{hidden}</Text>
    <Text className="text-[12px] font-sans text-[#474348] mt-1">
      more books
    </Text>
    <Text className="text-[12px] font-sansMedium text-[#3F9243] underline mt-0.5">
      View All {total}
    </Text>
  </Pressable>
);

/** "View less books ^" pill. */
export const ViewLessButton = ({
  label = 'View less books',
  onPress,
}: {
  label?: string;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    className="self-end flex-row items-center gap-2 bg-[#EDEDED] border border-[#D3D2D3] rounded-full px-3 py-2"
  >
    <Text className="text-[14px] font-sans text-dark">{label}</Text>
    <Feather name="chevron-up" size={16} color="#221D23" />
  </Pressable>
);

/** Cards in two columns. */
export const BookGrid = ({ children }: { children: ReactNode }) => (
  <View className="flex-row flex-wrap gap-3">{children}</View>
);

// ─── Bottom bar ────────────────────────────────────────────────────────────

export const CollectionBar = ({
  title,
  subtitle,
  buttonText,
  onPress,
  disabled,
  loading,
  inTab,
}: {
  title: string;
  subtitle: string;
  buttonText: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  // Above a tab bar, which already clears the home indicator
  inTab?: boolean;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{ paddingBottom: inTab ? 16 : Math.max(insets.bottom, 16) }}
      className="bg-[#DBEFDC] border-t border-t-[#C3E4C5] px-6 pt-4 flex-row items-center"
    >
      <View className="flex-1">
        <Text className="text-[16px] font-sansMedium text-dark">{title}</Text>
        <Text className="text-[16px] font-sans text-[#474348] mt-2">
          {subtitle}
        </Text>
      </View>
      <Button
        onPress={onPress}
        disabled={disabled}
        loading={loading}
        style={{ paddingVertical: 11, paddingHorizontal: 24 }}
      >
        <View className="flex-row items-center gap-2">
          <Text
            className={twMerge(
              'text-[16px] font-sansMedium text-white',
              disabled && 'text-[#918E91]',
            )}
          >
            {buttonText}
          </Text>
          <Feather
            name="arrow-right"
            size={18}
            color={disabled ? '#918E91' : '#FFFFFF'}
          />
        </View>
      </Button>
    </View>
  );
};

// ─── Bottom sheet ──────────────────────────────────────────────────────────

export const Sheet = ({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      isVisible={open}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      onSwipeComplete={onClose}
      swipeDirection="down"
      propagateSwipe
      style={{ margin: 0, justifyContent: 'flex-end' }}
    >
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        className="bg-[#FAFDFF] rounded-t-[24px] px-4 pt-3"
      >
        <View className="self-center w-24 h-1.5 rounded-full bg-[#D3D2D3] mb-6" />
        {children}
      </View>
    </Modal>
  );
};

/** Outline pill button (CANCEL / BACK / ADD MORE BOOKS). */
export const OutlineButton = ({
  text,
  onPress,
  className,
  color = '#221D23',
  borderColor = '#918E91',
  icon,
}: {
  text: string;
  onPress: () => void;
  className?: string;
  color?: string;
  borderColor?: string;
  icon?: ReactNode;
}) => (
  <Pressable
    onPress={onPress}
    style={{ borderColor, paddingVertical: 13 }}
    className={twMerge(
      'rounded-full border bg-white flex-row items-center justify-center gap-2',
      className,
    )}
  >
    {icon}
    <Text style={{ color }} className="text-[16px] font-sansMedium">
      {text}
    </Text>
  </Pressable>
);

// ─── Page header ───────────────────────────────────────────────────────────

export const PageTitle = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => (
  <View className="mt-5">
    <Text className="text-[22px] font-sansSemiBold text-dark leading-[30px]">
      {title}
    </Text>
    {subtitle && (
      <Text className="text-[16px] font-sans text-[#221D23] leading-[24px] mt-2">
        {subtitle}
      </Text>
    )}
  </View>
);

/** Two-part progress bar with the current step's number. */
export const Steps = ({ current }: { current: 1 | 2 }) => (
  <View className="flex-row gap-2 mt-5 items-center">
    {[1, 2].map((step) => (
      <View
        key={step}
        style={{ height: 12 }}
        className={twMerge(
          'flex-1 rounded-full items-center justify-center',
          step <= current ? 'bg-[#3F9243]' : 'bg-[#D3D2D3]/50',
        )}
      >
        {step === current && (
          <View className="w-8 h-8 rounded-full bg-[#3F9243] items-center justify-center">
            <Text className="text-white text-[13px] font-sansSemiBold">
              {step}
            </Text>
          </View>
        )}
      </View>
    ))}
  </View>
);

/** "YA | Subscription For / Alexander Bob    ✎ Edit" */
export const LearnerSummary = ({
  label,
  name,
  onEdit,
}: {
  label: string;
  name: string;
  onEdit?: () => void;
}) => {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase())
    .reverse()
    .join('')
    .slice(0, 2);
  return (
    <View className="flex-row items-center bg-[#F1F9F1] border border-[#C3E4C5] rounded-[16px] p-4">
      <View className="w-10 h-10 rounded-full bg-[#DBEFDC] items-center justify-center">
        <Text className="text-[16px] font-sansSemiBold text-[#265828]">
          {initials}
        </Text>
      </View>
      <View className="w-px h-9 bg-[#C3E4C5] mx-2" />
      <View className="flex-1">
        <Text className="text-[12px] font-sans text-[#474348]">{label}</Text>
        <Text className="text-[16px] font-sansSemiBold text-dark mt-1">
          {name}
        </Text>
      </View>
      {onEdit && (
        <Pressable
          onPress={onEdit}
          className="self-start flex-row items-center gap-1"
        >
          <Feather name="edit-2" size={14} color="#265828" />
          <Text className="text-[12px] font-sansSemiBold text-[#265828]">
            Edit
          </Text>
        </Pressable>
      )}
    </View>
  );
};

/** Dark green "Your Billing Summary" / "Your Plan" header with yellow rule. */
export const DarkPanel = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View className="rounded-[24px] overflow-hidden bg-white mt-6">
    <View className="bg-[#1E3D1F] px-5 py-4 flex-row items-center gap-3 border-b-[4px] border-b-[#FFD700]">
      <Feather name="archive" size={18} color="#FFFFFF" />
      <Text className="text-[18px] font-sansSemiBold text-white">{title}</Text>
    </View>
    <View className="p-4">{children}</View>
  </View>
);

export const CheckRow = ({ text }: { text: string }) => (
  <View className="flex-row items-center gap-3 py-2">
    <View className="w-6 h-6 rounded-full bg-[#DCEFE0] items-center justify-center">
      <View className="w-[18px] h-[18px] rounded-full bg-[#099137] items-center justify-center">
        <Feather name="check" size={12} color="#FFFFFF" />
      </View>
    </View>
    <Text className="text-[14px] font-sans text-dark flex-1">{text}</Text>
  </View>
);
