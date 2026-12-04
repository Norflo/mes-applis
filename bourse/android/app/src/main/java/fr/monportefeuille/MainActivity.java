package fr.monportefeuille;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;

/**
 * « Mon portefeuille » : ouvre la page de suivi Bourse (artefact Claude) dans un onglet Chrome
 * intégré. La page reste hébergée sur claude.ai et se met à jour toute seule (rapports de 14 h et
 * de 22 h 45) ; l'onglet utilise la session claude.ai de Chrome, donc pas de connexion à refaire.
 * Chrome gère seul l'écran extérieur et l'écran intérieur du téléphone pliant.
 */
public class MainActivity extends Activity {

    private static final String PAGE = "https://claude.ai/artifact/29s5tGd7CvHHBnEuHHRkVu";
    private static final int COULEUR = 0xFF0A84FF;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ouvrir();
        finish();
    }

    private void ouvrir() {
        Uri uri = Uri.parse(PAGE);
        CustomTabColorSchemeParams couleurs = new CustomTabColorSchemeParams.Builder()
                .setToolbarColor(COULEUR)
                .setNavigationBarColor(COULEUR)
                .build();
        CustomTabsIntent onglet = new CustomTabsIntent.Builder()
                .setDefaultColorSchemeParams(couleurs)
                .setShowTitle(true)
                .setUrlBarHidingEnabled(true)
                .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
                .build();
        // Chrome en priorité (c'est là que la session claude.ai est ouverte).
        String paquet = CustomTabsClient.getPackageName(this, null);
        if (paquet != null) onglet.intent.setPackage(paquet);
        try {
            onglet.launchUrl(this, uri);
        } catch (ActivityNotFoundException e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException ignored) {
                // Aucun navigateur : rien à faire.
            }
        }
    }
}
