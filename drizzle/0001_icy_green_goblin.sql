ALTER TABLE `users` ADD `account_key` varchar(32) DEFAULT 'treasurer' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_account_key_uq` UNIQUE(`account_key`);