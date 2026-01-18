CREATE TABLE `dance_segments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`danceId` int NOT NULL,
	`segmentIndex` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`startTime` int NOT NULL,
	`endTime` int NOT NULL,
	`difficulty` enum('easy','medium','hard') NOT NULL DEFAULT 'medium',
	`targetScore` int NOT NULL DEFAULT 80,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `dance_segments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dances` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`videoUrl` text NOT NULL,
	`thumbnailUrl` text,
	`difficulty` enum('easy','medium','hard') NOT NULL DEFAULT 'medium',
	`duration` int NOT NULL,
	`genre` varchar(100),
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dances_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learning_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`danceId` int NOT NULL,
	`currentSegmentId` int,
	`completedSegments` text,
	`totalAttempts` int NOT NULL DEFAULT 0,
	`highestScore` int NOT NULL DEFAULT 0,
	`averageScore` int NOT NULL DEFAULT 0,
	`completionRate` int NOT NULL DEFAULT 0,
	`status` enum('in_progress','completed','abandoned') NOT NULL DEFAULT 'in_progress',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `learning_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `practice_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`danceId` int,
	`segmentId` int,
	`sessionId` int,
	`score` int NOT NULL,
	`angleScore` int,
	`legAngleScore` int,
	`trajectoryScore` int,
	`rhythmScore` int,
	`duration` int NOT NULL,
	`model` enum('upper_body','full_body','leg_focus') NOT NULL DEFAULT 'full_body',
	`feedback` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `practice_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_dance_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`danceId` int NOT NULL,
	`totalAttempts` int NOT NULL DEFAULT 0,
	`bestScore` int NOT NULL DEFAULT 0,
	`lastPracticedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_dance_history_id` PRIMARY KEY(`id`)
);
