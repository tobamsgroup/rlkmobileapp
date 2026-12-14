import LibraryScreen from '@/components/Library';
import React from 'react';

// The Learners tab is now each learner's library: the books picked for
// them and which are assigned (assets/todo/Learners). The previous learner
// list is in git history (before feat/book-selection).
export default function Learners() {
  return <LibraryScreen />;
}
