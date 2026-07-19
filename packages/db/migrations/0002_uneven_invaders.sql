ALTER TABLE "patients" ADD COLUMN "condition" varchar(100) DEFAULT 'TB' NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ADD COLUMN "treatment_duration_days" integer DEFAULT 180 NOT NULL;