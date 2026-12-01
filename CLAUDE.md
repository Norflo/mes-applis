# Consignes pour ce dépôt

## Signature des applis Android : une seule clé pour toutes

Mes applis Android (Révisions d'anglais, Mes dramas, et **toute appli que Claude créera
désormais**) sont signées avec **la même clé .jks**, la « clé commune » :

- secrets GitHub : `ANGLAIS_KEYSTORE_B64` (le fichier .jks en base64) et
  `ANGLAIS_KEYSTORE_PASSWORD` (mot de passe du fichier et de la clé) ;
- alias de la clé : `revisionsanglais`.

Pour une nouvelle appli, reprendre le modèle de `dramas/` :
- dans `app/build.gradle.kts`, une signingConfig lisant `APP_KEYSTORE` /
  `APP_KEYSTORE_PASSWORD` avec `keyAlias = "revisionsanglais"` ;
- dans le workflow, décoder `secrets.ANGLAIS_KEYSTORE_B64` vers `$RUNNER_TEMP/app.jks`,
  exporter `APP_KEYSTORE`, et **échouer** si le secret manque (jamais de clé de debug pour
  une version publiée : sinon les mises à jour ne s'installent plus par-dessus).

Ne jamais créer une nouvelle clé ni changer de clé pour une appli déjà publiée.

Ne jamais signer avec la clé commune une appli qui ne m'appartient pas.

## Radar Alerte : appli de mon fils

Radar Alerte (`android/`, `rust/`, workflow `build-apk.yml`) a été créée par mon fils et ne
m'appartient pas. Elle garde **sa propre clé** (secrets `KEYSTORE_B64` / `KEYSTORE_PASSWORD`,
alias `radaralerte`). Ne pas la modifier ni changer sa signature sans demande explicite.

## À faire (décembre 2026)

Renommer le dépôt `Norflo/revisions-anglais` en `mes-applis` (il contient maintenant plusieurs
applis). Le renommage doit se faire depuis l'ordinateur de l'utilisateur (le proxy des sessions
cloud refuse de modifier les réglages du dépôt). Une fois renommé :
- mettre à jour `REPO` dans `anglais/android/.../MainActivity.java` et `anglais/site/ajout.js`
  (ne PAS changer `HOST = "revisions-anglais.app"` : les progrès y sont attachés) ;
- mettre à jour les liens de téléchargement (workflows, README) ;
- republier l'APK d'anglais (même clé : il s'installe par-dessus sans perdre les progrès) ;
- puis supprimer cette section.
