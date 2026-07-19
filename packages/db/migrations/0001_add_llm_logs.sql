CREATE TABLE IF NOT EXISTS "llm_logs" (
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
DO $$ BEGIN
 ALTER TABLE "llm_logs" ADD CONSTRAINT "llm_logs_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
