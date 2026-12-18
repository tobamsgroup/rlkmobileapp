import { z } from 'zod';

// A learner's name is asked as first and last name, and sent to the backend
// as one "First Last" string (its rule: letters only, one space).

const part = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^[a-zA-Z]+$/, `${label} can only contain letters`);

export const firstNameField = part('First name');
export const lastNameField = part('Last name');

/** "First Last", as the backend stores it. */
export const fullName = (firstName: string, lastName: string) =>
  `${firstName.trim()} ${lastName.trim()}`;

/** A stored "First Last" back into its two fields. */
export const splitName = (name: string) => {
  const [firstName = '', ...rest] = name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(' ') };
};
