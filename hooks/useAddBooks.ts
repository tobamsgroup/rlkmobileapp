import { fetchLibrary } from '@/actions/library';
import {
  PaidPlan,
  pushInFlow,
  useSelectionStore,
} from '@/context/SelectionContext';
import { showToast } from '@/utils/toast';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * Opens the catalogue for a paid learner to fill the empty book places of
 * their plan (after upgrading, or ADD BOOKS on the Subscription screen).
 * Their own and promo books are left out; promo books count towards the
 * plan's total.
 */
export const useAddBooks = () => {
  const store = useSelectionStore();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const addBooks = async (kid: { _id: string; name: string }) => {
    if (loading) return;
    setLoading(true);
    try {
      const library = await queryClient.fetchQuery({
        queryKey: ['library', kid._id],
        queryFn: () => fetchLibrary(kid._id, {}),
      });
      if (library.kid.plan === 'free') {
        showToast('info', `Choose a plan for ${kid.name} to add books.`);
        return;
      }
      if (!library.booksLeft) {
        showToast(
          'info',
          `${kid.name} already has all the books of their plan.`,
        );
        return;
      }
      store.start('fill', {
        kid,
        plan: library.kid.plan as PaidPlan,
        planChosen: true,
        owned: [
          ...library.books.map((b) => b._id),
          ...library.promoSeriesIds,
        ],
      });
      pushInFlow('fill', '/guardian/selection/Catalogue');
    } catch (e: any) {
      showToast(
        'error',
        e?.response?.data?.message ?? 'Could not open the catalogue',
      );
    } finally {
      setLoading(false);
    }
  };

  return { addBooks, loading };
};
