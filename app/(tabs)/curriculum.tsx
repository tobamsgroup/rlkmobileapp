import { CatalogueScreen } from '@/app/guardian/selection/Catalogue';
import React from 'react';

// The Books tab (formerly Curriculum): the Explore Books catalogue, as the
// Browse & Select journey of Get Started. Adding books leads on to the
// collection, the learner's profile and checkout, as there. The previous
// curriculum screen is in git history.
export default function Books() {
  return <CatalogueScreen flow="browse" inTab />;
}
