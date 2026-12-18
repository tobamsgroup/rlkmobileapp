import type { SubscriptionPlan } from '@/actions/subscription';
import { formatDate, PLAN_DETAILS } from '@/constants/subscription';
import { useAddBooks } from '@/hooks/useAddBooks';
import type { HostInstance } from 'react-native';
import {
  fetchCatalogue,
  fetchLibrary,
  LibraryBook,
  LibraryStatus,
  saveAssignments,
} from '@/actions/library';
import { fetchKids } from '@/actions/learners';
import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import Skeleton from '@/components/Skeleton';
import TopBackButton from '@/components/TopBackButton';
import { Check, OutlineButton, Radio } from '@/components/Selection';
import { ensureHttps } from '@/utils';
import { invalidateQueries } from '@/utils/query';
import { scaleWidth, SCREEN_HEIGHT } from '@/utils/scale';
import { showToast } from '@/utils/toast';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { twMerge } from 'tailwind-merge';

// A learner's library: the books picked for them, which are assigned, and
// their progress (assets/todo/Learners). Ticking a book marks it to be
// assigned; ASSIGN saves the change. At most `maxAssigned` books (6) can be
// assigned at a time.

const STATUSES: { value: LibraryStatus; label: string; heading: string }[] = [
  { value: 'all', label: 'All Books', heading: 'All Books' },
  { value: 'in_progress', label: 'In Progress', heading: 'In Progress Books' },
  { value: 'completed', label: 'Completed', heading: 'Completed Books' },
  { value: 'assigned', label: 'Assigned', heading: 'Assigned Books' },
  { value: 'unassigned', label: 'Unassigned', heading: 'Unassigned Books' },
];

// Views where books can be ticked (All Books only lists them, Completed
// shows their ticks)
const EDITABLE: LibraryStatus[] = ['in_progress', 'assigned', 'unassigned'];

const matches = (b: LibraryBook, status: LibraryStatus) => {
  switch (status) {
    case 'in_progress':
      return b.progress > 0 && b.progress < 100;
    case 'completed':
      return b.progress >= 100;
    case 'assigned':
      return b.assigned;
    case 'unassigned':
      return !b.assigned;
    default:
      return true;
  }
};

// ─── Dropdown ──────────────────────────────────────────────────────────────

const Dropdown = ({
  trigger,
  children,
  open,
  setOpen,
  width,
}: {
  trigger: ReactNode;
  children: ReactNode;
  open: boolean;
  setOpen: (open: boolean) => void;
  width?: number;
}) => {
  const ref = useRef<HostInstance>(null);
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);

  const show = () =>
    ref.current?.measure((_x, _y, w, h, pageX, pageY) => {
      setPos({ left: pageX, top: pageY + h + 6, width: width ?? w });
      setOpen(true);
    });

  return (
    <>
      <Pressable ref={ref} onPress={show}>
        {trigger}
      </Pressable>
      <Modal
        visible={open && !!pos}
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)}>
          {pos && (
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: pos.left,
                top: pos.top,
                width: pos.width,
                maxHeight: SCREEN_HEIGHT - pos.top - 40,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
              className="bg-white rounded-[12px] border border-[#EDEDED]"
            >
              <ScrollView>{children}</ScrollView>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </>
  );
};

const FilterPill = ({ label, active }: { label: string; active?: boolean }) => (
  <View
    className={twMerge(
      'flex-row items-center justify-between rounded-full px-4 h-10 border',
      active
        ? 'bg-[#3F9243] border-[#3F9243]'
        : 'bg-[#FAFDFF] border-[#EAECED]',
    )}
  >
    <Text
      numberOfLines={1}
      className={twMerge(
        'text-[14px] font-sansMedium flex-1',
        active ? 'text-white' : 'text-[#474348]',
      )}
    >
      {label}
    </Text>
    <Feather
      name="chevron-down"
      size={20}
      color={active ? '#FFFFFF' : '#474348'}
    />
  </View>
);

// ─── Book card ─────────────────────────────────────────────────────────────

const LibraryCard = ({
  book,
  showCheck,
  checked,
  changed,
  disabled,
  onToggle,
  onOpen,
}: {
  book: LibraryBook;
  showCheck: boolean;
  checked: boolean;
  changed: boolean;
  disabled: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) => (
  <View
    style={{ opacity: disabled ? 0.5 : 1 }}
    className={twMerge(
      'rounded-[16px] border p-4',
      book.assigned
        ? 'bg-[#F6F6F6] border-[#D3D2D3]'
        : 'bg-white border-[#EDEDED]',
      changed && 'border-[#3F9243]',
    )}
  >
    <Pressable
      disabled={!showCheck || disabled}
      onPress={onToggle}
      className="relative"
    >
      <Image
        source={book.image ? { uri: ensureHttps(book.image) } : undefined}
        style={{ height: scaleWidth(164) }}
        className="w-full rounded-[12px] bg-[#EDEDED]"
        resizeMode="cover"
      />
      {showCheck && (
        <View className="absolute top-4 left-4">
          <Check checked={checked} size={24} borderColor="#FFFFFF" />
        </View>
      )}
    </Pressable>
    <Text className="text-[16px] font-sansMedium text-dark mt-4">
      {book.title}
    </Text>
    <Text className="text-[14px] font-sans text-[#474348] mt-3">
      {book.book?.title}
    </Text>
    <View className="flex-row items-center gap-3 mt-5">
      <View className="flex-1 h-1.5 rounded-full bg-[#EDEDED] overflow-hidden">
        <View
          style={{ width: `${Math.min(100, book.progress)}%` }}
          className="h-full rounded-full bg-[#4CAF50]"
        />
      </View>
      <Text className="text-[12px] font-sansMedium text-dark">
        {Math.round(book.progress)}%
      </Text>
    </View>
    <Pressable
      onPress={onOpen}
      className="flex-row items-center justify-between mt-4"
    >
      <Text className="text-[13px] font-sans text-[#474348]">
        Chapter {book.currentChapter} of {book.totalChapters}
      </Text>
      <Feather name="chevron-right" size={22} color="#221D23" />
    </Pressable>
  </View>
);

// ─── Screen ────────────────────────────────────────────────────────────────

const LibraryScreen = ({
  initialKidId,
  showBack,
}: {
  initialKidId?: string;
  showBack?: boolean;
}) => {
  const queryClient = useQueryClient();
  const { addBooks, loading: addingBooks } = useAddBooks();
  const [kidId, setKidId] = useState<string | undefined>(initialKidId);
  const [status, setStatus] = useState<LibraryStatus>('all');
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [openMenu, setOpenMenu] = useState<'kid' | 'status' | 'series' | null>(
    null,
  );
  // Books ticked to be assigned (null: no change yet)
  const [wanted, setWanted] = useState<Set<string> | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: kids, isLoading: loadingKids } = useQuery({
    queryKey: ['guardian-kids'],
    queryFn: fetchKids,
  });

  useEffect(() => {
    if (!kidId && kids?.length) setKidId(kids[0]._id);
  }, [kids, kidId]);

  const { data: library, isLoading } = useQuery({
    queryKey: ['library', kidId],
    queryFn: () => fetchLibrary(kidId!, {}),
    enabled: !!kidId,
  });

  // Learning series names for the series filter
  const { data: catalogue } = useQuery({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
  });

  const kid = kids?.find((k) => k._id === kidId);
  const books = useMemo(() => library?.books ?? [], [library]);
  const max = library?.maxAssigned ?? 6;

  const assigned = useMemo(
    () => new Set(books.filter((b) => b.assigned).map((b) => b._id)),
    [books],
  );
  const desired = wanted ?? assigned;
  const changed =
    desired.size !== assigned.size ||
    [...desired].some((id) => !assigned.has(id));
  const atLimit = desired.size >= max;

  const editable = EDITABLE.includes(status);
  const showChecks = editable || status === 'completed';

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter(
      (b) =>
        matches(b, status) &&
        (!seriesId || b.book?._id === seriesId) &&
        (!q ||
          b.title.toLowerCase().includes(q) ||
          b.book?.title.toLowerCase().includes(q)),
    );
  }, [books, status, seriesId, search]);

  // A new learner or view starts without pending changes
  useEffect(() => setWanted(null), [kidId]);

  const toggle = (id: string) => {
    const next = new Set(desired);
    if (next.has(id)) next.delete(id);
    else if (next.size < max) next.add(id);
    setWanted(next);
  };

  const allShownChecked =
    shown.length > 0 && shown.every((b) => desired.has(b._id));

  const toggleAll = () => {
    const next = new Set(desired);
    if (allShownChecked) {
      shown.forEach((b) => next.delete(b._id));
    } else {
      for (const b of shown) {
        if (next.size >= max) break;
        next.add(b._id);
      }
    }
    setWanted(next);
  };

  const assign = async () => {
    if (!kidId || !changed || saving) return;
    setSaving(true);
    try {
      const res = await saveAssignments(kidId, [...desired]);
      const added = res.assigned.length;
      showToast(
        'success',
        added
          ? `${added} book${added === 1 ? ' has' : 's have'} been successfully assigned to this learner`
          : `${res.unassigned.length} book${res.unassigned.length === 1 ? ' has' : 's have'} been unassigned from this learner`,
      );
      setWanted(null);
      await queryClient.invalidateQueries({ queryKey: ['library', kidId] });
      invalidateQueries('kids-courses');
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not assign the books',
      );
    }
    setSaving(false);
  };

  const heading = STATUSES.find((s) => s.value === status)!;
  const seriesName =
    catalogue?.filters.find((f) => f._id === seriesId)?.title ?? 'All Series';

  const avatar = (picture?: string) => (
    <Image
      source={
        picture ? { uri: ensureHttps(picture) } : IMAGES.KidProfilePlaceholder
      }
      style={{ width: 36, height: 36 }}
      className="rounded-full border border-[#FFD700]"
    />
  );

  if (!loadingKids && !kids?.length) {
    return (
      <SafeAreaView
        edges={['top']}
        style={{ flex: 1, backgroundColor: '#DBEFDC' }}
      >
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-[18px] font-sansSemiBold text-dark text-center">
            No learners yet
          </Text>
          <Text className="text-[16px] font-sans text-[#474348] text-center mt-2">
            Add a learner and choose their books to see their library here.
          </Text>
          <Button
            className="w-full mt-6"
            text="GET STARTED"
            onPress={() => router.push('/guardian/GetStarted')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: '#DBEFDC' }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
      >
        {showBack && <TopBackButton className="mt-5 ml-6" />}
        <Text className="text-[20px] font-sansSemiBold text-dark mt-5 ml-6">
          Library
        </Text>

        <View className="mt-4">
          <Dropdown
            open={openMenu === 'kid'}
            setOpen={(o) => setOpenMenu(o ? 'kid' : null)}
            trigger={
              <View className="flex-row items-center gap-3 bg-[#FAFDFF] border border-[#C3E4C5] rounded-[8px] px-3 py-3">
                {avatar(kid?.picture)}
                <Text className="flex-1 text-[16px] font-sansMedium text-dark">
                  {kid?.name ?? ' '}
                </Text>
                <Feather name="chevron-down" size={22} color="#221D23" />
              </View>
            }
          >
            {kids?.map((k, i) => (
              <Pressable
                key={k._id}
                onPress={() => {
                  setKidId(k._id);
                  setOpenMenu(null);
                }}
                className={twMerge(
                  'flex-row items-center gap-3 px-4 py-3',
                  i > 0 && 'border-t border-t-[#EDEDED]',
                )}
              >
                {avatar(k.picture)}
                <Text className="text-[16px] font-sans text-dark">
                  {k.name}
                </Text>
              </Pressable>
            ))}
          </Dropdown>
        </View>

        {/* Empty places in the plan (after upgrading): fill them */}
        {!!library?.booksLeft && kid && (
          <View className="flex-row items-center gap-3 bg-[#FEFAEE] border border-[#FFF2AA] rounded-[16px] px-4 py-3 mt-4">
            <Text className="flex-1 text-[14px] font-sansMedium text-dark leading-[21px]">
              {kid.name.split(' ')[0]}&apos;s plan has room for{' '}
              {library.booksLeft} more book{library.booksLeft === 1 ? '' : 's'}.
            </Text>
            <Pressable
              onPress={() => addBooks({ _id: kid._id, name: kid.name })}
              disabled={addingBooks}
            >
              <Text className="text-[14px] font-sansSemiBold text-[#3F9243]">
                ADD BOOKS
              </Text>
            </Pressable>
          </View>
        )}
        {library?.pendingChange && kid && (
          <View className="bg-[#E3EEFA] rounded-[16px] px-4 py-3 mt-4">
            <Text className="text-[14px] font-sans text-dark leading-[21px]">
              {kid.name.split(' ')[0]} switches to{' '}
              {PLAN_DETAILS[library.pendingChange.plan as SubscriptionPlan]
                ?.name ?? 'a new plan'}{' '}
              on {formatDate(library.pendingChange.effectiveAt)}. Books you
              didn&apos;t keep leave the library then.
            </Text>
          </View>
        )}

        <View className="bg-white rounded-[24px] p-4 mt-4">
          <View className="flex-row items-center gap-3 bg-[#FAFDFF] border border-[#EAECED] rounded-full px-4 h-12">
            <Ionicons name="search" size={20} color="#474348" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by book title or series..."
              placeholderTextColor="#918E91"
              className="flex-1 text-[14px] font-sans text-dark"
            />
          </View>
          <View className="flex-row gap-3 mt-4">
            <View className="flex-1">
              <Dropdown
                open={openMenu === 'status'}
                setOpen={(o) => setOpenMenu(o ? 'status' : null)}
                width={scaleWidth(200)}
                trigger={<FilterPill label={heading.label} active />}
              >
                <View className="p-4">
                  <Text className="text-[16px] font-sansMedium text-dark pb-3 border-b border-b-[#EDEDED]">
                    Book Status
                  </Text>
                  {STATUSES.map((s) => (
                    <Pressable
                      key={s.value}
                      onPress={() => {
                        setStatus(s.value);
                        setOpenMenu(null);
                      }}
                      className="flex-row items-center gap-3 pt-4"
                    >
                      <Radio checked={status === s.value} />
                      <Text className="text-[16px] font-sans text-dark">
                        {s.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Dropdown>
            </View>
            <View className="flex-1">
              <Dropdown
                open={openMenu === 'series'}
                setOpen={(o) => setOpenMenu(o ? 'series' : null)}
                width={scaleWidth(290)}
                trigger={<FilterPill label={seriesName} />}
              >
                {[
                  { _id: null, title: 'All Series' },
                  ...(catalogue?.filters ?? []),
                ].map((f, i) => (
                  <Pressable
                    key={f._id ?? 'all'}
                    onPress={() => {
                      setSeriesId(f._id);
                      setOpenMenu(null);
                    }}
                    className={twMerge(
                      'px-4 py-4',
                      i > 0 && 'border-t border-t-[#EDEDED]',
                    )}
                  >
                    <Text
                      className={twMerge(
                        'text-[16px] font-sans text-dark',
                        seriesId === f._id && 'font-sansSemiBold',
                      )}
                    >
                      {f.title}
                    </Text>
                  </Pressable>
                ))}
              </Dropdown>
            </View>
          </View>
        </View>

        {editable && atLimit && (
          <View className="bg-[#F9EDA0] border border-[#FFD700] rounded-[16px] px-4 py-3 mt-4">
            <Text className="text-[16px] font-sans text-dark leading-[24px]">
              You&apos;ve reached the maximum limit of {max} books you can
              assign at a time.
            </Text>
          </View>
        )}

        <View className="bg-white rounded-[24px] px-6 py-6 mt-4">
          <Text className="text-[18px] font-sansSemiBold text-dark">
            {heading.heading} ({shown.length})
          </Text>
          {editable && shown.length > 0 && (
            <Pressable
              onPress={toggleAll}
              className="flex-row items-center gap-3 bg-[#1E3D1F] rounded-[8px] px-3 h-12 mt-4"
            >
              <Check
                checked={allShownChecked}
                size={24}
                borderColor="#FFFFFF"
              />
              <Text className="text-[16px] font-sansMedium text-white">
                {allShownChecked ? 'Deselect All' : 'Select All'}
              </Text>
            </Pressable>
          )}
          <View className="gap-4 mt-8">
            {isLoading || !kidId ? (
              [1, 2].map((i) => (
                <Skeleton
                  key={i}
                  style={{ height: scaleWidth(330), borderRadius: 16 }}
                />
              ))
            ) : shown.length ? (
              shown.map((b) => {
                const checked = desired.has(b._id);
                return (
                  <LibraryCard
                    key={b._id}
                    book={b}
                    showCheck={showChecks}
                    checked={checked}
                    changed={editable && checked !== b.assigned}
                    disabled={editable && !checked && atLimit}
                    onToggle={() => editable && toggle(b._id)}
                    onOpen={() =>
                      router.push(
                        `/guardian/BookProgress?kidId=${kidId}&seriesId=${b._id}&name=${encodeURIComponent(kid?.name ?? '')}`,
                      )
                    }
                  />
                );
              })
            ) : (
              <Text className="text-[16px] font-sans text-[#474348] text-center">
                No books here yet.
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
      {editable && (
        <View className="flex-row gap-4 px-6 pb-4 pt-2 bg-[#DBEFDC]">
          <OutlineButton
            text="CANCEL"
            className="flex-1"
            borderColor="#FFFFFF"
            onPress={() => setWanted(null)}
          />
          <Button
            text="ASSIGN"
            className="flex-1"
            disabled={!changed}
            loading={saving}
            onPress={assign}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

export default LibraryScreen;
