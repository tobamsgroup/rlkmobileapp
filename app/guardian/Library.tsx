import LibraryScreen from '@/components/Library';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

// A learner's library, opened from elsewhere (e.g. after the free trial or
// a subscription): /guardian/Library?kid=<id>
export default function Library() {
  const { kid } = useLocalSearchParams<{ kid?: string }>();
  return <LibraryScreen initialKidId={kid} showBack />;
}
