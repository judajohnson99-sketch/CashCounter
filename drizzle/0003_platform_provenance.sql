CREATE TABLE "platform_sources" (
	"platform_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	CONSTRAINT "platform_sources_platform_id_source_id_pk" PRIMARY KEY("platform_id","source_id")
);
--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "legal_entity" text;--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "operational_notice" text;--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "verification_status" "verification_status" DEFAULT 'UNVERIFIED' NOT NULL;--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "last_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "verified_by" text;--> statement-breakpoint
ALTER TABLE "platforms" ADD COLUMN "provenance_notes" text;--> statement-breakpoint
ALTER TABLE "platform_sources" ADD CONSTRAINT "platform_sources_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_sources" ADD CONSTRAINT "platform_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "platform_sources_source_idx" ON "platform_sources" USING btree ("source_id");--> statement-breakpoint
ALTER TABLE "platforms" ADD CONSTRAINT "platforms_verified_has_date" CHECK ("platforms"."verification_status" NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR "platforms"."last_verified_at" IS NOT NULL);