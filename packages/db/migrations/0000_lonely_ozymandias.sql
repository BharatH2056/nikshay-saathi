CREATE TABLE IF NOT EXISTS "adherence_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"reminder_id" uuid,
	"log_date" date NOT NULL,
	"status" boolean NOT NULL,
	"response_text" varchar(50),
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "escalations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"health_worker_id" uuid NOT NULL,
	"type" varchar(30) NOT NULL,
	"reason" text NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now(),
	"acknowledged_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"resolved_by" uuid
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "health_workers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(15) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" varchar(20) DEFAULT 'hw' NOT NULL,
	"region" varchar(100),
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "health_workers_email_unique" UNIQUE("email"),
	CONSTRAINT "health_workers_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "patients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"phone" varchar(15) NOT NULL,
	"language" varchar(10) DEFAULT 'en' NOT NULL,
	"regimen_type" varchar(50) DEFAULT 'standard_6mo_dots' NOT NULL,
	"treatment_start" date NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"health_worker_id" uuid,
	"risk_level" varchar(10) DEFAULT 'green' NOT NULL,
	"current_streak" integer DEFAULT 0 NOT NULL,
	"channel_pref" varchar(20) DEFAULT 'whatsapp' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "patients_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "qa_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"guardrail_triggered" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone,
	"channel" varchar(20) NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"message_content" text NOT NULL,
	"external_id" varchar(255),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "symptom_checkins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"checkin_date" date NOT NULL,
	"responses" jsonb NOT NULL,
	"severity_score" integer DEFAULT 0 NOT NULL,
	"escalated" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"health_worker_id" uuid NOT NULL,
	"visited_at" timestamp with time zone DEFAULT now(),
	"notes" text,
	"follow_up_date" date
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "uq_patient_date" ON "adherence_logs" ("patient_id","log_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_adherence_patient_date" ON "adherence_logs" ("patient_id","log_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_escalations_open" ON "escalations" ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_patients_hw" ON "patients" ("health_worker_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_patients_risk" ON "patients" ("risk_level");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_reminders_scheduled" ON "reminders" ("scheduled_at");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "adherence_logs" ADD CONSTRAINT "adherence_logs_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "adherence_logs" ADD CONSTRAINT "adherence_logs_reminder_id_reminders_id_fk" FOREIGN KEY ("reminder_id") REFERENCES "reminders"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "escalations" ADD CONSTRAINT "escalations_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "escalations" ADD CONSTRAINT "escalations_health_worker_id_health_workers_id_fk" FOREIGN KEY ("health_worker_id") REFERENCES "health_workers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "escalations" ADD CONSTRAINT "escalations_resolved_by_health_workers_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "health_workers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "patients" ADD CONSTRAINT "patients_health_worker_id_health_workers_id_fk" FOREIGN KEY ("health_worker_id") REFERENCES "health_workers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "qa_sessions" ADD CONSTRAINT "qa_sessions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reminders" ADD CONSTRAINT "reminders_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "symptom_checkins" ADD CONSTRAINT "symptom_checkins_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "visits" ADD CONSTRAINT "visits_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "visits" ADD CONSTRAINT "visits_health_worker_id_health_workers_id_fk" FOREIGN KEY ("health_worker_id") REFERENCES "health_workers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
