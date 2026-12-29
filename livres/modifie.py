#!/usr/bin/env python3
"""Transforme Readest en « Mes livres » : ouverture directe sur le catalogue et page d'accueil redessinée.
Chaque repère doit exister une seule fois : si Readest change trop, la fabrication s'arrête au lieu de donner une appli cassée."""
import pathlib, shutil, subprocess, sys
A = pathlib.Path(sys.argv[1]) / 'apps/readest-app'
ICI = pathlib.Path(__file__).parent

def change(fichier, *paires, fois=1):
    f = A / fichier; s = f.read_text('utf-8')
    for avant, apres in paires:
        n = s.count(avant)
        if n != fois: sys.exit(f'{fichier} : repère trouvé {n} fois : {avant[:70]!r}')
        s = s.replace(avant, apres)
    f.write_text(s, 'utf-8')

shutil.copy(ICI / 'MesLivres.tsx', A / 'src/app/opds/components/MesLivres.tsx')

# 1) Au lancement, on arrive directement dans le catalogue (sauf si un livre est ouvert depuis une autre appli).
change('src/app/library/page.tsx',
  ("const LibraryPageContent = (", "// « Mes livres » : une seule ouverture directe par lancement de l'appli.\nlet dejaOuvert = false;\n\nconst LibraryPageContent = ("),
  ("      setCheckLastOpenBooks(opened);\n\n", """      setCheckLastOpenBooks(opened);

      if (!dejaOuvert) {
        dejaOuvert = true;
        const adresse = adresseCatalogue(settings.opdsCatalogs);
        if (!opened && adresse) router.push(adresse);
        else if (!opened && library.length === 0) setShowCatalogManager(true);
      }

"""),
  ("  const handleShowOPDSDialog = () => {\n", """  const handleOuvrirCatalogue = () => {
    const adresse = adresseCatalogue(settings.opdsCatalogs);
    if (adresse) router.push(adresse);
    else setShowCatalogManager(true);
  };

  const handleShowOPDSDialog = () => {
"""),
  ("        <LibraryHeader\n", "        <LibraryHeader\n          onOuvrirCatalogue={handleOuvrirCatalogue}\n"),
  ("import LibraryHeader from './components/LibraryHeader';\n", "import LibraryHeader from './components/LibraryHeader';\nimport { adresseCatalogue } from '@/app/opds/components/MesLivres';\n"))

# 2) Bouton « Mes livres » dans l'écran des livres téléchargés.
change('src/app/library/components/LibraryHeader.tsx',
  ("  onOpenCatalogManager: () => void;\n", "  onOpenCatalogManager: () => void;\n  onOuvrirCatalogue?: () => void;\n"),
  ("  onOpenCatalogManager,\n  onOpenFeeds,\n  onToggleSelectMode,", "  onOpenCatalogManager,\n  onOuvrirCatalogue,\n  onOpenFeeds,\n  onToggleSelectMode,"),
  ("import { PiPlus } from 'react-icons/pi';\n", "import { PiBooks, PiPlus } from 'react-icons/pi';\n"),
  ("""          <div className='flex h-full items-center gap-x-2 sm:gap-x-4'>
            <Dropdown
              label={_('View Menu')}""", """          <div className='flex h-full items-center gap-x-2 sm:gap-x-4'>
            <button
              type='button'
              onClick={onOuvrirCatalogue}
              aria-label='Toute ma bibliothèque'
              title='Toute ma bibliothèque'
              className='btn btn-ghost touch-target h-8 min-h-8 w-8 p-0'
            >
              <PiBooks role='none' className='h-6 w-6' />
            </button>
            <Dropdown
              label={_('View Menu')}"""))

# 3) La croix ramène aux livres téléchargés, sans repasser par la fenêtre des catalogues.
change('src/app/opds/utils/opdsClose.ts', ("  merged.set('opds', 'true');\n", "  merged.delete('opds');\n"))

# 4) Le clavier ne s'ouvre plus tout seul sur la moitié de l'écran.
change('src/app/opds/components/Navigation.tsx', ("""  useEffect(() => {
    if (hasSearch && inputRef.current) {
      inputRef.current.focus();
    }
  }, [hasSearch]);

""", ""),
  ("placeholder={_('Search in OPDS Catalog...')}", "placeholder='Chercher un livre, un auteur…'"))

# 5) Page d'accueil : lectures en cours, rubriques en pastilles, genres en tuiles de couleur ; thèmes, genres, prix et lettres en affiches.
change('src/app/opds/components/FeedView.tsx',
  ("import { NavigationCard } from './NavigationCard';\n", "import { NavigationCard } from './NavigationCard';\nimport { ALaUne, estALaUne, GrilleAffiches, GrilleLettres, LecturesEnCours, ontDesAffiches, RayonRubriques, sontDesLettres } from './MesLivres';\n"),
  ("  listView?: boolean;\n}\n\nconst gridClassName", "  listView?: boolean;\n  accueil?: boolean;\n}\n\nconst gridClassName"),
  ("  listView = false,\n}: FeedViewProps) {", "  listView = false,\n  accueil = false,\n}: FeedViewProps) {"),
  ("""            <section className='opds-navigation shrink-0 pb-6'>
              <div className={navigationClassName}>
""", """            <section className='opds-navigation shrink-0 pb-6'>
              {sontDesLettres(feed.navigation) && (
                <GrilleLettres
                  items={feed.navigation}
                  baseURL={baseURL}
                  resolveURL={resolveURL}
                  onNavigate={onNavigate}
                  onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                />
              )}
              <div className={sontDesLettres(feed.navigation) ? 'hidden' : navigationClassName}>
"""),
  ("        {downloadable.size > 0 &&\n          (selected ? (", "        {!accueil &&\n          downloadable.size > 0 &&\n          (selected ? ("),
  ("""          {/* Groups */}
""", """          {accueil && !listView && <LecturesEnCours />}
          {accueil && !listView && (
            <ALaUne
              groupes={feed.groups}
              baseURL={baseURL}
              resolveURL={resolveURL}
              onPublicationSelect={onPublicationSelect}
              onGenerateCachedImageUrl={onGenerateCachedImageUrl}
            />
          )}

          {/* Groups */}
"""),
  ("className={`shrink-0 ${useCarousel ? 'mb-6' : 'mb-12'}`}", "className={`shrink-0 ${useCarousel ? 'mb-6' : 'mb-12'} ${accueil && estALaUne(group) ? 'hidden' : ''}`}"),
  ("""                {group.navigation &&
                  (useCarousel ? (
""", """                {group.navigation &&
                  (accueil ? (
                    <RayonRubriques
                      items={group.navigation}
                      genres={group.metadata?.title === 'Genres'}
                      baseURL={baseURL}
                      resolveURL={resolveURL}
                      onNavigate={onNavigate}
                      onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                    />
                  ) : ontDesAffiches(group.navigation) ? (
                    <GrilleAffiches
                      items={group.navigation}
                      baseURL={baseURL}
                      resolveURL={resolveURL}
                      onNavigate={onNavigate}
                      onGenerateCachedImageUrl={onGenerateCachedImageUrl}
                    />
                  ) : useCarousel ? (
"""),
  # Sur une page d'affiches, « Tout afficher » ne ferait que rouvrir la même page.
  ("        {group.links && group.links.length > 0 && (\n", "        {!(!accueil && ontDesAffiches(group.navigation)) && group.links && group.links.length > 0 && (\n"),
  ("<div data-carousel-item className='w-32 pe-4'>", "<div data-carousel-item className={accueil ? 'w-40 pe-4' : 'w-32 pe-4'}>"))
change('src/app/opds/page.tsx',
  ("          onAddCatalog={handleOpenAddCatalog}\n          listView=", "          listView="),
  ("            listView={listView}\n          />", "            listView={listView}\n            accueil={!!state.startURL && state.currentURL === state.startURL}\n          />"))

# 5 bis) Fermer un livre ramène à la page d'accueil, jamais à la fiche du livre ni à la liste des livres téléchargés.
change('src/app/reader/components/Reader.tsx',
  ("import { useSettingsStore } from '@/store/settingsStore';\n", "import { useSettingsStore } from '@/store/settingsStore';\nimport { allerAccueil } from '@/app/opds/components/MesLivres';\n"),
  ("{ onClose: () => router.back() }", "{\n        onClose: () => allerAccueil(router, () => router.back()),\n      }"))
change('src/app/reader/components/ReaderContent.tsx',
  ("import { useSettingsStore } from '@/store/settingsStore';\n", "import { useSettingsStore } from '@/store/settingsStore';\nimport { allerAccueil } from '@/app/opds/components/MesLivres';\n"),
  ("const libraryArrived = () => !!document.querySelector('.bookshelf');", "const libraryArrived = () => !!document.querySelector('.bookshelf, .opds-page');"),
  ("    navigateToLibrary(router, '', undefined, true);\n", "    allerAccueil(router, () => navigateToLibrary(router, '', undefined, true));\n"))
# Sur la page d'accueil, le geste retour met l'appli en arrière-plan. Sans connexion, on garde l'accès aux livres téléchargés.
change('src/app/opds/page.tsx',
  ("import { FeedView } from './components/FeedView';\n", "import { FeedView } from './components/FeedView';\nimport { LecturesEnCours, passerEnArrierePlan } from './components/MesLivres';\n"),
  ("    if (historyIndexRef.current > 0) {\n      handleBack();", "    const surAccueil =\n      viewMode === 'feed' && !!state.startURL && state.currentURL === state.startURL;\n    if (surAccueil && appService?.isAndroidApp) {\n      passerEnArrierePlan();\n    } else if (historyIndexRef.current > 0) {\n      handleBack();"),
  ("    } else {\n      stashOPDSReturnTarget(searchParams);\n      closeOPDSBrowser(router, searchParams);\n    }", "    } else if (state.startURL && state.currentURL !== state.startURL) {\n      handleGoStart();\n    } else if (appService?.isAndroidApp) {\n      passerEnArrierePlan();\n    } else {\n      stashOPDSReturnTarget(searchParams);\n      closeOPDSBrowser(router, searchParams);\n    }"),
  ("        'bg-base-100 flex h-screen select-none flex-col',", "        'opds-page bg-base-100 flex h-screen select-none flex-col',"),
  ("""              stashOPDSReturnTarget(searchParams);
              router.back();
            }, 5000);""", """              closeOPDSBrowser(router, searchParams);
            }, 5000);"""),
  ("""          <div className='flex h-full items-center justify-center'>
            <div className='max-w-md text-center'>
              <h1 className='text-error""", """          <div className='flex min-h-full flex-col justify-center gap-6 py-6'>
            <LecturesEnCours />
            <div className='mx-auto max-w-md px-4 text-center'>
              <h1 className='text-error"""),
  ("""                {_('Reload Page')}
              </button>
""", """                {_('Reload Page')}
              </button>
              <button
                className='btn btn-ghost ms-2'
                onClick={() => closeOPDSBrowser(router, searchParams)}
              >
                Mes livres téléchargés
              </button>
"""))
# 5 ter) Fiche d'un livre : les autres tomes de sa série, juste sous la couverture et le bouton de téléchargement.
change('src/app/opds/components/PublicationView.tsx',
  ("import { useEffect, useMemo, useState } from 'react';\n", "import { type ReactNode, useEffect, useMemo, useState } from 'react';\n"),
  ("interface PublicationViewProps {\n", "interface PublicationViewProps {\n  serie?: ReactNode;\n"),
  ("export function PublicationView({\n", "export function PublicationView({\n  serie,\n"),
  ("      <div className='max-w-xl items-start space-y-6'>\n        {/* Description */}", "      {serie}\n\n      <div className='max-w-xl items-start space-y-6'>\n        {/* Description */}"))
change('src/app/opds/page.tsx',
  ("import { LecturesEnCours, passerEnArrierePlan } from './components/MesLivres';\n", "import {\n  type FluxSerie,\n  LecturesEnCours,\n  passerEnArrierePlan,\n  TomesSerie,\n} from './components/MesLivres';\n"),
  ("  // When a publication is listed in summary form but advertises", """  const lireSerie = useCallback(async (adresse: string): Promise<FluxSerie | null> => {
    try {
      let serie: FluxSerie | null = null;
      let suite: string | undefined = adresse;
      for (let page = 0; suite && page < 8; page++) {
        const { username, password, customHeaders } = getOPDSCatalogAuth(getCatalogAuth(), suite);
        const res: Response = await fetchWithAuth(
          suite,
          username,
          password,
          isWebAppPlatform(),
          {},
          customHeaders,
          allowsSelfSignedCertAt(certOwnerRef.current, suite),
        );
        if (!res.ok) break;
        const feed = getFeed(parseOPDSXML(await res.text())) as OPDSFeed;
        if (serie) {
          serie.feed.publications = [
            ...(serie.feed.publications ?? []),
            ...(feed.publications ?? []),
          ];
        } else {
          serie = { feed, baseURL: res.url };
        }
        const lien = feed.links?.find((l) => [l.rel ?? []].flat().includes('next'))?.href;
        suite = lien ? resolveURL(lien, res.url) : undefined;
      }
      return serie;
    } catch (e) {
      console.warn('Tomes de la série :', e);
      return null;
    }
  }, []);

  // Un autre tome s'ouvre comme une nouvelle page : le geste retour ramène à la fiche précédente.
  const handleTome = useCallback(
    (url: string, { feed, baseURL }: FluxSerie, itemIndex: number) => {
      const choix = { groupIndex: -1, itemIndex };
      const newState = { feed, baseURL, currentURL: url, startURL: startURLRef.current ?? undefined };
      lastLoadedKeyRef.current = `${catalogId}::${url}`;
      const newURL = new URL(window.location.href);
      newURL.searchParams.set('url', url);
      newURL.searchParams.set('pub', `-1:${itemIndex}`);
      window.history.pushState({}, '', newURL.toString());
      setState(newState);
      setSelectedPublication(choix);
      setViewMode('publication');
      addToHistory(url, newState, 'publication', choix);
    },
    [addToHistory, catalogId],
  );

  // When a publication is listed in summary form but advertises"""),
  ("""          <PublicationView
            publication={publication}
""", """          <PublicationView
            publication={publication}
            serie={
              <TomesSerie
                publication={publication}
                baseURL={state.baseURL}
                resolveURL={resolveURL}
                lireSerie={lireSerie}
                onTome={handleTome}
                onGenerateCachedImageUrl={handleGenerateCachedImageUrl}
              />
            }
"""))
change('src-tauri/gen/android/app/src/main/java/com/bilingify/readest/MainActivity.kt', fois=2, *[
  ('"""window.onNativeKeyDown("Back", ${KeyEvent.KEYCODE_BACK});""",\n                            null\n                        )',
   '"""(function(){window.onNativeKeyDown("Back", ${KeyEvent.KEYCODE_BACK});var s=!!window.__sortie;window.__sortie=false;return s})()"""\n                        ) { sortie -> if (sortie == "true") moveTaskToBack(true) }')])

# 6) Fiche d'ajout déjà remplie : il ne reste que l'identifiant et le mot de passe.
change('src/app/opds/components/CatalogManager.tsx', ("const EMPTY_NEW_CATALOG = {\n  name: '',\n  url: '',", "const EMPTY_NEW_CATALOG = {\n  name: 'Mes livres',\n  url: 'http://192.168.0.100:8083/opds',"))

# 7) Appli séparée du Readest officiel (les deux peuvent rester installées).
change('src-tauri/gen/android/app/build.gradle.kts', ('        applicationId = "com.bilingify.readest"\n', '        applicationId = "fr.norflo.meslivres"\n'))
# 8) Icône et écran d'ouverture propres à l'appli.
subprocess.run([sys.executable, str(ICI / 'icone.py'), str(A / 'src-tauri/gen/android/app/src/main/res')], check=True)
print('Modifications appliquées.')
