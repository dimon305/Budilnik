plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "ru.dimon.tank"
    compileSdk = 34

    defaultConfig {
        applicationId = "ru.dimon.tank"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "2.1"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets {
        getByName("main") {
            assets.srcDirs("src/main/assets", "../tankstorm")
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
}
