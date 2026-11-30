import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../utils/constants';

/**
 * A favorite captures an entire ARENA, with all its subcourts cached inline.
 * This means opening the app and showing the favorites list does NOT require
 * a /arena network request — the user can pick a subcourt offline.
 */
export interface FavoriteArena {
  id: string; // unique: `${stateId}:${cityId}:${arenaName}`
  stateId: string; // e.g. 'mg'
  stateLabel: string; // e.g. 'MG'
  cityId: string; // e.g. 'belohorizonte'
  cityLabel: string; // e.g. 'Belo Horizonte'
  arenaId: string | number;
  arenaName: string; // e.g. 'Shark Arena'
  subCourts: string[]; // ['Quadra 1', 'Quadra 2', ...] — cached at save time
  savedAt: number; // epoch ms
}

interface FavoritesContextData {
  favorites: FavoriteArena[];
  defaultFavoriteId: string | null;
  loading: boolean;
  addFavorite: (arena: Omit<FavoriteArena, 'id' | 'savedAt'>) => Promise<FavoriteArena>;
  removeFavorite: (id: string) => Promise<void>;
  setDefaultFavorite: (id: string) => Promise<void>;
  getDefaultFavorite: () => FavoriteArena | null;
}

const FavoritesContext = createContext<FavoritesContextData>({} as FavoritesContextData);

function buildFavoriteId(arena: Pick<FavoriteArena, 'stateId' | 'cityId' | 'arenaName'>) {
  return `${arena.stateId}:${arena.cityId}:${arena.arenaName}`;
}

export const FavoritesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<FavoriteArena[]>([]);
  const [defaultFavoriteId, setDefaultFavoriteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [rawFavs, rawDefault] = await AsyncStorage.multiGet([
          STORAGE_KEYS.FAVORITE_ARENAS,
          STORAGE_KEYS.DEFAULT_FAVORITE_ID,
        ]);
        if (rawFavs[1]) {
          const parsed = JSON.parse(rawFavs[1]) as FavoriteArena[];
          setFavorites(parsed);
        }
        if (rawDefault[1]) setDefaultFavoriteId(rawDefault[1]);
      } catch (err) {
        console.warn('Failed to load favorites', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistFavorites = useCallback(async (next: FavoriteArena[]) => {
    setFavorites(next);
    await AsyncStorage.setItem(STORAGE_KEYS.FAVORITE_ARENAS, JSON.stringify(next));
  }, []);

  const persistDefault = useCallback(async (id: string | null) => {
    setDefaultFavoriteId(id);
    if (id) {
      await AsyncStorage.setItem(STORAGE_KEYS.DEFAULT_FAVORITE_ID, id);
    } else {
      await AsyncStorage.removeItem(STORAGE_KEYS.DEFAULT_FAVORITE_ID);
    }
  }, []);

  const addFavorite = useCallback(
    async (arena: Omit<FavoriteArena, 'id' | 'savedAt'>) => {
      const id = buildFavoriteId(arena);
      const withId: FavoriteArena = { ...arena, id, savedAt: Date.now() };
      const existing = favorites.find((f) => f.id === id);
      let next: FavoriteArena[];
      if (existing) {
        // Refresh subCourts in case they changed server-side.
        next = favorites.map((f) => (f.id === id ? withId : f));
      } else {
        next = [...favorites, withId];
      }
      await persistFavorites(next);
      if (!defaultFavoriteId) await persistDefault(id);
      return withId;
    },
    [favorites, defaultFavoriteId, persistFavorites, persistDefault],
  );

  const removeFavorite = useCallback(
    async (id: string) => {
      const next = favorites.filter((f) => f.id !== id);
      await persistFavorites(next);
      if (defaultFavoriteId === id) {
        await persistDefault(next.length > 0 ? next[0].id : null);
      }
    },
    [favorites, defaultFavoriteId, persistFavorites, persistDefault],
  );

  const setDefaultFavorite = useCallback(
    async (id: string) => {
      await persistDefault(id);
    },
    [persistDefault],
  );

  const getDefaultFavorite = useCallback(() => {
    if (!favorites.length) return null;
    return favorites.find((f) => f.id === defaultFavoriteId) ?? favorites[0];
  }, [favorites, defaultFavoriteId]);

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        defaultFavoriteId,
        loading,
        addFavorite,
        removeFavorite,
        setDefaultFavorite,
        getDefaultFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
