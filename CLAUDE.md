# Consignes pour ce dépôt

Dépôt `Norflo/mes-applis` (anciennement `Norflo/revisions-anglais`) : une appli par dossier,
sur la branche `main`.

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


## Accès au PC : vérifier en silence, ne le dire que si c'est utile

Au début de chaque session, puis à chaque nouveau message de l'utilisateur, vérifier en silence
si le PC est accessible (`list_computer_folders`, et `get_device_info` si la conversation est
reliée à un appareil). **Ne le dire à l'utilisateur que lorsque c'est utile** : quand l'état
change (le PC devient accessible, ou ne l'est plus), ou quand la tâche en cours a besoin du PC.
Sinon, ne rien en dire.
Le PC s'appelle désormais « PC-Talken » (anciennement « PC-BUREAU »).
État au 1er décembre 2026 : le PC « PC-BUREAU » partage le dossier
`C:\Users\Talken\Documents\Claude Code` dans Remote Control, mais il le refuse aux sessions
cloud (« not_available », sans raison donnée ; probablement la version Windows de l'appli
Claude, sur le canal « Latest »). Dès qu'il apparaît dans `folders`, demander l'accès avec
`request_computer_folder`.
