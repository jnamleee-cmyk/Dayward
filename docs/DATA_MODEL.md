# Data Model

Tables for each phase. Each is finalized in that phase's plan and added through a migration.

## Conventions

- UUID primary keys and foreign keys.
- Money is integer cents.
- Calendar dates are local `YYYY-MM-DD`; `created_at` and `updated_at` are ISO timestamps.
- Each measurement is stored in one fixed unit, named in the column (`dose_grams`, `brew_seconds`). Conversion happens only for display.
- `?` marks an optional field.

## Phase 0: Foundation

| Table | Fields |
| --- | --- |
| `test_records` | title, amount_cents, date, note? |

Temporary, used only by the diagnostics screen. The second migration adds `note` and the third rebuilds the table, to prove that upgrades keep data.

## Phase 1: Money

```mermaid
erDiagram
    CARDS |o--o{ SPENDING_ENTRIES : "paid with"
    CARDS |o--o{ BILLS : "charged to"
    SPENDING_ENTRIES ||--o{ SPENDING_EXCLUSIONS : ticks
    BILLS ||--o{ SPENDING_EXCLUSIONS : "excluded as"
    BILL_CATEGORIES |o--o{ BILLS : groups
    BILLS ||--|{ BILL_PRICES : "priced by"
    BILLS ||--o{ BILL_PAUSES : "paused during"
```

| Table | Fields |
| --- | --- |
| `pay_periods` | start_date (unique), paycheck_cents, bill_share_cents, savings_goal_cents |
| `cards` | name, archived |
| `spending_entries` | date, amount_cents, card_id? (empty means Debit/Cash), note? |
| `spending_exclusions` | entry_id, bill_id, amount_cents |
| `money_in` | date, amount_cents, type (`new` / `paid_back` / `from_savings`), note? |
| `bill_categories` | name |
| `bills` | name, category_id?, card_id?, description?, frequency (`week` / `month` / `year`), interval, anchor_date, remind_days_before, ended_on? |
| `bill_prices` | bill_id, amount_cents, effective_from |
| `bill_pauses` | bill_id, start_date, end_date? |
| `app_settings` | key, value (pay schedule, default paycheck and goal, reminder time, last export) |

An entry counts as its amount minus its exclusions. Pay periods relate to entries by date.

## Phase 2: Gym

| Table | Fields |
| --- | --- |
| `bills` (added fields) | is_gym, renews |
| `split_days` | position, name, archived |
| `split_exercises` | split_day_id, position, name, sets, reps |
| `gym_visits` | date (unique), split_day_id? |

A plan that does not renew has one charge, and ends after its length plus any paused days.

## Phase 3: Recipes

| Table | Fields |
| --- | --- |
| `recipe_groups` | name |
| `recipes` | name, link?, group_id?, is_favorite, want_to_try, in_this_week, last_cooked_on?, servings?, cooking_minutes?, steps?, notes? |
| `recipe_ingredients` | recipe_id, position, name, quantity?, unit? |
| `grocery_items` | name, quantity?, unit?, recipe_id?, checked_at? |

Grocery rows stay separate and are combined only for display.

## Phase 4: Goals and Watch List

| Table | Fields |
| --- | --- |
| `goals` | title, status (`backlog` / `in_progress` / `completed`), position, notes?, target_date?, progress_current?, progress_target?, completed_on? |
| `watch_items` | title, type (`movie` / `show`), status (`want` / `watching` / `watched`), tmdb_id?, poster_path?, release_date?, remind_on_release, rating?, notes? |

## Phase 6: Coffee and Workout Logging

| Table | Fields |
| --- | --- |
| `coffee_beans` | name, roaster?, origin?, roast_date?, notes? |
| `brews` | bean_id, date, method?, grind_setting?, dose_grams?, water_grams?, water_temp?, brew_seconds?, rating?, flavor_notes?, notes? |
| `workout_sets` | date, exercise_name, set_number, weight, reps |

## Backup format

```json
{ "app": "dayward", "formatVersion": 1, "exportedAt": "ISO timestamp", "tables": {} }
```

Restore accepts current and older versions and rejects newer ones. When merging, a record with the same ID or unique value as one on the phone is skipped.
