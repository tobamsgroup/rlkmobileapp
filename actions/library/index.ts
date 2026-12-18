import axios from '@/lib/axios';

// Book catalogue, a learner's selection and library, and the free trial.
// "Book" here is a backend Series; its "learning series" (Think AI, ...) is
// a backend Book.

export type CatalogueSort =
  | 'series'
  | 'popular'
  | 'title_asc'
  | 'title_desc'
  | 'newest';

export type LearningSeries = { _id: string; title: string };

export type CatalogueBook = {
  _id: string;
  title: string;
  description?: string;
  image?: string;
  index: number;
  createdAt?: string | null;
  book: LearningSeries;
  chapterCount: number;
  /** Position in the "Most Popular" order, 1 = most popular */
  popularRank?: number;
};

export type CatalogueFilter = LearningSeries & { count: number };

export type Catalogue = {
  total: number;
  filters: CatalogueFilter[];
  books: CatalogueBook[];
};

export type CatalogueBookDetail = CatalogueBook & {
  overview: { catchPhrase: string; description: string };
  learningOutcomes: string[];
  chapters: { _id: string; index: number; title: string }[];
  counts: {
    chapters: number;
    videos: number;
    missionChallenges: number;
    quizzes: number;
    workbookExercises: number;
  };
};

export type Interest =
  | 'ai'
  | 'leadership'
  | 'sustainability'
  | 'strategy'
  | 'entrepreneurship'
  | 'finance';

/** Learning series (backend Book title) behind each "Choose for Me" interest;
 * mirrors INTEREST_TO_SERIES in RL4KIDS-BE src/library/library.constants.ts */
export const INTEREST_SERIES: Record<Interest, string> = {
  ai: 'Think AI',
  leadership: 'Think Leadership',
  sustainability: 'Think Sustainability',
  strategy: 'Think Strategy',
  entrepreneurship: 'Think Entrepreneurship',
  finance: 'Think Finance',
};

/** How many books the catalogue has across the chosen interests. */
export const booksForInterests = (
  filters: CatalogueFilter[],
  interests: Interest[],
) => {
  const titles = new Set(interests.map((i) => INTEREST_SERIES[i]));
  return filters
    .filter((f) => titles.has(f.title))
    .reduce((sum, f) => sum + f.count, 0);
};

export type LibraryStatus =
  | 'all'
  | 'in_progress'
  | 'completed'
  | 'assigned'
  | 'unassigned';

export type LibraryBook = CatalogueBook & {
  assigned: boolean;
  progress: number;
  currentChapter: number;
  totalChapters: number;
};

export type Library = {
  kid: {
    _id: string;
    name: string;
    username: string;
    picture?: string;
    plan: string;
    booksAllowed: number;
  };
  // Places in the plan still to fill with books (promo books count)
  booksLeft: number;
  promoCount: number;
  promoSeriesIds: string[];
  // A downgrade waiting for the end of the billing period
  pendingChange: {
    plan: string;
    effectiveAt: string;
    keepSeriesIds: string[];
  } | null;
  maxAssigned: number;
  assignedCount: number;
  selectionCount: number;
  counts: Record<LibraryStatus, number>;
  books: LibraryBook[];
};

/** The whole catalogue in series order; search, filters and sorting are
 * applied on the device with filterCatalogue. */
export const fetchCatalogue = async (): Promise<Catalogue> => {
  const res = await axios.get('/catalogue');
  return res.data.data;
};

// Mirrors the backend rules (RL4KIDS-BE src/library): a search matches the
// start of any word of the book or learning series title, so "ai" finds
// "Think AI" but not "Sustainability".
const searchPattern = (search: string) => {
  const q = search.trim().toLowerCase();
  if (!q) return null;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}`, 'i');
};

const time = (date?: string | null) => (date ? new Date(date).getTime() : 0);

/** Search, series filter and sort over a catalogue fetched once. Books arrive
 * in series order, which is the default sort and the tie-breaker. */
export const filterCatalogue = (
  books: CatalogueBook[],
  { search = '', bookIds = [], sort = 'series' }: {
    search?: string;
    bookIds?: string[];
    sort?: CatalogueSort;
  },
): CatalogueBook[] => {
  const pattern = searchPattern(search);
  const ids = new Set(bookIds);
  const seriesOrder = new Map(books.map((b, i) => [b._id, i]));
  const bySeries = (a: CatalogueBook, b: CatalogueBook) =>
    seriesOrder.get(a._id)! - seriesOrder.get(b._id)!;

  const result = books.filter(
    (b) =>
      (!ids.size || ids.has(b.book._id)) &&
      (!pattern || pattern.test(b.title) || pattern.test(b.book.title)),
  );

  switch (sort) {
    case 'popular':
      return result.sort(
        (a, b) =>
          (a.popularRank ?? Infinity) - (b.popularRank ?? Infinity) ||
          bySeries(a, b),
      );
    case 'title_asc':
      return result.sort((a, b) => a.title.localeCompare(b.title));
    case 'title_desc':
      return result.sort((a, b) => b.title.localeCompare(a.title));
    case 'newest':
      return result.sort(
        (a, b) => time(b.createdAt) - time(a.createdAt) || bySeries(a, b),
      );
    default:
      return result;
  }
};

export const fetchCatalogueBook = async (
  seriesId: string,
): Promise<CatalogueBookDetail> => {
  const res = await axios.get(`/catalogue/${seriesId}`);
  return res.data.data;
};

export const fetchRecommendations = async (payload: {
  interests: Interest[];
  count: number;
}): Promise<CatalogueBook[]> => {
  const res = await axios.post('/catalogue/recommendations', payload);
  return res.data.data.books;
};

export const fetchLibrary = async (
  kidId: string,
  params: { status?: LibraryStatus; bookId?: string; search?: string },
): Promise<Library> => {
  const res = await axios.get(`/library/kids/${kidId}`, {
    params: {
      status: params.status,
      bookId: params.bookId || undefined,
      search: params.search || undefined,
    },
  });
  return res.data.data;
};

export const saveSelection = async (kidId: string, seriesIds: string[]) => {
  const res = await axios.put(`/library/kids/${kidId}/selection`, {
    seriesIds,
  });
  return res.data.data;
};

/** Adds books to a paid learner's selection, up to their plan's total. */
export const addToSelection = async (
  kidId: string,
  seriesIds: string[],
): Promise<{ selectedSeriesIds: string[]; booksLeft: number }> => {
  const res = await axios.post(`/library/kids/${kidId}/selection`, {
    seriesIds,
  });
  return res.data.data;
};

export const saveAssignments = async (
  kidId: string,
  seriesIds: string[],
): Promise<{ assigned: string[]; unassigned: string[] }> => {
  const res = await axios.put(`/library/kids/${kidId}/assignments`, {
    seriesIds,
  });
  return res.data.data;
};

export const startFreeTrial = async (
  kidId: string,
  seriesId: string,
): Promise<{
  book: { _id: string; title: string };
  chapter: { _id: string; index: number; title: string };
}> => {
  const res = await axios.post(`/library/kids/${kidId}/free-trial`, {
    seriesId,
  });
  return res.data.data;
};

export type NewLearner = {
  name: string;
  username: string;
  age: number;
  gender: string;
  password: string;
  selectedSeriesIds?: string[];
};

export const createLearner = async (
  learner: NewLearner,
): Promise<{ _id: string; name: string; username: string }> => {
  const res = await axios.post('/auth/signup/kid', { ...learner, role: 'kid' });
  return res.data.data;
};
