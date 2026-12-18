import {
  CatalogueBook,
  CatalogueFilter,
  CatalogueSort,
  fetchCatalogue,
  filterCatalogue,
} from '@/actions/library';
import { IMAGES } from '@/assets/images';
import Button from '@/components/Button';
import Skeleton from '@/components/Skeleton';
import TopBackButton from '@/components/TopBackButton';
import {
  BookCard,
  cardWidth,
  Check,
  CollectionBar,
  OutlineButton,
  Radio,
  Sheet,
} from '@/components/Selection';
import {
  planSize,
  SelectionFlow,
  useSelection,
} from '@/context/SelectionContext';
import { PLAN_DETAILS } from '@/constants/subscription';
import { showToast } from '@/utils/toast';
import { scaleWidth } from '@/utils/scale';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Browse & Select, step 1 (assets/todo/BrowseAndSelect/Step1*.png, Filter
// Opened/Closed.png). In the free trial the cards only open the book, where
// TRY FOR FREE picks it as the trial book.
// Also the Books tab (app/(tabs)/curriculum.tsx), as the Browse journey.
// In the 'fill' journey a paid learner fills the empty places of their plan:
// their own books are left out and at most the empty places can be picked.

const SORTS: { value: CatalogueSort; label: string }[] = [
  { value: 'series', label: 'Series Order (Default)' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'title_asc', label: 'Title: A–Z' },
  { value: 'title_desc', label: 'Title: Z–A' },
  { value: 'newest', label: 'Newest First' },
];

// Re-renders only when its own book's selection changes, so typing in the
// search box doesn't redraw the whole grid
const CatalogueCard = memo(function CatalogueCard({
  book,
  width,
  picking,
  selected,
  onToggle,
  onOpen,
}: {
  book: CatalogueBook;
  width: number;
  picking: boolean;
  selected: boolean;
  onToggle: (book: CatalogueBook) => void;
  onOpen: (pathname: string, params: Record<string, string>) => void;
}) {
  return (
    <BookCard
      book={book}
      width={width}
      action={picking ? 'add' : 'none'}
      selected={picking && selected}
      onAction={() => onToggle(book)}
      onPress={() => onOpen('/guardian/selection/Book', { id: book._id })}
    />
  );
});

const FiltersSheet = ({
  open,
  onClose,
  filters,
  total,
  bookIds,
  sort,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  filters: CatalogueFilter[];
  total: number;
  bookIds: string[];
  sort: CatalogueSort;
  onApply: (bookIds: string[], sort: CatalogueSort) => void;
}) => {
  const [ids, setIds] = useState(bookIds);
  const [order, setOrder] = useState(sort);
  const [sortOpen, setSortOpen] = useState(true);

  // Starts from what is applied each time the sheet opens
  useEffect(() => {
    if (open) {
      setIds(bookIds);
      setOrder(sort);
    }
  }, [open, bookIds, sort]);

  const toggle = (id: string) =>
    setIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  return (
    <Sheet open={open} onClose={onClose}>
      <View className="flex-row items-center justify-between">
        <Text className="text-[18px] font-sansSemiBold text-dark">
          Filters & Sorting
        </Text>
        <Pressable
          onPress={() => {
            setIds([]);
            setOrder('series');
          }}
        >
          <Text className="text-[12px] font-sansSemiBold text-[#265828]">
            Reset
          </Text>
        </Pressable>
      </View>

      <Text className="text-[14px] font-sansMedium text-[#474348] mt-6 mb-2">
        Learning Series
      </Text>
      <Pressable
        onPress={() => setIds([])}
        className="flex-row items-center gap-3 py-2"
      >
        <Check checked={!ids.length} />
        <Text className="text-[14px] font-sans text-dark">
          All Series ({total})
        </Text>
      </Pressable>
      {filters.map((f) => (
        <Pressable
          key={f._id}
          onPress={() => toggle(f._id)}
          className="flex-row items-center gap-3 py-2"
        >
          <Check checked={ids.includes(f._id)} />
          <Text className="text-[14px] font-sans text-dark">
            {f.title} ({f.count})
          </Text>
        </Pressable>
      ))}

      <Pressable
        onPress={() => setSortOpen((v) => !v)}
        className="flex-row items-center justify-between mt-5 mb-2"
      >
        <Text className="text-[14px] font-sansMedium text-[#474348]">
          Sort By
        </Text>
        <Feather
          name={sortOpen ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#474348"
        />
      </Pressable>
      {sortOpen &&
        SORTS.map((s) => (
          <Pressable
            key={s.value}
            onPress={() => setOrder(s.value)}
            className="flex-row items-center gap-4 py-2"
          >
            <Radio checked={order === s.value} />
            <Text className="text-[14px] font-sans text-dark">{s.label}</Text>
          </Pressable>
        ))}

      <View className="flex-row gap-4 mt-6">
        <OutlineButton text="CANCEL" onPress={onClose} className="flex-1" />
        <Button
          text="APPLY"
          className="flex-1"
          style={{ paddingVertical: 13 }}
          onPress={() => {
            onApply(ids, order);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
};

export const CatalogueScreen = ({
  flow: flowOverride,
  inTab,
}: {
  // The journey, when not given by the route (the Books tab)
  flow?: SelectionFlow;
  // In the Books tab: no back button, and the tab bar is below
  inTab?: boolean;
}) => {
  const {
    flow,
    selected,
    selectedIds,
    toggleBook,
    setSelected,
    push,
    goTo,
    kid,
    plan,
    owned,
  } = useSelection(flowOverride);
  const picking = flow !== 'trial';
  const filling = flow === 'fill';
  const firstName = kid?.name.split(' ')[0] ?? '';
  // Fill: the empty places of the learner's plan
  const places = filling && plan ? planSize(plan) - owned.length : Infinity;

  const pickBook = useCallback(
    (book: CatalogueBook) => {
      if (
        filling &&
        !selectedIds.has(book._id) &&
        selected.length >= places
      ) {
        showToast(
          'info',
          `${firstName}'s plan has room for ${places} more book${places === 1 ? '' : 's'}.`,
        );
        return;
      }
      toggleBook(book);
    },
    [filling, selectedIds, selected.length, places, firstName, toggleBook],
  );
  const [search, setSearch] = useState('');
  const [bookIds, setBookIds] = useState<string[]>([]);
  const [sort, setSort] = useState<CatalogueSort>('series');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Fetched once; search, filters and sorting run on the device
  const { data, isLoading } = useQuery({
    queryKey: ['catalogue'],
    queryFn: fetchCatalogue,
    staleTime: 5 * 60 * 1000,
  });

  // The input updates at once; the grid catches up without blocking typing
  const query = useDeferredValue(search);
  const books = useMemo(() => {
    const all = filterCatalogue(data?.books ?? [], {
      search: query,
      bookIds,
      sort,
    });
    if (!filling) return all;
    const have = new Set(owned);
    return all.filter((b) => !have.has(b._id));
  }, [data, query, bookIds, sort, filling, owned]);
  const allSelected =
    books.length > 0 && books.every((b) => selectedIds.has(b._id));

  const heading = useMemo(() => {
    const names =
      bookIds.length && data
        ? data.filters
            .filter((f) => bookIds.includes(f._id))
            .map((f) => f.title)
            .join(', ')
        : 'All Series';
    return `${names} | ${books.length} Book${books.length === 1 ? '' : 's'}`;
  }, [bookIds, data, books.length]);

  const toggleAll = () => {
    if (allSelected) {
      const shown = new Set(books.map((b) => b._id));
      setSelected(selected.filter((b) => !shown.has(b._id)));
    } else {
      const add = books.filter((b) => !selectedIds.has(b._id));
      setSelected([...selected, ...add]);
    }
  };

  const width = cardWidth();

  const header = (
    <View>
      <View className="bg-[#F7FAF7] px-6 pt-5">
        {!inTab && <TopBackButton />}
        <Text className="text-[22px] font-sansSemiBold text-dark leading-[31px] mt-4">
          {filling
            ? `Add Books for ${firstName}`
            : 'Explore the RLKids Book Catalogue'}
        </Text>
        <Text className="text-[16px] font-sans text-dark leading-[24px] mt-2">
          {filling && plan
            ? `${firstName}'s ${PLAN_DETAILS[plan].name} plan has room for ${places} more book${places === 1 ? '' : 's'}. Choose the titles you'd love them to read.`
            : "Discover books across our six learning series and choose the titles you'd love your child to read. Build your collection, and we'll help you find a reading plan that fits."}
        </Text>
        <Image
          source={IMAGES.CatalogueHero}
          style={{
            width: scaleWidth(310),
            height: scaleWidth(106),
            alignSelf: 'center',
            marginTop: 16,
          }}
          resizeMode="contain"
        />
      </View>
      <View className="h-px bg-[#DBEFDC]" />
      <View className="px-6 pt-5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center gap-2 bg-[#FAFDFF] border border-[#EAECED] rounded-full px-4 h-12">
            <Ionicons name="search" size={20} color="#474348" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search books or series..."
              placeholderTextColor="#918E91"
              className="flex-1 text-[14px] font-sans text-dark"
              returnKeyType="search"
            />
          </View>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            className="w-12 h-12 rounded-[12px] bg-[#FAFDFF] border border-[#EAECED] items-center justify-center"
          >
            <Ionicons name="options-outline" size={22} color="#221D23" />
          </Pressable>
        </View>
        <Text className="text-[18px] font-sansSemiBold text-dark mt-8">
          {heading}
        </Text>
        {picking && !filling && books.length > 0 && (
          <Pressable
            onPress={toggleAll}
            className="self-start flex-row items-center gap-2 bg-[#0F2310] rounded-[8px] px-3 h-11 mt-5"
          >
            <Check checked={allSelected} borderColor="#FFFFFF" />
            <Text className="text-[14px] font-sansMedium text-white">
              Select All
            </Text>
          </Pressable>
        )}
        <View className="h-8" />
      </View>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={{ flex: 1, backgroundColor: '#F7FAF7' }}
    >
      <FlatList
        data={books}
        keyExtractor={(b) => b._id}
        numColumns={2}
        ListHeaderComponent={header}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 24 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <CatalogueCard
            book={item}
            width={width}
            picking={picking}
            selected={selectedIds.has(item._id)}
            onToggle={filling ? pickBook : toggleBook}
            onOpen={push}
          />
        )}
        initialNumToRender={8}
        windowSize={7}
        ListEmptyComponent={
          isLoading ? (
            <View className="flex-row flex-wrap gap-3 px-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton
                  key={i}
                  style={{ width, height: scaleWidth(270), borderRadius: 16 }}
                />
              ))}
            </View>
          ) : (
            <Text className="text-center text-[16px] font-sans text-[#474348] px-6">
              No books match your search.
            </Text>
          )
        }
      />
      {picking && (
        <CollectionBar
          inTab={inTab}
          title="My Collection"
          subtitle={
            filling
              ? `${selected.length} of ${places} Book${places === 1 ? '' : 's'} Selected`
              : `${selected.length} Book${selected.length === 1 ? '' : 's'} Selected`
          }
          buttonText="VIEW"
          onPress={() => goTo('/guardian/selection/Collection')}
        />
      )}
      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={data?.filters ?? []}
        total={data?.total ?? 0}
        bookIds={bookIds}
        sort={sort}
        onApply={(ids, order) => {
          setBookIds(ids);
          setSort(order);
        }}
      />
    </SafeAreaView>
  );
};

export default function Catalogue() {
  return <CatalogueScreen />;
}
