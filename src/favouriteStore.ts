import {
  addFavourite,
  parseFavourites,
  removeFavourite,
  updateFavourite,
  type Favourite,
} from './favourites';
import { useStoredList } from './storedList';

/** The favourites, kept on the device. */
export function useFavourites() {
  const [favourites, setFavourites] = useStoredList('favourites', parseFavourites);

  return {
    list: favourites,
    add: (favourite: Favourite) => setFavourites((list) => addFavourite(list, favourite)),
    update: (recipient: string, favourite: Favourite) =>
      setFavourites((list) => updateFavourite(list, recipient, favourite)),
    remove: (recipient: string) => setFavourites((list) => removeFavourite(list, recipient)),
  };
}

export type Favourites = ReturnType<typeof useFavourites>;
