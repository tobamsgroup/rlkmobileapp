import LibraryScreen from '@/components/Library';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

// The Learners tab is now each learner's library: the books picked for
// them and which are assigned (assets/todo/Learners). The previous learner
// list is in git history (before feat/book-selection).
// ?kid=<id> opens that learner's library (e.g. after subscribing).
export default function Learners() {
  const { kid } = useLocalSearchParams<{ kid?: string }>();
  return <LibraryScreen key={kid} initialKidId={kid} />;
}
