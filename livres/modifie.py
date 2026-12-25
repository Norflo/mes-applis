#!/usr/bin/env python3
"""Transforme Readest en « Mes livres » : ouverture directe sur le catalogue et page d'accueil redessinée.
Chaque repère doit exister une seule fois : si Readest change trop, la fabrication s'arrête au lieu de donner une appli cassée."""
import pathlib, shutil, sys
A = pathlib.Path(sys.argv[1]) / 'apps/readest-app'
ICI = pathlib.Path(__file__).parent

def change(fichier, *paires):
    f = A / fichier; s = f.read_text('utf-8')
    for avant, apres in paires:
        n = s.count(avant)
        if n != 1: sys.exit(f'{fichier} : repère trouvé {n} fois : {avant[:70]!r}')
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

# 5) Page d'accueil : lectures en cours, rubriques en pastilles, genres en tuiles de couleur ; lettres en petite grille.
change('src/app/opds/components/FeedView.tsx',
  ("import { NavigationCard } from './NavigationCard';\n", "import { NavigationCard } from './NavigationCard';\nimport { ALaUne, GrilleLettres, LecturesEnCours, RayonRubriques, sontDesLettres } from './MesLivres';\n"),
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
                  ) : useCarousel ? (
"""),
  ("<div data-carousel-item className='w-32 pe-4'>", "<div data-carousel-item className={accueil ? 'w-40 pe-4' : 'w-32 pe-4'}>"))
change('src/app/opds/page.tsx',
  ("          onAddCatalog={handleOpenAddCatalog}\n          listView=", "          listView="),
  ("            listView={listView}\n          />", "            listView={listView}\n            accueil={!!state.startURL && state.currentURL === state.startURL}\n          />"))

# 6) Fiche d'ajout déjà remplie : il ne reste que l'identifiant et le mot de passe.
change('src/app/opds/components/CatalogManager.tsx', ("const EMPTY_NEW_CATALOG = {\n  name: '',\n  url: '',", "const EMPTY_NEW_CATALOG = {\n  name: 'Mes livres',\n  url: 'http://192.168.0.100:8083/opds',"))

# 7) Appli séparée du Readest officiel (les deux peuvent rester installées).
change('src-tauri/gen/android/app/build.gradle.kts', ('        applicationId = "com.bilingify.readest"\n', '        applicationId = "fr.norflo.meslivres"\n'))
print('Modifications appliquées.')
