import { staticFile } from 'remotion';

export interface CharStrokeData {
  strokes: string[];
  medians: number[][][];
}

let mmahCache: Record<string, CharStrokeData> | null = null;
let animCache: Record<string, CharStrokeData> | null = null;
let mmahLoading: Promise<void> | null = null;
let animLoading: Promise<void> | null = null;

const loadJson = (file: string): Promise<Record<string, CharStrokeData>> =>
  fetch(staticFile(file)).then((r) => r.json());

export const preloadStrokeData = (): Promise<void> => {
  if (mmahCache) return Promise.resolve();
  if (mmahLoading) return mmahLoading;
  mmahLoading = loadJson('chinese-strokes.json').then((data) => { mmahCache = data; });
  return mmahLoading;
};

export const preloadAnimCJK = (): Promise<void> => {
  if (animCache) return Promise.resolve();
  if (animLoading) return animLoading;
  animLoading = loadJson('animcjk-strokes.json').then((data) => { animCache = data; });
  return animLoading;
};

export const preloadAll = (): Promise<[void, void]> =>
  Promise.all([preloadStrokeData(), preloadAnimCJK()]);

export const getStrokeData = (char: string): CharStrokeData | undefined =>
  mmahCache?.[char] ?? animCache?.[char];

export const getStrokes = (char: string): string[] | undefined =>
  mmahCache?.[char]?.strokes ?? animCache?.[char]?.strokes;

export const getMedians = (char: string): number[][][] | undefined =>
  mmahCache?.[char]?.medians ?? animCache?.[char]?.medians;

export const getMmhStrokes = (char: string): string[] | undefined =>
  mmahCache?.[char]?.strokes;

export const getAnimStrokes = (char: string): string[] | undefined =>
  animCache?.[char]?.strokes;

export const isDataLoaded = (): boolean => mmahCache !== null;
export const isAnimLoaded = (): boolean => animCache !== null;
