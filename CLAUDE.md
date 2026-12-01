# Consignes pour ce dépôt

## Signature des applis Android : une seule clé pour toutes

Toutes les applis Android de ce dépôt (Révisions d'anglais, Mes dramas, et toute appli
créée plus tard) sont signées avec **la même clé .jks** :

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

Exception : Radar Alerte (`android/`) garde sa propre clé (`KEYSTORE_B64`), déjà installée.
