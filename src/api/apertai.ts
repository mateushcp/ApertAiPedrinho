const BASE_URL = 'https://apertai.uc.r.appspot.com';

export interface Arena {
  id: string | number;
  name: string;
  subCourts: string[];
}

export interface VideoHourEntry {
  hour: number;
  // backend returns additional fields; we only care about the hour for mobile
  [key: string]: any;
}

export interface VideoItem {
  videoUrl: string;
  thumbnailUrl?: string;
  time: string;
  [key: string]: any;
}

function stripSpaces(value: string) {
  return value.replace(/\s/g, '');
}

/** GET /arena?city=<city> — returns arenas (with their subCourts) for the given city. */
export async function getArenas(city: string): Promise<Arena[]> {
  const res = await fetch(`${BASE_URL}/arena?city=${encodeURIComponent(city)}`);
  if (!res.ok) throw new Error(`Erro ao buscar arenas (${res.status})`);
  return res.json();
}

/** GET /videos/hours — returns the list of hours that have videos for that court/date. */
export async function getVideoHours(params: {
  state: string;
  city: string;
  arenaName: string;
  date: string; // yyyy-mm-dd
  subcourt: string;
}): Promise<VideoHourEntry[] | number[]> {
  const { state, city, arenaName, date, subcourt } = params;
  const url = `${BASE_URL}/videos/hours?state=${encodeURIComponent(state)}&city=${encodeURIComponent(
    city,
  )}&name=${encodeURIComponent(arenaName)}&date=${encodeURIComponent(date)}&subcourt=${encodeURIComponent(
    stripSpaces(subcourt),
  )}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erro ao buscar horários (${res.status})`);
  return res.json();
}

/** GET /videos/byhour — returns the list of videos for the selected hour. */
export async function getVideosByHour(params: {
  state: string;
  city: string;
  arenaName: string;
  date: string;
  subcourt: string;
  hour: number;
}): Promise<VideoItem[]> {
  const { state, city, arenaName, date, subcourt, hour } = params;
  const url = `${BASE_URL}/videos/byhour?state=${encodeURIComponent(state)}&city=${encodeURIComponent(
    city,
  )}&name=${encodeURIComponent(arenaName)}&date=${encodeURIComponent(date)}&subcourt=${encodeURIComponent(
    stripSpaces(subcourt),
  )}&hour=${hour}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erro ao buscar vídeos (${res.status})`);
  return res.json();
}
