CREATE TABLE "llm_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"query" text NOT NULL,
	"response" text NOT NULL,
	"guardrail_triggered" integer DEFAULT 0 NOT NULL,
	"model" varchar(50) DEFAULT 'mock-rag-kb' NOT NULL,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
DROP INDEX "idx_escalations_open";--> statement-breakpoint
DROP INDEX "idx_patients_risk";--> statement-breakpoint
DROP INDEX "idx_reminders_scheduled";--> statement-breakpoint
ALTER TABLE "llm_logs" ADD CONSTRAINT "llm_logs_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_escalations_open" ON "escalations" USING btree ("status") WHERE status = 'open';--> statement-breakpoint
CREATE INDEX "idx_patients_risk" ON "patients" USING btree ("risk_level") WHERE status = 'active';--> statement-breakpoint
CREATE INDEX "idx_reminders_scheduled" ON "reminders" USING btree ("scheduled_at") WHERE status = 'pending';