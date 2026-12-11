import { recipientError } from './validation';

/** A recipient the user saved by hand. The number identifies it: none is saved twice. */
export type Favourite = {
  name: string;
  recipient: string;
};

export type FavouriteValidation = {
  name?: string;
  recipient?: string;
  valid: boolean;
};

const nameRequired = 'الاسم مطلوب';

/** The name is required, and the number follows the rules of the recipient field. */
export function validateFavourite({ name, recipient }: Favourite): FavouriteValidation {
  const nameError = name.trim() === '' ? nameRequired : undefined;
  const numberError = recipientError(recipient);

  return {
    ...(nameError !== undefined ? { name: nameError } : {}),
    ...(numberError !== undefined ? { recipient: numberError } : {}),
    valid: nameError === undefined && numberError === undefined,
  };
}

function toFavourite({ name, recipient }: Favourite): Favourite {
  return { name: name.trim(), recipient };
}

export function findFavourite(
  list: readonly Favourite[],
  recipient: string,
): Favourite | undefined {
  return list.find((item) => item.recipient === recipient);
}

/** Leaves the list alone when the number is already saved. */
export function addFavourite(list: readonly Favourite[], favourite: Favourite): Favourite[] {
  return findFavourite(list, favourite.recipient) ? [...list] : [...list, toFavourite(favourite)];
}

/**
 * Replaces the favourite saved under `recipient`. Leaves the list alone when the new
 * number belongs to another favourite.
 */
export function updateFavourite(
  list: readonly Favourite[],
  recipient: string,
  favourite: Favourite,
): Favourite[] {
  const taken =
    favourite.recipient !== recipient && findFavourite(list, favourite.recipient) !== undefined;
  return list.map((item) =>
    !taken && item.recipient === recipient ? toFavourite(favourite) : item,
  );
}

export function removeFavourite(list: readonly Favourite[], recipient: string): Favourite[] {
  return list.filter((item) => item.recipient !== recipient);
}

function isFavourite(value: unknown): value is Favourite {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { name, recipient } = value as Record<string, unknown>;
  return (
    typeof name === 'string' &&
    typeof recipient === 'string' &&
    validateFavourite({ name, recipient }).valid
  );
}

/** Reads a saved list, dropping anything this version of the app cannot use. */
export function parseFavourites(json: string | null): Favourite[] {
  let saved: unknown;
  try {
    saved = JSON.parse(json ?? '[]');
  } catch {
    return [];
  }
  return Array.isArray(saved) ? saved.filter(isFavourite).reduce(addFavourite, []) : [];
}
