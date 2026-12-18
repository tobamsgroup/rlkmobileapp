import type { CatalogueBook, Interest } from '@/actions/library';
import type { SubscriptionPlan } from '@/actions/subscription';
import type { AccessPeriod, LearningExperience } from '@/constants/pricing';
import { PLAN_DETAILS } from '@/constants/subscription';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

// State of the "How would you like to get started?" journeys: the books
// picked for the learner, the plan and learning experience, the learner's
// details and, for the free trial, the trial book.
//
// Each journey (browse, choose, trial, plans) keeps its own draft, so one
// can't change another: "Try for free" from a book in Browse starts a trial
// and leaves the Browse collection as it was. The screens are shared by the
// journeys, so each screen is told its journey by the `flow` route param;
// navigate inside a journey with `push` / `goTo` from useSelection, which
// keep it.
//
// The drafts live in a small store rather than in React state, so a screen
// re-renders only when its own journey's draft changes.

export type PaidPlan = Exclude<SubscriptionPlan, 'free'>;

// Plans in size order, as offered in the plan picker
export const COLLECTION_PLANS: PaidPlan[] = [
  'starter',
  'explorer',
  'builder',
  'future_skills',
  'library_pass',
];

export const planSize = (plan: PaidPlan) => PLAN_DETAILS[plan].noOfBooks;

/** Smallest plan that holds `count` books. */
export const recommendedPlan = (count: number): PaidPlan =>
  COLLECTION_PLANS.find((p) => planSize(p) >= count) ?? 'library_pass';

export type { LearningExperience } from '@/constants/pricing';

// 'fill': a paid learner choosing books for the empty places of their plan.
// 'change': a learner's plan change from the Subscription screen.
export type SelectionFlow =
  | 'browse'
  | 'choose'
  | 'trial'
  | 'plans'
  | 'fill'
  | 'change';

const FLOWS: SelectionFlow[] = [
  'browse',
  'choose',
  'trial',
  'plans',
  'fill',
  'change',
];
const isFlow = (v: unknown): v is SelectionFlow =>
  FLOWS.includes(v as SelectionFlow);

export type LearnerDraft = {
  name: string;
  username: string;
  age: number | undefined;
  gender: string;
  password: string;
};

const EMPTY_LEARNER: LearnerDraft = {
  name: '',
  username: '',
  age: undefined,
  gender: '',
  password: '',
};

export type SelectionDraft = {
  selected: CatalogueBook[];
  plan: PaidPlan | null;
  // True when the parent chose the plan first (View Plans), so it isn't
  // recommended from the number of books
  planChosen: boolean;
  experience: LearningExperience | null;
  // Access period picked in View Plans; checkout starts from it
  accessPeriod: AccessPeriod;
  interests: Interest[];
  learner: LearnerDraft;
  trialBook: CatalogueBook | null;
  // The learner once created (before payment), so going back doesn't
  // create them twice
  kid: { _id: string; name: string } | null;
  // Fill and change: the books the learner already has (promo included)
  owned: string[];
  // Change: a downgrade waits for the period end and keeps these books
  // (null: every book is kept)
  downgrade: boolean;
  keep: string[] | null;
  // Change: assigned books still assigned after the downgrade is confirmed
  // (null: no change). The others are unassigned on CONFIRM.
  assignedKept: string[] | null;
};

const EMPTY_DRAFT: SelectionDraft = {
  selected: [],
  plan: null,
  planChosen: false,
  experience: null,
  accessPeriod: '30_days',
  interests: [],
  learner: EMPTY_LEARNER,
  trialBook: null,
  kid: null,
  owned: [],
  downgrade: false,
  keep: null,
  assignedKept: null,
};

type Drafts = Partial<Record<SelectionFlow, SelectionDraft>>;

const createStore = () => {
  let drafts: Drafts = {};
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get: (flow: SelectionFlow | null): SelectionDraft =>
      (flow && drafts[flow]) || EMPTY_DRAFT,
    /** A fresh draft for `flow`, optionally seeded. Other journeys keep theirs. */
    start: (flow: SelectionFlow, seed: Partial<SelectionDraft> = {}) => {
      drafts = { ...drafts, [flow]: { ...EMPTY_DRAFT, ...seed } };
      emit();
    },
    update: (
      flow: SelectionFlow,
      fn: (draft: SelectionDraft) => Partial<SelectionDraft>,
    ) => {
      const current = drafts[flow] ?? EMPTY_DRAFT;
      drafts = { ...drafts, [flow]: { ...current, ...fn(current) } };
      emit();
    },
    /** Forgets every journey (once a learner is set up). */
    resetAll: () => {
      drafts = {};
      emit();
    },
  };
};

type SelectionStore = ReturnType<typeof createStore>;

const SelectionContext = createContext<SelectionStore | null>(null);

export const SelectionProvider = ({
  children,
  resetKey,
}: {
  children: ReactNode;
  // Who is logged in: every journey is forgotten when it changes
  resetKey?: string | null;
}) => {
  // One store for the provider's life; the context value never changes
  const [store] = useState(createStore);
  useEffect(() => {
    store.resetAll();
  }, [resetKey, store]);
  return (
    <SelectionContext.Provider value={store}>
      {children}
    </SelectionContext.Provider>
  );
};

/** The store itself, for screens that start journeys (GetStarted, Book). */
export const useSelectionStore = () => {
  const store = useContext(SelectionContext);
  if (!store) {
    throw new Error('useSelection must be used inside SelectionProvider');
  }
  return store;
};

const flowHref = (
  flow: SelectionFlow,
  pathname: string,
  params: Record<string, string> = {},
) => ({ pathname, params: { ...params, flow } }) as never;

/** Pushes a screen of `flow`'s journey. */
export const pushInFlow = (
  flow: SelectionFlow,
  pathname: string,
  params?: Record<string, string>,
) => router.push(flowHref(flow, pathname, params));

/**
 * The draft of the journey this screen belongs to (its `flow` route param,
 * or `flowOverride`), with actions that change only that journey.
 */
export const useSelection = (flowOverride?: SelectionFlow) => {
  const store = useSelectionStore();
  const param = useLocalSearchParams<{ flow?: string }>().flow;
  const flow: SelectionFlow | null =
    flowOverride ?? (isFlow(param) ? param : null);

  const draft = useSyncExternalStore(store.subscribe, () => store.get(flow));
  const navigation = useNavigation();

  // Stable for the screen's life, so memoised children don't re-render
  const actions = useMemo(() => {
    const update = (fn: (d: SelectionDraft) => Partial<SelectionDraft>) => {
      if (flow) store.update(flow, fn);
    };
    return {
      toggleBook: (book: CatalogueBook) =>
        update((d) => ({
          selected: d.selected.some((b) => b._id === book._id)
            ? d.selected.filter((b) => b._id !== book._id)
            : [...d.selected, book],
        })),
      setSelected: (selected: CatalogueBook[]) => update(() => ({ selected })),
      removeBook: (id: string) =>
        update((d) => ({ selected: d.selected.filter((b) => b._id !== id) })),
      setPlan: (plan: PaidPlan | null, chosen = false) =>
        update((d) => ({ plan, planChosen: chosen || d.planChosen })),
      setExperience: (experience: LearningExperience) =>
        update(() => ({ experience })),
      setAccessPeriod: (accessPeriod: AccessPeriod) =>
        update(() => ({ accessPeriod })),
      setInterests: (interests: Interest[]) => update(() => ({ interests })),
      setLearner: (learner: LearnerDraft) => update(() => ({ learner })),
      setTrialBook: (trialBook: CatalogueBook | null) =>
        update(() => ({ trialBook })),
      setKid: (kid: { _id: string; name: string } | null) =>
        update(() => ({ kid })),
      setKeep: (keep: string[] | null, assignedKept: string[] | null = null) =>
        update(() => ({ keep, assignedKept })),
      /** Opens the next screen of this journey. */
      push: (pathname: string, params?: Record<string, string>) => {
        if (flow) pushInFlow(flow, pathname, params);
      },
      /**
       * Goes back to this journey's earlier copy of a screen, or opens it
       * if there isn't one, so screens don't pile up (e.g. Catalogue and
       * Collection going back and forth).
       */
      goTo: (pathname: string, params?: Record<string, string>) => {
        if (!flow) return;
        // Stack route names are paths below /guardian
        const name = pathname.replace(/^\/guardian\//, '');
        const routes = navigation.getState()?.routes ?? [];
        // dismissTo returns to the nearest screen with this name
        const nearest = [...routes]
          .reverse()
          .find((r) => r.name === name);
        if ((nearest?.params as { flow?: string })?.flow === flow) {
          router.dismissTo(flowHref(flow, pathname, params));
        } else {
          pushInFlow(flow, pathname, params);
        }
      },
      resetAll: store.resetAll,
    };
  }, [flow, store, navigation]);

  const selectedIds = useMemo(
    () => new Set(draft.selected.map((b) => b._id)),
    [draft.selected],
  );

  return {
    ...draft,
    ...actions,
    flow,
    selectedIds,
    isSelected: (id: string) => selectedIds.has(id),
  };
};
