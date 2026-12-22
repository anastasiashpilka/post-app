# PostApp — AI Instagram Carousel Creator

A React Native mobile app for creating polished Instagram carousel posts powered by AI. Record a voice prompt or type a topic, let Google Gemini generate your slides, then customize styles, fonts, and layouts before exporting directly to your camera roll.

## Features

- **AI Carousel Generation** — Generate 5–7 slides from a topic or voice recording via Google Gemini
- **Voice Input** — Record audio that gets transcribed and turned into slides automatically
- **Style Customization** — Colors, fonts, backgrounds (solid/photo), padding, alignment per slide
- **Slide Reordering** — Drag slides into any order with up/down controls
- **Word Highlighting** — Tap individual words to toggle emphasis highlights
- **Hook Generator** — Generate catchy opening lines across 8 hook types (curiosity gap, bold statement, etc.)
- **More formats from one idea** — LinkedIn posts (with tone presets), Threads / X threads, and Expert Reels scripts
- **Model fallback** — Gemini requests fall through a list of models when the free-tier quota runs out
- **Export to Gallery** — Screenshot each slide and save as images with one tap
- **Dark/Light Theme** — Full dark mode support with system preference detection
- **Guest Mode** — Try the app without creating an account

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React Native + Expo SDK 54 |
| Navigation | Expo Router (file-based) |
| Auth | Supabase |
| AI | Google Gemini API (`gemini-2.5-flash`) |
| Animations | React Native Reanimated v4 |
| Gestures | React Native Gesture Handler |
| Storage | AsyncStorage |
| Export | react-native-view-shot + expo-media-library |

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator

### Installation

```bash
# Clone the repo
git clone https://github.com/anastasiashpilka/post-app.git
cd post-app

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Fill in your keys (see Environment Variables section below)
```

### Running the App

```bash
# Start development server
npm start

# Open on specific platform
npm run ios       # iOS Simulator
npm run android   # Android Emulator
npm run web       # Browser
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your keys:

```env
EXPO_PUBLIC_GOOGLE_API_KEY=          # Google Gemini API key
EXPO_PUBLIC_SUPABASE_URL=            # Supabase project URL
EXPO_PUBLIC_SUPABASE_ANON_KEY=       # Supabase anon public key
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=    # Google OAuth web client ID

# Firebase (optional, for analytics)
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=
```

> **Never commit `.env`.** `Config.ts` only reads these variables and holds no keys.

### Getting API Keys

- **Google Gemini** — [Google AI Studio](https://aistudio.google.com/app/apikey)
- **Supabase** — [supabase.com](https://supabase.com) → create a new project

## Project Structure

```
post-app/
├── app/
│   ├── (tabs)/          # Unauthenticated flows (onboarding)
│   │   └── index.tsx    # Main creation screen
│   ├── (main)/          # Authenticated flows
│   │   ├── _layout.tsx  # Drawer navigation
│   │   └── index.tsx    # Full carousel editor
│   └── _layout.tsx      # Root layout + auth guard
├── components/          # UI components (modals, cards, editor)
├── contexts/            # React contexts (Auth, Theme)
├── hooks/               # Custom hooks (useSheetAnimation, etc.)
├── services/            # API layer (aiService, authService, storageService)
├── src/types/           # TypeScript type definitions
└── constants/           # Theme colors, config
```

## Building for Distribution

This project uses [EAS Build](https://docs.expo.dev/build/introduction/).

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Development build (dev client)
eas build --platform ios --profile development
eas build --platform android --profile development

# Preview build (internal testing)
eas build --platform all --profile preview

# Production build
eas build --platform all --profile production
```

## Linting

```bash
npm run lint
```
