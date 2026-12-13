# Weather App

A cross-platform mobile weather app built with **React Native (Expo)** and **Supabase**. It shows the weather for the user's GPS position, lets users save favorite cities, and sends **remote push notifications** when rain or a storm is forecast for a favorite city.

Final project for the Mobile Development course (DAUST).

## Features

- **Authentication and authorization**: sign up and log in with email and password (Supabase Auth). Routes are protected, and logged-out users are redirected to the login screen.
- **Current weather and 7-day forecast** from the Open-Meteo API (temperature, humidity, wind, rain chance).
- **Device feature: GPS location** (`expo-location`) to show the weather where the user is, with a fallback to Dakar if permission is denied.
- **Favorite cities**: search any city and save it. Favorites are stored per user in Supabase and protected by Row Level Security.
- **Remote push notifications** (Expo Push + Firebase Cloud Messaging V1).
- **Bonus: automatic weather alerts**: a Supabase Edge Function runs every day at 07:00 (cron), checks tomorrow's forecast for every favorite city, and sends a push notification when rain or a thunderstorm is expected.
- **Bonus: settings screen**: light, dark or system theme, °C/km/h or °F/mph units, and a notifications toggle. Settings are saved on the device.
- **Context API and custom hooks** used throughout the app (see Architecture).

## Screenshots

<!-- Add your screenshots to a /screenshots folder and update the names below -->
| Login | Home | Search | Settings |
|---|---|---|---|
| ![Login](screenshots/login.png) | ![Home](screenshots/home.png) | ![Search](screenshots/search.png) | ![Settings](screenshots/settings.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React Native with Expo, TypeScript, Expo Router |
| Backend and database | Supabase (Postgres, Auth, Edge Functions, pg_cron) |
| Weather data | Open-Meteo forecast and geocoding APIs (no API key) |
| Push notifications | Expo Push Service with Firebase Cloud Messaging (FCM V1) |
| Builds | EAS Build (development and preview APKs) |
| Distribution | Firebase App Distribution |
| State management | React Context API and custom hooks |

## Architecture

```
                        ┌───────────────────────────────┐
                        │        Mobile app (Expo)      │
                        │                               │
                        │  Screens: login, home,        │
                        │  search, settings             │
                        │                               │
                        │  Contexts: AuthContext,       │
                        │  SettingsContext              │
                        │                               │
                        │  Hooks: useWeather,           │
                        │  useLocation, useFavorites,   │
                        │  usePushNotifications         │
                        └──────┬──────────────┬─────────┘
                               │              │
              Auth, favorites, │              │ Weather and
              push tokens      │              │ city search
                               ▼              ▼
                ┌──────────────────┐   ┌──────────────────┐
                │     Supabase     │   │    Open-Meteo    │
                │  Auth + Postgres │   │   (public API)   │
                │  (RLS enabled)   │   └────────▲─────────┘
                └───────▲──────────┘            │
                        │                       │ forecast
        reads favorites │                       │
        and tokens      │                       │
                ┌───────┴──────────┐            │
                │  Edge Function   │────────────┘
                │ "weather-alerts" │
                │  (daily, pg_cron)│
                └───────┬──────────┘
                        │ sends messages
                        ▼
                ┌──────────────────┐     ┌──────────────────┐
                │ Expo Push Service│────▶│ Firebase FCM V1  │────▶ Android device
                └──────────────────┘     └──────────────────┘
```

### Project structure

```
src/
├── app/                    Screens (Expo Router)
│   ├── _layout.tsx         Providers, route protection, push registration
│   ├── index.tsx           Home: weather, favorites, forecast
│   ├── login.tsx           Sign up and log in
│   ├── search.tsx          City search and add to favorites
│   └── settings.tsx        Theme, units, notifications
├── context/
│   ├── AuthContext.tsx     Session, signUp, signIn, signOut (useAuth)
│   └── SettingsContext.tsx Theme, units, alerts toggle (useSettings)
├── hooks/
│   ├── useWeather.ts       Open-Meteo current weather and forecast
│   ├── useLocation.ts      GPS permission, position, city name
│   ├── useFavorites.ts     Favorites CRUD on Supabase
│   └── usePushNotifications.ts  Permission, Expo push token, saved in Supabase
└── lib/
    └── supabase.ts         Supabase client
```

### Context API and custom hooks

- `AuthContext` / `useAuth()` holds the session and exposes `signUp`, `signIn` and `signOut`. The router uses it to protect routes.
- `SettingsContext` / `useSettings()` holds the theme, units and alerts toggle, saves them with AsyncStorage, and exposes the color palette and formatting helpers.
- Custom hooks separate data logic from the UI: `useWeather`, `useLocation`, `useFavorites` and `usePushNotifications`.

### Database

Two tables, both with **Row Level Security** so each user can only access their own rows:

| Table | Columns | Purpose |
|---|---|---|
| `favorites` | `id`, `user_id`, `city`, `latitude`, `longitude`, `created_at` (unique per user and city) | Saved cities |
| `push_tokens` | `id`, `user_id`, `token`, `created_at` (unique per user and token) | Expo push tokens of the user's devices |

`user_id` defaults to `auth.uid()`, so the app never sends it and the policies check it on the server.

### Push notification flow

1. After login, `usePushNotifications` asks for permission and gets an Expo push token.
2. The token is saved in `push_tokens` for the logged-in user.
3. Every day at 07:00 (pg_cron), the `weather-alerts` Edge Function reads all favorites and tokens, fetches tomorrow's forecast for each favorite city from Open-Meteo, and builds a message when rain (weather codes 61-67, 80-82, or rain chance of 60% or more) or a thunderstorm (code 95 or more) is expected.
4. Messages are sent to the Expo Push Service, which delivers them through FCM V1 to the device. Tokens of devices that no longer exist are deleted automatically.

## Getting started

### Prerequisites

- Node.js 18 or newer
- A Supabase project
- An Expo account and `eas-cli` (`npm install -g eas-cli`)

### Install and run

```bash
git clone https://github.com/YOUR_USERNAME/weather-app.git
cd weather-app
npm install
```

Create a `.env` file at the root:

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Start the app:

```bash
npx expo start
```

Press `w` to open it in the browser. Push notifications and some device features only work on a real Android build.

### Set up the database

Run this in the Supabase SQL Editor:

```sql
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  city text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now(),
  unique (user_id, city)
);

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token text not null,
  created_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table public.favorites enable row level security;
alter table public.push_tokens enable row level security;

create policy "own favorites select" on public.favorites for select using (auth.uid() = user_id);
create policy "own favorites insert" on public.favorites for insert with check (auth.uid() = user_id);
create policy "own favorites delete" on public.favorites for delete using (auth.uid() = user_id);

create policy "own tokens select" on public.push_tokens for select using (auth.uid() = user_id);
create policy "own tokens insert" on public.push_tokens for insert with check (auth.uid() = user_id);
create policy "own tokens update" on public.push_tokens for update using (auth.uid() = user_id);
create policy "own tokens delete" on public.push_tokens for delete using (auth.uid() = user_id);

grant usage on schema public to authenticated, service_role;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select on public.favorites to service_role;
grant select, delete on public.push_tokens to service_role;
```

### Deploy the alerts function

Create an Edge Function named `weather-alerts` in Supabase, then schedule it with the Cron integration (`0 7 * * *`, type Supabase Edge Function, method POST).

## Builds and distribution

```bash
# Development build (development client)
eas build --platform android --profile development

# Standalone build (opens directly on the login screen)
eas build --platform android --profile preview
```

- Supabase variables are stored as EAS environment variables (`development` and `preview`), because `.env` is not committed.
- FCM V1 credentials (Firebase service account key) are uploaded to EAS with `eas credentials`.
- The APKs are distributed with **Firebase App Distribution**.

## Security notes

- `.env`, `google-services.json` handling and the Firebase service account key: the service account key is **never** committed to the repository.
- Only the Supabase publishable key is used in the app. The `service_role` key is only used inside the Edge Function, where it is provided by Supabase.
- Row Level Security enforces that users can only read and write their own data.

## Data sources and limitations

- Weather values come from Open-Meteo model grids, so they can differ by a few degrees from other apps such as Google.
- iOS builds were not made because they require a paid Apple Developer account. The app was built and distributed for Android.
- Remote push notifications require a real Android device with the installed build.

## Author

Mareme, DAUST Mobile Development final project.