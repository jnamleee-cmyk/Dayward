CREATE TABLE `bill_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bill_categories_name_unique` ON `bill_categories` (`name`);--> statement-breakpoint
CREATE TABLE `bill_pauses` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`bill_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `bill_pauses_bill_id_idx` ON `bill_pauses` (`bill_id`);--> statement-breakpoint
CREATE TABLE `bill_prices` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`bill_id` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`effective_from` text NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bill_prices_bill_id_effective_from_unique` ON `bill_prices` (`bill_id`,`effective_from`);--> statement-breakpoint
CREATE TABLE `bills` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`category_id` text,
	`card_id` text,
	`frequency` text NOT NULL,
	`interval` integer NOT NULL,
	`anchor_date` text NOT NULL,
	`remind_days_before` integer NOT NULL,
	`ended_on` text,
	FOREIGN KEY (`category_id`) REFERENCES `bill_categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "bills_interval_positive" CHECK("bills"."interval" > 0)
);
--> statement-breakpoint
CREATE TABLE `cards` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`archived` integer DEFAULT false NOT NULL
);
