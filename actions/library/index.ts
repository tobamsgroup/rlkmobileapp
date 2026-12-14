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
  maxAssigned: number;
  assignedCount: number;
  selectionCount: number;
  counts: Record<LibraryStatus, number>;
  books: LibraryBook[];
};

export const fetchCatalogue = async (params: {
  search?: string;
  bookIds?: string[];
  sort?: CatalogueSort;
}): Promise<Catalogue> => {
  const res = await axios.get('/catalogue', {
    params: {
      search: params.search || undefined,
      bookIds: params.bookIds?.length ? params.bookIds.join(',') : undefined,
      sort: params.sort,
    },
  });
  return res.data.data;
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
