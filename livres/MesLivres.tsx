'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import BookCover from '@/components/BookCover';
import { useLibraryStore } from '@/store/libraryStore';
import { navigateToReader } from '@/utils/nav';
import { type OPDSCatalog, type OPDSNavigationItem, SYMBOL } from '@/types/opds';

/** L'adresse interne du premier catalogue enregistré. */
export const adresseCatalogue = (catalogues?: OPDSCatalog[]) => {
  const c = catalogues?.find((x) => !x.deletedAt && !x.disabled);
  return c ? `/opds?${new URLSearchParams({ url: c.url, id: c.id })}` : null;
};

interface RubriquesProps {
  items: OPDSNavigationItem[];
  baseURL: string;
  resolveURL: (url: string, base: string) => string;
  onNavigate: (url: string) => void;
}

const COULEURS: Record<string, [string, string]> = {
  'Science-fiction': ['#2563eb', '#0f172a'],
  'Space opera': ['#6d28d9', '#1e1b4b'],
  Fantasy: ['#15803d', '#052e16'],
  Fantastique: ['#7e22ce', '#2e1065'],
  Policier: ['#b45309', '#292524'],
  Thriller: ['#b91c1c', '#1c1917'],
  Romance: ['#db2777', '#500724'],
  Horreur: ['#7f1d1d', '#0c0a09'],
  Aventure: ['#0f766e', '#042f2e'],
  Jeunesse: ['#0284c7', '#0c4a6e'],
  Classiques: ['#92400e', '#451a03'],
};
const AUTRES: [string, string][] = [
  ['#0e7490', '#083344'],
  ['#4d7c0f', '#1a2e05'],
  ['#be123c', '#4c0519'],
  ['#4338ca', '#1e1b4b'],
  ['#a16207', '#422006'],
  ['#475569', '#0f172a'],
];

const separe = (titre: string) => {
  const i = titre.indexOf(' ');
  return i > 0 && !/^[\p{L}\d]/u.test(titre)
    ? { icone: titre.slice(0, i), nom: titre.slice(i + 1) }
    : { icone: '', nom: titre };
};

export function RayonRubriques({
  items,
  genres,
  baseURL,
  resolveURL,
  onNavigate,
}: RubriquesProps & { genres: boolean }) {
  return (
    <div
      className={
        genres
          ? 'no-scrollbar grid auto-cols-[8.5rem] grid-flow-col grid-rows-2 gap-3 overflow-x-auto px-4 pb-1'
          : 'no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1'
      }
    >
      {items.map((item, i) => {
        const { icone, nom } = separe(item.title || '');
        const ouvre = () => onNavigate(resolveURL(item.href || '', baseURL));
        if (!genres) {
          return (
            <button
              key={item.href}
              type='button'
              onClick={ouvre}
              className='bg-base-200 hover:bg-base-300 eink-bordered flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium'
            >
              <span aria-hidden='true'>{icone}</span>
              {nom}
            </button>
          );
        }
        const [clair, fonce] = COULEURS[nom] ?? AUTRES[i % AUTRES.length]!;
        return (
          <button
            key={item.href}
            type='button'
            onClick={ouvre}
            style={{ background: `linear-gradient(135deg, ${clair}, ${fonce})` }}
            className='relative h-20 overflow-hidden rounded-xl p-3 text-start text-white shadow-sm active:scale-[0.98]'
          >
            <span className='block text-sm leading-tight font-bold'>{nom}</span>
            <span className='mt-0.5 block text-xs text-white/75'>{item[SYMBOL.SUMMARY]}</span>
            <span aria-hidden='true' className='absolute end-1 -bottom-1 text-3xl opacity-80'>
              {icone}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Index alphabétique : « Tout », A à Z, « 0-9 ». */
export const sontDesLettres = (items: OPDSNavigationItem[]) =>
  items.length > 3 && items.slice(1).every((x) => /^([A-Z]|0-9)$/.test(x.title || ''));

export function GrilleLettres({ items, baseURL, resolveURL, onNavigate }: RubriquesProps) {
  return (
    <div className='grid grid-cols-5 gap-3 px-4 sm:grid-cols-7 lg:grid-cols-10'>
      {items.map((item) => (
        <button
          key={item.href}
          type='button'
          onClick={() => onNavigate(resolveURL(item.href || '', baseURL))}
          className='bg-base-200 hover:bg-base-300 eink-bordered flex h-14 items-center justify-center rounded-xl text-lg font-semibold'
        >
          {item.title}
        </button>
      ))}
    </div>
  );
}

/** Les livres commencés, du plus récent au plus ancien. */
export function LecturesEnCours() {
  const router = useRouter();
  const library = useLibraryStore((s) => s.library);
  const livres = useMemo(
    () =>
      library
        .filter((b) => !b.deletedAt && b.progress && b.readingStatus !== 'finished')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 10),
    [library],
  );
  if (livres.length === 0) return null;
  return (
    <section className='mb-6 shrink-0'>
      <h2 className='mb-2 px-4 text-lg font-bold'>📖 Reprendre la lecture</h2>
      <div className='no-scrollbar flex gap-4 overflow-x-auto px-4 pb-1'>
        {livres.map((livre) => {
          const [page, total] = livre.progress!;
          const lu = total > 0 ? Math.min(100, Math.round((page / total) * 100)) : 0;
          return (
            <button
              key={livre.hash}
              type='button'
              onClick={() => navigateToReader(router, [livre.hash])}
              className='w-28 shrink-0 text-start'
            >
              <div className='relative aspect-28/41 w-full overflow-hidden rounded-sm shadow-md'>
                <BookCover book={livre} mode='grid' />
              </div>
              <div className='bg-base-300 mt-2 h-1 w-full overflow-hidden rounded-full'>
                <div className='bg-primary h-full' style={{ width: `${lu}%` }} />
              </div>
              <span className='mt-1 line-clamp-1 text-sm font-semibold'>{livre.title}</span>
              <span className='text-base-content/60 block text-xs'>{lu} % lu</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
