CREATE TABLE `personnel` (
	`id` char(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`note` varchar(240),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`archived_at` datetime,
	CONSTRAINT `personnel_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `share_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ledger_key` varchar(24) NOT NULL DEFAULT 'main',
	`token_hash` char(64) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`revoked_at` datetime,
	CONSTRAINT `share_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `share_links_ledger_key_uq` UNIQUE(`ledger_key`),
	CONSTRAINT `share_links_token_hash_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`type` enum('income','expense') NOT NULL,
	`amount` bigint NOT NULL,
	`transaction_date` date NOT NULL,
	`personnel_id` char(36),
	`description` varchar(500),
	`category` varchar(100),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` char(36) NOT NULL,
	`email` varchar(190) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_uq` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_personnel_id_personnel_id_fk` FOREIGN KEY (`personnel_id`) REFERENCES `personnel`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `personnel_active_name_idx` ON `personnel` (`archived_at`,`name`);--> statement-breakpoint
CREATE INDEX `transactions_date_idx` ON `transactions` (`transaction_date`);--> statement-breakpoint
CREATE INDEX `transactions_type_date_idx` ON `transactions` (`type`,`transaction_date`);--> statement-breakpoint
CREATE INDEX `transactions_personnel_idx` ON `transactions` (`personnel_id`);