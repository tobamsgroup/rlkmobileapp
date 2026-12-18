import { IMAGES } from '@/assets/images';
import type { LearningExperience } from '@/constants/pricing';
import { ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { XmlProps } from 'react-native-svg';
import { ICONS } from '@/assets/icons';


// The two learning experiences, as described on "Choose the Right Learning
// Plan" (assets/todo/View Plans/Step1.png, BrowseAndSelect/Mobile Track-6).

export const EXPERIENCES: {
  value: LearningExperience;
  title: string;
  desc: string;
  image: () => ReactNode;
  features: string[];
}[] = [
  {
    value: 'read',
    title: 'Read Only',
    desc: 'A comfortable digital reading experience that builds curiosity and strong reading habits',
    image: () => (<ICONS.BookStackColored/>),
    features: [
      'Read selected books and chapters',
      'Save bookmarks and track reading progress',
      'Choose and assign books to the learner',
    ],
  },
  {
    value: 'read_play',
    title: 'Read + Play & Learn',
    desc: 'Everything in Read Only, with a richer chapter experience that helps children practice and apply ideas',
    image: () => (<ICONS.GameController/>),
    features: [
      'Watch videos and play one game per chapter',
      'Take quizzes and try real world missions',
      'Receive age-appropriate guidance and learning insights',
    ],
  },
];
