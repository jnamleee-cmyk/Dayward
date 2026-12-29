CREATE TABLE `card_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`card_id` text NOT NULL,
	`date` text NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `bill_charges` ADD `card_id` text REFERENCES cards(id);--> statement-breakpoint
ALTER TABLE `bill_charges` ADD `payment_id` text REFERENCES card_payments(id);--> statement-breakpoint
ALTER TABLE `spending_entries` ADD `payment_id` text REFERENCES card_payments(id);