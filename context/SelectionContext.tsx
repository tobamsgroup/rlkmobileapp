import type { CatalogueBook, Interest } from '@/actions/library';
import type { SubscriptionPlan } from '@/actions/subscription';
import { PLAN_DETAILS } from '@/constants/subscription';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

// State of the "How would you like to get started?" journey, shared by its
// screens: the books picked for the learner, the plan and learning
// experience, the learner's details and, for the free trial, the trial book.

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

export type LearningExperience = 'read' | 'read_play';

export type SelectionFlow = 'browse' | 'choose' | 'trial' | 'plans';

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

type SelectionState = {
  flow: SelectionFlow | null;
  selected: CatalogueBook[];
  plan: PaidPlan | null;
  // True when the parent chose the plan first (View Plans), so it isn't
  // recommended from the number of books
  planChosen: boolean;
  experience: LearningExperience | null;
  interests: Interest[];
  learner: LearnerDraft;
  trialBook: CatalogueBook | null;
  // The learner once created (before payment), so going back doesn't
  // create them twice
  kid: { _id: string; name: string } | null;
};

type SelectionContextType = SelectionState & {
  start: (flow: SelectionFlow) => void;
  isSelected: (id: string) => boolean;
  toggleBook: (book: CatalogueBook) => void;
  setSelected: (books: CatalogueBook[]) => void;
  removeBook: (id: string) => void;
  setPlan: (plan: PaidPlan | null, chosen?: boolean) => void;
  setExperience: (experience: LearningExperience) => void;
  setInterests: (interests: Interest[]) => void;
  setLearner: (learner: LearnerDraft) => void;
  setTrialBook: (book: CatalogueBook | null) => void;
  setKid: (kid: { _id: string; name: string } | null) => void;
  reset: () => void;
};

const INITIAL: SelectionState = {
  flow: null,
  selected: [],
  plan: null,
  planChosen: false,
  experience: null,
  interests: [],
  learner: EMPTY_LEARNER,
  trialBook: null,
  kid: null,
};

const SelectionContext = createContext<SelectionContextType | null>(null);

export const SelectionProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<SelectionState>(INITIAL);

  const patch = useCallback(
    (update: Partial<SelectionState>) =>
      setState((prev) => ({ ...prev, ...update })),
    [],
  );

  const value = useMemo<SelectionContextType>(() => {
    const selectedIds = new Set(state.selected.map((b) => b._id));
    return {
      ...state,
      // Keeps a plan picked in View Plans when moving on to choose books
      start: (flow) =>
        setState((prev) =>
          flow === 'trial' || flow === 'plans' || !prev.planChosen
            ? { ...INITIAL, flow }
            : {
                ...INITIAL,
                flow,
                plan: prev.plan,
                planChosen: true,
                experience: prev.experience,
              },
        ),
      isSelected: (id) => selectedIds.has(id),
      toggleBook: (book) =>
        setState((prev) => ({
          ...prev,
          selected: prev.selected.some((b) => b._id === book._id)
            ? prev.selected.filter((b) => b._id !== book._id)
            : [...prev.selected, book],
        })),
      setSelected: (books) => patch({ selected: books }),
      removeBook: (id) =>
        setState((prev) => ({
          ...prev,
          selected: prev.selected.filter((b) => b._id !== id),
        })),
      setPlan: (plan, chosen = false) =>
        patch({ plan, planChosen: chosen || state.planChosen }),
      setExperience: (experience) => patch({ experience }),
      setInterests: (interests) => patch({ interests }),
      setLearner: (learner) => patch({ learner }),
      setTrialBook: (trialBook) => patch({ trialBook }),
      setKid: (kid) => patch({ kid }),
      reset: () => setState(INITIAL),
    };
  }, [state, patch]);

  return (
    <SelectionContext.Provider value={value}>
      {children}
    </SelectionContext.Provider>
  );
};

export const useSelection = () => {
  const context = useContext(SelectionContext);
  if (!context) {
    throw new Error('useSelection must be used inside SelectionProvider');
  }
  return context;
};
