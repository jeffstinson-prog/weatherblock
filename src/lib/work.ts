// The photos of our own jobs, read from facts.yaml. Each photo is matched to
// its file in src/assets/work/. A photo listed in the facts with no file, or
// a file nobody listed, stops the build.
import type { ImageMetadata } from 'astro';
import { facts } from '../facts';

const files = import.meta.glob<ImageMetadata>('../assets/work/*.{jpg,png}', { eager: true, import: 'default' });
const byName = new Map(Object.entries(files).map(([path, image]) => [path.split('/').pop()!, image]));

export interface WorkPhoto {
  file: string;
  src: ImageMetadata;
  alt: string;
  caption: string;
}

/** One job in two photos: the work under way, then the finished roof. */
export interface WorkPair {
  during: WorkPhoto;
  after: WorkPhoto;
}

function load(photo: (typeof facts.photos)[number]): WorkPhoto {
  const src = byName.get(photo.file);
  if (!src) throw new Error(`facts.yaml lists the photo "${photo.file}", but src/assets/work/ has no such file.`);
  return { file: photo.file, src, alt: photo.alt, caption: photo.caption };
}

const listed = new Set(facts.photos.map((p) => p.file));
const unlisted = [...byName.keys()].filter((name) => !listed.has(name));
if (unlisted.length > 0) {
  throw new Error(`src/assets/work/ has photos that facts.yaml does not list: ${unlisted.join(', ')}. List them (with the homeowner's OK) or remove them.`);
}

const jobs = [...new Set(facts.photos.filter((p) => p.job).map((p) => p.job))];

export const workPairs: WorkPair[] = jobs.map((job) => {
  const of = (stage: 'during' | 'after') => load(facts.photos.find((p) => p.job === job && p.stage === stage)!);
  return { during: of('during'), after: of('after') };
});

/** Photos that stand on their own. */
export const workPhotos: WorkPhoto[] = facts.photos.filter((p) => !p.job).map(load);

export const hasWork = workPairs.length > 0 || workPhotos.length > 0;
