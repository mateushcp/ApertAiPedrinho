export const STORAGE_KEYS = {
  FAVORITE_ARENAS: '@apertai:favoriteArenas',
  DEFAULT_FAVORITE_ID: '@apertai:defaultFavoriteId',
} as const;

export interface StateOption {
  id: string;
  value: string;
}

export interface CityOption {
  id: string;
  value: string;
}

export const OPTIONS_STATE: StateOption[] = [
  { id: 'mg', value: 'MG' },
  { id: 'ba', value: 'BA' },
];

export const CITIES_BY_STATE: Record<string, CityOption[]> = {
  mg: [
    { id: 'belohorizonte', value: 'Belo Horizonte' },
    { id: 'diamantina', value: 'Diamantina' },
    { id: 'setelagoas', value: 'Sete Lagoas' },
    { id: 'perdoes', value: 'Perdões' },
    { id: 'itamarandiba', value: 'Itamarandiba' },
  ],
  ba: [{ id: 'Jequie', value: 'Jequié' }],
};

export const COLORS = {
  background: '#0a0a0a',
  backgroundCard: '#171717',
  backgroundElevated: '#1f1f1f',
  border: '#27272a',
  text: '#fafafa',
  textMuted: '#a1a1aa',
  textSubtle: '#71717a',
  primary: '#e57605',
  primaryLight: '#f29b2a',
  error: '#f87171',
  success: '#22c55e',
} as const;
