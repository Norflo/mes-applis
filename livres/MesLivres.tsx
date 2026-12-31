"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BookCover from "@/components/BookCover";
import { CachedImage } from "@/components/CachedImage";
import { getOPDSLocalizedText, personNames } from "@/services/opds/metadata";
import { useLibraryStore } from "@/store/libraryStore";
import { useSettingsStore } from "@/store/settingsStore";
import { navigateToReader } from "@/utils/nav";
import {
  type OPDSCatalog,
  type OPDSFeed,
  type OPDSGroup,
  type OPDSNavigationItem,
  type OPDSPublication,
  SYMBOL,
} from "@/types/opds";

/** L'adresse interne du premier catalogue enregistré. */
export const adresseCatalogue = (catalogues?: OPDSCatalog[]) => {
  const c = catalogues?.find((x) => !x.deletedAt && !x.disabled);
  return c ? `/opds?${new URLSearchParams({ url: c.url, id: c.id })}` : null;
};

/** Retour à la page d'accueil (depuis un livre) ; sans catalogue enregistré, comportement d'origine. */
export const allerAccueil = (
  router: { replace: (adresse: string) => void },
  autrement: () => void,
) => {
  const adresse = adresseCatalogue(
    useSettingsStore.getState().settings?.opdsCatalogs,
  );
  if (adresse) router.replace(adresse);
  else autrement();
};

/** Retour depuis la page d'accueil : l'appli passe en arrière-plan (MainActivity lit ce signal). */
export const passerEnArrierePlan = () => {
  const w = window as Window & { __sortie?: boolean };
  w.__sortie = true;
  setTimeout(() => {
    w.__sortie = false;
  }, 1000);
};

interface RubriquesProps {
  items: OPDSNavigationItem[];
  baseURL: string;
  resolveURL: (url: string, base: string) => string;
  onNavigate: (url: string) => void;
}

type ImageUrl = (url: string, cacheVersion?: string) => Promise<string>;

const COULEURS: Record<string, [string, string]> = {
  "Science-fiction": ["#2563eb", "#0f172a"],
  "Space opera": ["#6d28d9", "#1e1b4b"],
  Fantasy: ["#15803d", "#052e16"],
  Fantastique: ["#7e22ce", "#2e1065"],
  Policier: ["#b45309", "#292524"],
  Thriller: ["#b91c1c", "#1c1917"],
  Romance: ["#db2777", "#500724"],
  Horreur: ["#7f1d1d", "#0c0a09"],
  Aventure: ["#0f766e", "#042f2e"],
  Jeunesse: ["#0284c7", "#0c4a6e"],
  Classiques: ["#92400e", "#451a03"],
};
const AUTRES: [string, string][] = [
  ["#0e7490", "#083344"],
  ["#4d7c0f", "#1a2e05"],
  ["#be123c", "#4c0519"],
  ["#4338ca", "#1e1b4b"],
  ["#a16207", "#422006"],
  ["#475569", "#0f172a"],
];

const PASTILLES = [
  "#7c3aed, #4c1d95",
  "#0891b2, #164e63",
  "#ea580c, #7c2d12",
  "#ca8a04, #713f12",
  "#db2777, #831843",
  "#059669, #064e3b",
  "#2563eb, #1e3a8a",
];

const separe = (titre: string) => {
  const i = titre.indexOf(" ");
  return i > 0 && !/^[\p{L}\d]/u.test(titre)
    ? { icone: titre.slice(0, i), nom: titre.slice(i + 1) }
    : { icone: "", nom: titre };
};

export function RayonRubriques({
  items,
  genres,
  baseURL,
  resolveURL,
  onNavigate,
  onGenerateCachedImageUrl,
}: RubriquesProps & { genres: boolean; onGenerateCachedImageUrl: ImageUrl }) {
  return (
    <div
      className={
        genres
          ? "no-scrollbar grid auto-cols-[10.5rem] grid-flow-col grid-rows-2 gap-3 overflow-x-auto px-4 pb-1"
          : "no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1"
      }
    >
      {items.map((item, i) => {
        const { icone, nom } = separe(item.title || "");
        const ouvre = () => onNavigate(resolveURL(item.href || "", baseURL));
        if (!genres) {
          return (
            <button
              key={item.href}
              type="button"
              onClick={ouvre}
              style={{
                background: `linear-gradient(135deg, ${PASTILLES[i % PASTILLES.length]})`,
              }}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white shadow-sm active:scale-[0.98]"
            >
              <span aria-hidden="true">{icone}</span>
              {nom}
            </button>
          );
        }
        const [clair, fonce] = COULEURS[nom] ?? AUTRES[i % AUTRES.length]!;
        // Le NAS joint à chaque genre le numéro d'un livre : sa vraie couverture illustre la tuile.
        const livre = [item.rel ?? []]
          .flat()
          .find((x) => x.startsWith("vignette-"));
        return (
          <button
            key={item.href}
            type="button"
            onClick={ouvre}
            style={{
              background: `linear-gradient(135deg, ${clair}, ${fonce})`,
            }}
            className="relative h-24 overflow-hidden rounded-xl p-3 text-start text-white shadow-sm active:scale-[0.98]"
          >
            <span className="block max-w-[6rem] text-[0.95rem] leading-tight font-bold">
              {nom}
            </span>
            <span className="mt-0.5 block text-xs text-white/75">
              {item[SYMBOL.SUMMARY]}
            </span>
            {livre ? (
              <span
                aria-hidden="true"
                className="absolute -end-2 top-4 block h-24 w-16 rotate-12 overflow-hidden rounded-sm shadow-lg"
              >
                <CachedImage
                  src={resolveURL(`/opds/vignette/${livre.slice(9)}`, baseURL)}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="64px"
                  onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                />
              </span>
            ) : (
              <span
                aria-hidden="true"
                className="absolute end-1 -bottom-1 text-3xl opacity-80"
              >
                {icone}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Index alphabétique : « Tout », A à Z, « 0-9 ». */
export const sontDesLettres = (items: OPDSNavigationItem[]) =>
  items.length > 3 &&
  items.slice(1).every((x) => /^([A-Z]|0-9)$/.test(x.title || ""));

/** Le NAS joint à chaque rubrique le nom de son affiche (« tuile-… »). */
const affiche = (item: OPDSNavigationItem) =>
  [item.rel ?? []]
    .flat()
    .find((x) => x.startsWith("tuile-"))
    ?.slice(6);

export const ontDesAffiches = (items?: OPDSNavigationItem[]) =>
  !!items?.length && items.every((x) => affiche(x));

/** Son contenu n'est chargé qu'à l'approche de l'écran. */
function Paresseux({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const cadre = useRef<HTMLSpanElement>(null);
  const [proche, setProche] = useState(false);
  useEffect(() => {
    if (proche || !cadre.current) return;
    const o = new IntersectionObserver(
      (e) => e.some((x) => x.isIntersecting) && setProche(true),
      {
        rootMargin: "500px",
      },
    );
    o.observe(cadre.current);
    return () => o.disconnect();
  }, [proche]);
  return (
    <span ref={cadre} className={className}>
      {proche && children}
    </span>
  );
}

type AffichesProps = RubriquesProps & { onGenerateCachedImageUrl: ImageUrl };

/** Thèmes, genres et prix en affiches : le nom entier est écrit sur l'image. */
export function GrilleAffiches({
  items,
  baseURL,
  resolveURL,
  onNavigate,
  onGenerateCachedImageUrl,
}: AffichesProps) {
  return (
    <div className="grid grid-cols-3 gap-3 px-4 sm:grid-cols-5 lg:grid-cols-7">
      {items.map((item) => {
        const { nom } = separe(item.title || "");
        return (
          <button
            key={item.href}
            type="button"
            aria-label={nom}
            onClick={() => onNavigate(resolveURL(item.href || "", baseURL))}
            className="text-center active:scale-[0.98]"
          >
            <Paresseux className="bg-base-200 relative block aspect-2/3 w-full overflow-hidden rounded-xl shadow-md">
              <CachedImage
                src={resolveURL(`/opds/tuile/${affiche(item)}`, baseURL)}
                alt={nom}
                fill
                className="object-cover"
                sizes="180px"
                onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                fallback={
                  <span className="block p-2 pt-6 text-sm font-bold">
                    {nom}
                  </span>
                }
              />
            </Paresseux>
            <span className="text-base-content/70 mt-1 line-clamp-2 block text-xs">
              {item[SYMBOL.SUMMARY]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function GrilleLettres({
  items,
  baseURL,
  resolveURL,
  onNavigate,
  onGenerateCachedImageUrl,
}: AffichesProps) {
  return (
    <div className="grid grid-cols-4 gap-3 px-4 sm:grid-cols-7 lg:grid-cols-10">
      {items.map((item) => {
        const image = affiche(item);
        return (
          <button
            key={item.href}
            type="button"
            aria-label={item.title}
            onClick={() => onNavigate(resolveURL(item.href || "", baseURL))}
            className="bg-base-200 eink-bordered relative flex aspect-square items-center justify-center overflow-hidden rounded-xl text-lg font-semibold shadow-md active:scale-[0.98]"
          >
            {image ? (
              <CachedImage
                src={resolveURL(`/opds/tuile/${image}`, baseURL)}
                alt={item.title || ""}
                fill
                className="object-cover object-[50%_30%]"
                sizes="120px"
                onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                fallback={<span>{item.title}</span>}
              />
            ) : (
              item.title
            )}
          </button>
        );
      })}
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
        .filter(
          (b) => !b.deletedAt && b.progress && b.readingStatus !== "finished",
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 10),
    [library],
  );
  if (livres.length === 0) return null;
  return (
    <section className="mb-6 shrink-0">
      <h2 className="mb-2 px-4 text-lg font-bold">📖 Reprendre la lecture</h2>
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
        {livres.map((livre) => {
          const [page, total] = livre.progress!;
          const lu =
            total > 0 ? Math.min(100, Math.round((page / total) * 100)) : 0;
          return (
            <button
              key={livre.hash}
              type="button"
              onClick={() => navigateToReader(router, [livre.hash])}
              className={`bg-base-200 eink-bordered flex h-32 shrink-0 items-center gap-4 overflow-hidden rounded-2xl p-3 text-start shadow-sm ${
                livres.length === 1 ? "w-full" : "w-[85%] max-w-sm"
              }`}
            >
              <span className="relative block h-26 w-[4.45rem] shrink-0 overflow-hidden rounded-sm shadow-md">
                <BookCover book={livre} mode="grid" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-base leading-tight font-bold">
                  {livre.title.split(" ★ ")[0]}
                </span>
                <span className="text-base-content/60 mt-0.5 line-clamp-1 text-xs">
                  {livre.author}
                </span>
                <span className="mt-2 flex items-center gap-3">
                  <span className="bg-base-300 block h-1.5 flex-1 overflow-hidden rounded-full">
                    <span
                      className="bg-primary block h-full"
                      style={{ width: `${lu}%` }}
                    />
                  </span>
                  <span className="text-base-content/70 text-xs">{lu} %</span>
                  <span className="bg-primary text-primary-content rounded-full px-3 py-1 text-xs font-bold">
                    Continuer
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Le rayon « À la une » est montré en grandes affiches, donc pas une deuxième fois en rayon. */
export const estALaUne = (g?: OPDSGroup) =>
  /à la une/i.test(g?.metadata?.title || "");

/** Grandes affiches en tête de page : suggestions et découvertes du jour, choisies par le NAS. */
export function ALaUne({
  groupes,
  baseURL,
  resolveURL,
  onPublicationSelect,
  onGenerateCachedImageUrl,
}: {
  groupes?: OPDSGroup[];
  baseURL: string;
  resolveURL: (url: string, base: string) => string;
  onPublicationSelect: (groupIndex: number, itemIndex: number) => void;
  onGenerateCachedImageUrl: ImageUrl;
}) {
  const rang = groupes?.findIndex(estALaUne) ?? -1;
  const livres = groupes?.[rang]?.publications ?? [];
  if (livres.length === 0) return null;
  return (
    <section className="mb-7 shrink-0">
      <h2 className="mb-2 px-4 text-lg font-bold">🔥 À la une</h2>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
        {livres.map((livre, i) => {
          const entier = getOPDSLocalizedText(livre.metadata?.title) || "";
          const [titre, note] = entier.split(" ★ ");
          const adresse = livre.images?.[0]?.href;
          const raison = livre.links?.find((l) =>
            [l.rel ?? []].flat().includes("raison"),
          )?.title;
          const image = adresse ? resolveURL(adresse, baseURL) : null;
          return (
            <button
              key={livre.metadata?.id ?? entier}
              type="button"
              onClick={() => onPublicationSelect(rang, i)}
              className="relative h-56 w-[88%] max-w-md shrink-0 snap-center overflow-hidden rounded-2xl bg-neutral-800 text-start text-white shadow-lg"
            >
              <span aria-hidden="true" className="absolute -inset-10 blur-2xl">
                <CachedImage
                  src={image}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="100px"
                  onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                />
              </span>
              <span className="absolute inset-0 bg-gradient-to-r from-black/35 to-black/65" />
              <span className="relative flex h-full items-center gap-4 p-4">
                <span className="relative block h-48 w-[8.2rem] shrink-0 overflow-hidden rounded-md shadow-2xl">
                  <CachedImage
                    src={image}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="132px"
                    onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  {raison && (
                    <span className="mb-1 line-clamp-2 text-xs leading-tight font-semibold text-amber-200">
                      {raison}
                    </span>
                  )}
                  <span className="line-clamp-3 text-lg leading-tight font-bold">
                    {titre}
                  </span>
                  <span className="mt-1 line-clamp-1 text-sm text-white/85">
                    {personNames(livre.metadata?.author).join(", ")}
                  </span>
                  {note && (
                    <span className="mt-3 inline-block rounded-full bg-amber-400 px-3 py-1 text-sm font-bold text-black">
                      ★ {note}
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** Le NAS joint à chaque livre d'une série un lien « serie » dont le titre est « tome|nom de la série ». */
const lienSerie = (livre?: OPDSPublication | null) => {
  const lien = livre?.links?.find((l) =>
    [l.rel ?? []].flat().includes("serie"),
  );
  const coupe = lien?.title?.indexOf("|") ?? -1;
  if (!lien?.href || coupe < 0) return null;
  return {
    href: lien.href,
    tome: lien.title!.slice(0, coupe),
    nom: lien.title!.slice(coupe + 1),
  };
};

export interface FluxSerie {
  feed: OPDSFeed;
  baseURL: string;
}

/** Dans la fiche d'un livre : tous les tomes de sa série, dans l'ordre, à un geste. */
export function TomesSerie({
  publication,
  baseURL,
  resolveURL,
  lireSerie,
  onTome,
  onGenerateCachedImageUrl,
}: {
  publication: OPDSPublication;
  baseURL: string;
  resolveURL: (url: string, base: string) => string;
  lireSerie: (url: string) => Promise<FluxSerie | null>;
  onTome: (url: string, serie: FluxSerie, rang: number) => void;
  onGenerateCachedImageUrl: ImageUrl;
}) {
  const ici = lienSerie(publication);
  const url = ici ? resolveURL(ici.href, baseURL) : "";
  const [lu, setLu] = useState<{ url: string; serie: FluxSerie } | null>(null);
  useEffect(() => {
    if (!url) return;
    let parti = false;
    void lireSerie(url).then((serie) => {
      if (!parti && serie) setLu({ url, serie });
    });
    return () => {
      parti = true;
    };
  }, [url, lireSerie]);

  if (!ici) return null;
  const serie = lu?.url === url ? lu.serie : null;
  const livres = serie?.feed.publications ?? [];
  if (serie && livres.length < 2) return null;
  // Un numéro porté par plusieurs livres est douteux (souvent un « 1 » par défaut) : on montre alors le titre seul.
  // Le même tome en français et en anglais porte normalement le même numéro : on compare langue par langue.
  const cleTome = (l: OPDSPublication) =>
    `${lienSerie(l)?.tome}|${[l.metadata?.language ?? ""].flat().join()}`;
  const tomes = livres.map(cleTome);
  const seul = (l: OPDSPublication) =>
    !!lienSerie(l)?.tome && tomes.filter((t) => t === cleTome(l)).length === 1;
  return (
    // « relative z-10 » : la fiche envoyée par le NAS pose une bande invisible au-dessus d'elle (toucher la couverture
    // = plein écran) ; sans cela, elle recouvre les tomes de gauche et ouvre la couverture du livre affiché.
    <section className="relative z-10 -mx-6 pb-6">
      <h2 className="mb-2 px-6 text-base leading-tight font-bold">
        📚 {ici.nom}
        <span className="text-base-content/60 text-sm font-normal">
          {serie ? ` · ${livres.length} livres` : ""}
        </span>
      </h2>
      <div className="no-scrollbar flex min-h-44 gap-3 overflow-x-auto px-6 pt-1 pb-1">
        {serie &&
          livres.map((livre, i) => {
            const [titre, note] = (
              getOPDSLocalizedText(livre.metadata?.title) || ""
            ).split(" ★ ");
            const adresse = livre.images?.[0]?.href;
            const actuel = livre.metadata?.id === publication.metadata?.id;
            return (
              <button
                key={livre.metadata?.id ?? i}
                type="button"
                aria-current={actuel}
                disabled={actuel}
                onClick={() => onTome(url, serie, i)}
                className="w-24 shrink-0 text-start active:scale-[0.98]"
              >
                <Paresseux
                  className={`bg-base-200 relative block aspect-28/41 w-full overflow-hidden rounded-md shadow-md ${
                    actuel ? "ring-primary ring-3" : ""
                  }`}
                >
                  <CachedImage
                    src={adresse ? resolveURL(adresse, serie.baseURL) : null}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="96px"
                    onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                  />
                </Paresseux>
                <span className="mt-1.5 block text-xs font-bold">
                  {seul(livre) && `Tome ${lienSerie(livre)?.tome}`}
                  {note && (
                    <span className="text-base-content/70 font-normal">
                      {" "}
                      ★ {note.split(" ")[0]}
                    </span>
                  )}
                </span>
                <span className="text-base-content/70 line-clamp-2 block text-xs leading-tight">
                  {actuel ? "Ce livre" : titre}
                </span>
              </button>
            );
          })}
      </div>
    </section>
  );
}
