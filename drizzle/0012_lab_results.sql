CREATE TYPE "public"."lab_result_status" AS ENUM('uploading', 'draft', 'published', 'revoked');--> statement-breakpoint
CREATE TABLE "lab_results" (
	"id" uuid PRIMARY KEY NOT NULL,
	"branch_id" uuid NOT NULL,
	"patient_id" uuid,
	"appointment_id" uuid,
	"title" varchar(160) NOT NULL,
	"external_folio" varchar(80) NOT NULL,
	"result_date" date NOT NULL,
	"size_bytes" integer NOT NULL,
	"upload_fingerprint" varchar(64) NOT NULL,
	"status" "lab_result_status" DEFAULT 'uploading' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"uploaded_by" uuid,
	"published_by" uuid,
	"revoked_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"revocation_reason" varchar(300),
	CONSTRAINT "lab_results_published_patient_check" CHECK ("lab_results"."status" <> 'published' OR "lab_results"."patient_id" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_patient_id_users_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_revoked_by_users_id_fk" FOREIGN KEY ("revoked_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lab_results_branch_created_idx" ON "lab_results" USING btree ("branch_id","created_at","id");--> statement-breakpoint
CREATE INDEX "lab_results_patient_published_idx" ON "lab_results" USING btree ("patient_id","published_at","id") WHERE "lab_results"."status" = 'published';