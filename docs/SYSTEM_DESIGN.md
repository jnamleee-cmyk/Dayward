# System Design

How Dayward is built. What it does is defined in the [roadmap](ROADMAP.md).

## Architecture

```mermaid
flowchart TD
    UI["Screens (Expo Router)"] --> F["Feature modules"]
    F --> D["Business logic<br/>pure TypeScript"]
    F --> R["Repositories (Drizzle)"]
    R --> DB[("SQLite on the phone")]
    F --> N["Notification service"]
    F --> T["TMDB search"]
    B["Backup and export service"] --> R
    B --> FILES["iOS Files"]
```

- **Screens** display data and handle input. No SQL and no calculations.
- **Business logic** (pay periods, savings, due dates, cost per visit) has no React or database imports, so it can be tested directly.
- **Repositories** are the only code that touches the database.
- **SQLite is the source of truth.** Screens use live queries. Zustand is only for state the database does not hold.

```text
app/              Routes only
src/
  features/       money, gym, recipes, goals, watchlist (later coffee)
  database/       schema, migrations, client
  services/       notifications, backup, export
  shared/         components, hooks, utils
```

A small feature is one folder. A larger one is split by topic, and each topic keeps its logic, repository, live query hook, forms, and screens together:

```text
features/money/
  bills/        due dates, prices, reminders
  cards/        cards and card payments
  spending/     spending and money added
  paychecks/    pay schedule, pay periods, history
  checking/     balance, savings moves, left to spend
```

A form's validation lives in the form's file.

Folders are created when first needed. A lint rule stops `.tsx` files from importing the database directly.

## Database startup

- Migrations run before any screen is shown. Pending ones apply in a single transaction, so a failure leaves the data as it was.
- Foreign keys are off while migrating and on afterwards. SQLite rebuilds a table to alter it, and dropping the old copy would otherwise cascade to related rows.
- Tests replace the database client with in-memory SQLite and run the same migrations.

## Stack

| Choice | Why |
| --- | --- |
| Expo, TypeScript, Expo Router | No hand-maintained iOS project; file-based navigation |
| Expo SQLite, Drizzle | Relational data, typed queries, versioned migrations |
| Zod, React Hook Form | Validating input and backups |
| Local notifications | Dates are known in advance, so no server is needed |
| No backend | One person, one iPhone, USD |

## Navigation

| Tab | Contents |
| --- | --- |
| Today | Summary and quick actions |
| Money | This Paycheck, History, Recurring |
| Gym | Check-in, cost per visit, split, plans |
| Recipes | This Week, All Recipes, Groceries |
| More | Goals, Watch List, Settings (later Coffee) |

## Rules worth testing

- **Due dates** are calculated from the first date, so a bill on the 31st falls on Feb 28 and returns to Mar 31.
- **Monthly recurring total** converts every active bill to a monthly amount. Paused and ended bills are excluded.
- **Bill share** is saved with each pay period, so later changes don't rewrite past periods. The current period updates.
- **Pay periods** end the day before the next starts. Entries belong to the period containing their date.
- **Ticked bills** are subtracted from a card entry once, and never more than the entry amount.
- **Gym charges** are calculated from the plan's schedule, not stored.

## Notifications

- Default is 2 days before, at 9:00 AM.
- iOS keeps at most 64 pending notifications per app. Schedule the soonest 50, and refresh when the app opens and after edits.
- Each reminder's ID comes from its record, so scheduling again replaces it.
- Permission is requested when the first reminder is created.
- Remote push is disabled, which keeps the app installable with a free Apple Account.

## Data safety and privacy

- A restore validates the file, saves a safety copy, and applies in one database transaction.
- Deleting the app deletes its data. Exports and iPhone backups are the recovery paths.
- Exports are unencrypted and contain financial data, and the export screen says so.
- No analytics. Only watch list searches and poster requests go to TMDB.
- The TMDB key stays out of Git. A key inside an app can be extracted, which is acceptable for a personal build.
- If a migration fails, show an error with a way to export the raw database.

## Installing on the iPhone

Checked December 2026 against [Apple](https://developer.apple.com/support/xcode/) and [Expo](https://docs.expo.dev/versions/latest/) documentation.

- **Free Apple Account through Xcode.** The install expires after 7 days; reinstall over the app and never delete it first.
- **Mac requirement:** current Expo SDKs need Xcode 26.4 or later, which needs macOS Tahoe 26.2 or later.
- **Standalone build:** `npx expo run:ios --device --configuration Release`.
- Expo's documentation does not explicitly confirm free-account Release installs, so Phase 0 proves it first.
- **Fallback:** the $99/year Apple Developer Program, which also removes the weekly reinstall.
