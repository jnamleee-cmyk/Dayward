# Dayward

A private iPhone app for the daily tracking that currently lives in Notes.

> **Status: Phase 1, Money.** Paychecks, spending, and recurring bills with reminders are in place. Backup and restore come next. Other modules are placeholders until their phase.

| Module | Features |
| --- | --- |
| **Today** | Money left to spend, bills due, next workout, this week's dishes, goals, watch list |
| **Money** | Left to spend and actual savings per paycheck, recurring bills with reminders |
| **Gym** | One-tap check-in, cost per visit, workout rotation with sets and reps |
| **Recipes** | This week's dishes, recipe library with links, grocery list |
| **Goals** | Backlog, In Progress, and Completed board |
| **Watch List** | Movies and shows to watch, with release reminders |

Coffee tracking and workout logging come later.

No account, no server, and no bank linking. Data stays on the phone and can be exported.

## Documents

- [Roadmap](docs/ROADMAP.md): features and build order
- [System design](docs/SYSTEM_DESIGN.md): how it is built
- [Data model](docs/DATA_MODEL.md): database tables

Built with React Native, Expo, TypeScript, and SQLite.

## Development

Requires Node 22.13 or later, or Node 24. Building for an iPhone also requires Xcode 26.4 or later.

```sh
npm install
npm run check        # type check, lint, and tests
npm run ios:release  # build and install on a connected iPhone
```

After changing a table in `src/database/schema`, run `npm run db:generate -- --name <change>` and commit the new migration. Never edit a migration that has been installed on a phone.

In `app.json`, change `ios.bundleIdentifier` to one of your own before the first install. Changing it later installs a separate app with no data.
