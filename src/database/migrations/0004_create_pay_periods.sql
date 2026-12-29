CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pay_periods` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`start_date` text NOT NULL,
	`scheduled_date` text NOT NULL,
	`paycheck_cents` integer NOT NULL,
	`bill_share_cents` integer NOT NULL,
	`savings_goal_cents` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pay_periods_start_date_unique` ON `pay_periods` (`start_date`);--> statement-breakpoint
CREATE TABLE `money_in` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`date` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`type` text NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE INDEX `money_in_date_idx` ON `money_in` (`date`);--> statement-breakpoint
CREATE TABLE `spending_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`date` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`card_id` text,
	`note` text,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `spending_entries_date_idx` ON `spending_entries` (`date`);--> statement-breakpoint
CREATE TABLE `spending_exclusions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`entry_id` text NOT NULL,
	`bill_id` text,
	`amount_cents` integer NOT NULL,
	FOREIGN KEY (`entry_id`) REFERENCES `spending_entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `spending_exclusions_entry_id_bill_id_unique` ON `spending_exclusions` (`entry_id`,`bill_id`);