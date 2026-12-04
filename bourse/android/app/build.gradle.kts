plugins {
    id("com.android.application")
}

// Clé commune à toutes les applis (voir CLAUDE.md, secrets ANGLAIS_KEYSTORE_*) : chaque nouvelle
// version s'installe par-dessus l'ancienne.
val appKeystore: String? = System.getenv("APP_KEYSTORE")

android {
    namespace = "fr.monportefeuille"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.monportefeuille"
        minSdk = 26
        targetSdk = 34
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        if (appKeystore != null) {
            create("app") {
                storeFile = file(appKeystore)
                storePassword = System.getenv("APP_KEYSTORE_PASSWORD")
                keyAlias = "revisionsanglais"
                keyPassword = System.getenv("APP_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (appKeystore != null) signingConfigs.getByName("app")
            else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    // Onglet Chrome intégré : la page s'ouvre avec la session claude.ai déjà connectée dans Chrome.
    implementation("androidx.browser:browser:1.8.0")
}
