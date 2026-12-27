plugins {
    id("com.android.application")
}

android {
    namespace = "com.ussdcode.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.ussdcode.app"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

tasks.register("verifyReleaseSize") {
    group = "verification"
    description = "Fails when the release APK is 10 MB or larger."
    dependsOn("assembleRelease")
    doLast {
        val apk = layout.buildDirectory.file("outputs/apk/release/app-release.apk").get().asFile
        check(apk.isFile) { "Release APK not found at ${apk.absolutePath}" }
        val bytes = apk.length()
        val limit = 10L * 1024L * 1024L
        check(bytes < limit) { "Release APK is $bytes bytes; it must stay under 10 MB" }
        println("Release APK is $bytes bytes; requirement: under 10 MB")
    }
}
