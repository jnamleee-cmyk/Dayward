PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_test_records` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`date` text NOT NULL,
	`note` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_test_records`("id", "title", "amount_cents", "date", "note", "created_at", "updated_at") SELECT "id", "title", "amount_cents", "date", "note", "created_at", "updated_at" FROM `test_records`;--> statement-breakpoint
DROP TABLE `test_records`;--> statement-breakpoint
ALTER TABLE `__new_test_records` RENAME TO `test_records`;--> statement-breakpoint
PRAGMA foreign_keys=ON;