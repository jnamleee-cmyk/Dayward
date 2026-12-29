# Dayward — Development Roadmap

Scope and build order.

## Product Principles

Build a private, local-first iOS personal tracking application.

### Core requirements
- Platform: iOS only.
- Framework: React Native + Expo.
- Language: TypeScript.
- Database: SQLite using Expo SQLite.
- ORM: Drizzle ORM.
- Navigation: Expo Router.
- State management: Zustand.
- Validation: Zod.
- Forms: React Hook Form.
- Storage: Local-first, with no required backend or account system.
- Distribution: Initially install directly on a personal iPhone.
- Offline-first: All core functionality must work without an internet connection.
- Data ownership: All user data must be exportable in a portable format.

### Product philosophy
This application is a personal data system, not a generic habit tracker.

Prioritize:
- Customizable tracking fields.
- Useful historical data.
- Fast manual data entry.
- Meaningful personal analytics.
- Simple, polished interfaces.
- Modular features that can evolve independently.

Do not introduce unnecessary integrations, subscriptions, authentication, or backend infrastructure.

---

# Phase 0 — Foundation

## Scope

Establish the application architecture and prove that the app works reliably on a physical iPhone.

### Application foundation
- Initialize Expo project with TypeScript.
- Configure Expo Router.
- Establish bottom-tab navigation.
- Create a consistent theme and reusable UI components.
- Configure light and dark appearance support.
- Establish shared form, modal, list, and empty-state components.

### Database foundation
- Configure Expo SQLite.
- Configure Drizzle ORM.
- Establish database initialization.
- Establish schema organization.
- Configure versioned database migrations.
- Use UUIDs for record identifiers.
- Use ISO timestamps for created_at and updated_at.
- Use local calendar dates for date-only records.
- Use integer minor currency units (cents) for financial amounts.
- Establish consistent measurement units and conversion conventions.

### Architecture requirements

Use a feature-based architecture.

Example:

```text
app/
  (tabs)/
  modules/

src/
  database/
    index.ts
    migrations/
    schema/

  features/
    money/
      components/
      screens/
      hooks/
      services/
        moneyRepository.ts
      types/

    gym/
    recipes/
    goals/
    watchlist/
    coffee/

  shared/
    components/
    hooks/
    utils/

  services/
    notifications/
    backup/
    export/
```

### Important architectural rule

UI components must never directly access SQLite.

All database operations must go through feature-specific repository/service layers.

Keep database schemas, business logic, and presentation separate.

### Notifications
- Configure local notifications.
- Establish notification permission handling.
- Create reusable notification scheduling and cancellation services.
- Support rescheduling notifications when their associated records change.

### Testing and code quality
- Configure TypeScript strict mode.
- Configure ESLint and formatting.
- Add unit testing infrastructure.
- Test database creation, inserts, updates, deletes, and reads.
- Test persistence across application restarts.
- Test migration execution.

## Acceptance criteria

Phase 0 is complete when:

1. The app installs on a physical iPhone using a free Apple Account.
2. The app opens and operates independently of the development Mac.
3. Navigation works across the tabs and the modules in Phases 1 to 5.
4. SQLite initializes successfully.
5. A test record can be created, retrieved, updated, and deleted.
6. Data survives app closure and device restart.
7. A test local notification arrives.
8. Database migrations execute successfully.
9. TypeScript, lint, and tests pass.

Do not require data to survive app deletion at this stage. Reinstall recovery depends on the backup/restore functionality implemented in Phase 1.

---

# Phase 1 — Money

## Objective

Know how much is left to spend from each paycheck, how much was actually saved, and which recurring bills are coming. No bank linking. This phase also establishes reminders and backup/restore.

## Features

### Pay periods
- Weekly, biweekly, semimonthly, or monthly pay schedule. Nothing about the schedule is hardcoded.
- Editable period start date and paycheck amount.
- A savings goal per paycheck.
- History of past paychecks with comparisons, and a monthly view of spending and recurring costs.

### The numbers

| Figure | Calculation |
|---|---|
| Bill share | Monthly recurring total × 12 ÷ paychecks per year |
| Spending budget | Paycheck − bill share − savings goal |
| Left in budget | Spending budget + money added − spending |
| Actual savings | Paycheck − bill share + new money + paid back − spending |

A running total adds up actual savings across paychecks. A period can be negative, which means savings were used. The current period's figure is a projection until it ends.

### Spending
- One entry per card total, or per cash or debit purchase. No line-by-line card transactions.
- Fields: amount, source (a card or Debit/Cash), date (defaults to today), optional note. Only the amount is required, plus a source that defaults to the last one used.
- Entries add up. Each counts when it is entered, not when the card is paid.
- The form shows the last entry for the chosen card, to help avoid entering the same amount twice.
- If a card amount includes recurring bills, tick them so they are not subtracted twice.
- Entries can be edited and deleted.
- Manage the list of cards.

### Money added
Three types:
- **New money** (gift, refund, side income): raises the budget and actual savings.
- **Paid back** (for example, Venmo from friends): works like new money. Record it when it arrives.
- **From savings** (moved to checking): raises the budget. It is not counted as new savings.

### Checking balance
- Enter the real balance at any time. The app estimates it from there: paychecks and money added raise it; cash and debit spending, card payments, savings moved out, and bills paid straight from checking lower it.
- Card entries are owed until a payment is recorded. A bill charged to a card is owed from its due date, unless it is ticked in a card total.
- Money is set aside for bills evenly across the paychecks before each due date. Bills due before the next payday are set aside in full.
- Each paycheck's goal is planned savings until it is recorded as moved. What is not moved carries over.
- Left to spend = balance − savings not moved − cards not paid − money set aside for bills. Without a balance, it is the amount left in the paycheck's budget.
- It does not affect actual savings.

### Recurring bills
- Name, amount, category, description, next due date, and the card it is charged to (optional).
- Repeats every N weeks, months, or years.
- One list sorted by next due date, with monthly and yearly totals.
- Pause, resume, and cancel.
- Always assumed paid automatically. No paid status, and they never create spending entries.

### Reminders
- Before each due date, with adjustable lead time (default 2 days).
- Rescheduled when a bill changes; cancelled when it is paused, canceled, or deleted.

### Backup and restore
- Export all data to versioned JSON with an export timestamp, through the iOS Files interface.
- Restore by **replacing** everything, or **merging**: missing records are added, and where a record exists in both, the one on the phone stays.
- Validate before changing anything, confirm with the user, and apply all or nothing.
- CSV export of spending, money added, and recurring bills.
- Reminder if the last export is over 30 days old.

## Acceptance criteria

1. Spending and money added can be created, edited, and deleted.
2. A pay period matches a manually calculated example, including a transfer from savings and a ticked recurring bill.
3. Actual savings and the running total are correct when spending exceeds the budget.
4. Recurring bills show correct due dates and totals.
5. A bill reminder arrives with the app closed.
6. Editing, pausing, or canceling a bill updates its reminder.
7. A backup recovers all data after deleting and reinstalling the app.
8. Merging a backup creates no duplicates.
9. Tests cover money calculations, pay schedules, recurrence, and restore.

---

# Phase 2 — Gym

## Objective

See what each visit is costing, and what to train next.

## Features

### Membership plans
- A plan is a recurring bill marked as gym: price, length in months, and start date.
- A plan either renews automatically or ends. Before an ending plan runs out, a reminder prompts for the next one.
- Switching to another deal (for example 1, 3, or 6 months) starts a new plan on a chosen date. History is kept.
- Pausing stops charges and reminders. For a prepaid plan it pushes the end date back.

### Check-in and cost per visit
- One tap, once per day. History allows deleting or correcting a visit.
- Cost per visit = membership charges so far ÷ visits, shown for the current plan and for all time.
- Charges count once their billing date passes. With no visits, show the amount paid and "No visits yet".

### Split
- A rotation of named days, such as Upper and Lower.
- Each day has its own exercises with target sets and reps, which can be added, renamed, reordered, and deleted.
- Checking in advances the rotation. The day can be changed.

## Acceptance criteria

1. A plan appears in recurring bills and counts in the monthly total.
2. Check-in takes one tap, and a second check-in on the same day is prevented.
3. Cost per visit is correct after check-ins, a bulk payment, a plan switch, and a pause.
4. The split advances on check-in and can be corrected.
5. An ending plan sends its reminder.

---

# Phase 3 — Recipes

## Objective

Choose what to cook this week and shop for it.

## Features

- **This Week:** the dishes picked. Tick one off when cooked, or remove it.
- **All Recipes:** tap to add to This Week. Search by name; filter by Favorites, Want to Try, or custom groups (such as Mains and Desserts). Shows when a dish was last cooked.
- **Recipe:** only a name is required. Optional link, ingredients, steps, servings, cooking time, and notes. A link opens the original page or video.
- **Ingredients:** typed per recipe, with suggestions from ones used before.
- **Groceries:** ingredients from This Week plus manually added items. Edit and tick off. Matching items combine only when name and unit match.
- Dishes without ingredients are marked, so their items can be added manually.

## Acceptance criteria

1. A recipe can be saved with only a name and a link, and the link opens.
2. Dishes can be added to This Week, ticked off, and removed without losing the recipe.
3. Two dishes sharing an ingredient and unit produce one grocery line; different units stay separate.
4. Grocery items can be added, edited, and ticked off.
5. Everything except opening links works offline.

---

# Phase 4 — Goals and Watch List

## A. Goals board

- Columns: Backlog, In Progress, Completed. One column per screen; swipe between them.
- Move goals between columns and reorder within one.
- Only a title is required. Optional notes, target date, and count (such as 6 of 12 books).
- Completed goals show the date finished.

## B. Watch list

- Movies and shows: Want to Watch, Watching, Watched.
- Search TMDB or type a title in. Only a title is required.
- Poster, release date, rating, and notes.
- Optional release-day reminder for titles not out yet.
- TMDB attribution and usage requirements are followed. Store its ID separately from internal IDs.

## Acceptance criteria

1. Goals can be created, moved, and reordered, and show progress and target dates.
2. Titles can be added by search and by hand, and their status changed.
3. Ratings and notes persist.
4. A failed or offline search does not block manual entry.
5. Release reminders arrive when enabled.

---

# Phase 5 — Today and Polish

Each section of Today is added in its module's phase; this phase brings them together.

## Today

| Section | Shows |
|---|---|
| Quick actions | Add spending, gym check-in |
| Money | Left to spend, savings against goal, bills due soon |
| Gym | Next split day and its exercises, cost per visit |
| Recipes | This Week's dishes, shortcut to Groceries |
| Goals | In Progress goals, with target dates |
| Watch List | Currently watching, upcoming releases |

## Polish

Consistent design, empty, loading, and error states, form validation, accessibility and touch targets, keyboard handling, dark mode, app icon, launch screen, and performance. Confirm destructive actions. Retest migrations, backups across versions, notification rescheduling, and offline use.

## Acceptance criteria

1. Today shows the sections above and is useful without opening each module.
2. Common actions take minimal taps.
3. Accessibility and touch-target requirements are met.
4. The app can be used for one week without Notes or spreadsheets for these workflows.
5. No critical data integrity or navigation issues remain.

---

# Phase 6 — Coffee and Workout Logging

## Coffee
- **Beans:** name, roaster, origin, roast date, notes.
- **Brews:** bean, method, grind setting, coffee dose, water amount, temperature, brew time, notes. Ratio is calculated.
- **Tasting:** overall rating and flavor notes.
- **History:** past brews for each bean, with the best-rated one marked.

## Workout logging
- Weight and reps for each set, pre-filled from last time.
- Exercises come from the split. Logs are stored separately from check-ins.
- History and best weight for each exercise.

## Acceptance criteria

1. Several brews can reference one bean, each with its own rating and notes.
2. Past brews can be compared and the best one is marked.
3. A workout can hold several exercises and sets, pre-filled from last time.
4. Exercise history and best weight are correct.

---

# Possible Later Additions

Not commitments. Revisit after several weeks of real use.

- Home screen widgets, including one-tap check-in
- Face ID lock
- Importing a card statement file
- Spending categories
- An "Owed to me" list
- Recipe import from links, and recipe photos
- Unit conversion and pantry tracking
- Named savings targets and net worth tracking
- Automatic iCloud backups or sync
- Apple Watch support
- Charts for coffee and fitness
- Custom tracking fields and cross-module search

---

# Global Engineering Requirements

These requirements apply to every phase.

## Data ownership and portability
- User data must remain accessible without a backend.
- All modules must be included in full JSON backups.
- Backups must be versioned.
- Database migrations must preserve existing records.
- External API identifiers must never replace internal IDs.
- Avoid vendor-specific data structures where practical.

## Database integrity
- Use UUID primary keys.
- Use foreign keys for relationships.
- Use database transactions for multi-record operations.
- Use unique constraints where appropriate.
- Maintain consistent date, time, currency, and measurement conventions.
- Never silently discard user data during migrations.

## Application architecture
- UI components must not directly access SQLite.
- Use repositories/services for data access.
- Keep feature modules independent.
- Shared functionality belongs in shared services.
- Avoid unnecessary global state.
- Use Zod to validate external inputs and imported backups.
- Test business logic independently of UI.

## Privacy
- No required user account.
- No required analytics or tracking SDK.
- No backend transmission of personal tracking data.
- Network access should only be used for explicitly requested external features.
- Protect backup files and avoid logging sensitive personal data.

## Definition of Done

A phase is not complete simply because its screens have been implemented.

It must:
- Work on a physical iPhone.
- Persist data correctly.
- Handle errors and invalid inputs.
- Work offline where applicable.
- Pass relevant automated tests.
- Meet all phase-specific acceptance criteria.
- Avoid regressions in previously completed phases.

**The primary goal is a reliable personal application that becomes part of everyday life, not a feature-complete application built as quickly as possible.**
