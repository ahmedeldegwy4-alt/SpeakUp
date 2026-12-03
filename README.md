# Speak Up

English conversation coach for Android — by Ahmed Eldegwy.

- Live voice conversation with Claude (12 work and travel scenarios), instant corrections in Egyptian Arabic.
- Listen & shadow mode for earbuds, spaced phrase review, honest progress tracking.

## Build
Push to GitHub: the **Build APK** workflow builds `SpeakUp.apk` and attaches it to a Release.

Local: `npm ci && npx esbuild src/main.js --bundle --format=iife --outfile=www/app.js && npx cap sync android && cd android && ./gradlew assembleDebug`

## Setup
Open the app → الإعدادات → paste a Claude API key from console.anthropic.com.
