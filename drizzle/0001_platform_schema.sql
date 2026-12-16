CREATE TYPE "public"."availability_class" AS ENUM('GUARANTEED', 'CONDITIONAL', 'ACCOUNT_DEPENDENT');--> statement-breakpoint
CREATE TYPE "public"."check_type" AS ENUM('REGISTRATION', 'ENTERTAINMENT', 'SWEEPSTAKES', 'PROMO_CURRENCY', 'REDEMPTION');--> statement-breakpoint
CREATE TYPE "public"."jurisdiction_kind" AS ENUM('STATE', 'DISTRICT');--> statement-breakpoint
CREATE TYPE "public"."reset_type" AS ENUM('FIXED_DAILY', 'ROLLING_FROM_CLAIM', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."reward_frequency" AS ENUM('ONE_TIME', 'DAILY', 'WEEKLY', 'MONTHLY', 'INTERVAL', 'IRREGULAR', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."reward_type" AS ENUM('DAILY_BONUS', 'SIGNUP_BONUS', 'MAIL_IN_REQUEST', 'SOCIAL_MEDIA_PROMO', 'REFERRAL_BONUS', 'LOYALTY', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."rule_origin" AS ENUM('OPERATOR', 'STATE_LAW');--> statement-breakpoint
CREATE TYPE "public"."rule_status" AS ENUM('AVAILABLE', 'PARTIALLY_AVAILABLE', 'RESTRICTED');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('OFFICIAL_RULES', 'OFFICIAL_SUPPORT', 'OFFICIAL_SITE', 'REGULATOR', 'NEWS', 'THIRD_PARTY');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('VERIFIED', 'PARTIALLY_VERIFIED', 'THIRD_PARTY_REPORTED', 'ACCOUNT_DEPENDENT', 'UNVERIFIED');--> statement-breakpoint
CREATE TABLE "affiliate_info" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_id" uuid NOT NULL,
	"partner_name" text,
	"affiliate_url" text NOT NULL,
	"terms_url" text,
	"disclosure_label" text DEFAULT 'Sponsored' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"field" text NOT NULL,
	"previous_value" jsonb,
	"new_value" jsonb,
	"editor_user_id" uuid,
	"editor_label" text NOT NULL,
	"source_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jurisdictions" (
	"code" varchar(2) PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" "jurisdiction_kind" NOT NULL,
	CONSTRAINT "jurisdictions_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "platforms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"official_url" text NOT NULL,
	"rules_url" text,
	"support_url" text,
	"logo_url" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platforms_slug_unique" UNIQUE("slug"),
	CONSTRAINT "platforms_slug_format" CHECK ("platforms"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "redemption_rule_sources" (
	"redemption_rule_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	CONSTRAINT "redemption_rule_sources_redemption_rule_id_source_id_pk" PRIMARY KEY("redemption_rule_id","source_id")
);
--> statement-breakpoint
CREATE TABLE "redemption_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_id" uuid NOT NULL,
	"currency_code" text NOT NULL,
	"min_cash_redemption" numeric(18, 4),
	"min_gift_card_redemption" numeric(18, 4),
	"usd_value_per_unit" numeric(18, 6),
	"playthrough_multiplier" numeric(8, 2),
	"playthrough_notes" text,
	"additional_conditions" text,
	"expiration_rules" text,
	"verification_requirements" text,
	"minimum_age" smallint,
	"verification_status" "verification_status" DEFAULT 'UNVERIFIED' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"verified_by" text,
	"provenance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "redemption_rules_nonnegative" CHECK (("redemption_rules"."min_cash_redemption" IS NULL OR "redemption_rules"."min_cash_redemption" >= 0)
      AND ("redemption_rules"."min_gift_card_redemption" IS NULL OR "redemption_rules"."min_gift_card_redemption" >= 0)
      AND ("redemption_rules"."usd_value_per_unit" IS NULL OR "redemption_rules"."usd_value_per_unit" >= 0)
      AND ("redemption_rules"."playthrough_multiplier" IS NULL OR "redemption_rules"."playthrough_multiplier" >= 0)),
	CONSTRAINT "redemption_rules_minimum_age" CHECK ("redemption_rules"."minimum_age" IS NULL OR "redemption_rules"."minimum_age" BETWEEN 1 AND 120),
	CONSTRAINT "redemption_rules_verified_has_date" CHECK ("redemption_rules"."verification_status" NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR "redemption_rules"."last_verified_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "referral_program_sources" (
	"referral_program_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	CONSTRAINT "referral_program_sources_referral_program_id_source_id_pk" PRIMARY KEY("referral_program_id","source_id")
);
--> statement-breakpoint
CREATE TABLE "referral_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_id" uuid NOT NULL,
	"description" text,
	"referrer_reward" text,
	"referee_reward" text,
	"requirements" text,
	"terms_url" text,
	"active" boolean DEFAULT true NOT NULL,
	"verification_status" "verification_status" DEFAULT 'UNVERIFIED' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"verified_by" text,
	"provenance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_programs_verified_has_date" CHECK ("referral_programs"."verification_status" NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR "referral_programs"."last_verified_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "reward_rule_sources" (
	"reward_rule_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	CONSTRAINT "reward_rule_sources_reward_rule_id_source_id_pk" PRIMARY KEY("reward_rule_id","source_id")
);
--> statement-breakpoint
CREATE TABLE "reward_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_id" uuid NOT NULL,
	"reward_type" "reward_type" NOT NULL,
	"currency_code" text NOT NULL,
	"currency_name" text NOT NULL,
	"amount_min" numeric(18, 4),
	"amount_max" numeric(18, 4),
	"availability_class" "availability_class" NOT NULL,
	"frequency" "reward_frequency" DEFAULT 'UNKNOWN' NOT NULL,
	"reset_type" "reset_type" DEFAULT 'UNKNOWN' NOT NULL,
	"reset_local_time" time,
	"reset_timezone" text,
	"reset_interval_minutes" integer,
	"eligibility_notes" text,
	"active" boolean DEFAULT true NOT NULL,
	"verification_status" "verification_status" DEFAULT 'UNVERIFIED' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"verified_by" text,
	"provenance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_rules_amounts_nonnegative" CHECK (("reward_rules"."amount_min" IS NULL OR "reward_rules"."amount_min" >= 0) AND ("reward_rules"."amount_max" IS NULL OR "reward_rules"."amount_max" >= 0)),
	CONSTRAINT "reward_rules_amount_range" CHECK ("reward_rules"."amount_min" IS NULL OR "reward_rules"."amount_max" IS NULL OR "reward_rules"."amount_min" <= "reward_rules"."amount_max"),
	CONSTRAINT "reward_rules_reset_fields" CHECK (("reward_rules"."reset_type" = 'FIXED_DAILY' AND "reward_rules"."reset_local_time" IS NOT NULL AND "reward_rules"."reset_timezone" IS NOT NULL AND "reward_rules"."reset_interval_minutes" IS NULL)
       OR ("reward_rules"."reset_type" = 'ROLLING_FROM_CLAIM' AND "reward_rules"."reset_interval_minutes" IS NOT NULL AND "reward_rules"."reset_interval_minutes" > 0 AND "reward_rules"."reset_local_time" IS NULL)
       OR ("reward_rules"."reset_type" = 'UNKNOWN' AND "reward_rules"."reset_local_time" IS NULL AND "reward_rules"."reset_timezone" IS NULL AND "reward_rules"."reset_interval_minutes" IS NULL)),
	CONSTRAINT "reward_rules_verified_has_date" CHECK ("reward_rules"."verification_status" NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR "reward_rules"."last_verified_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"type" "source_type" NOT NULL,
	"title" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "state_rule_sources" (
	"state_rule_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	CONSTRAINT "state_rule_sources_state_rule_id_source_id_pk" PRIMARY KEY("state_rule_id","source_id")
);
--> statement-breakpoint
CREATE TABLE "state_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_id" uuid NOT NULL,
	"jurisdiction_code" varchar(2) NOT NULL,
	"check_type" "check_type" NOT NULL,
	"status" "rule_status" NOT NULL,
	"origin" "rule_origin" NOT NULL,
	"effective_from" timestamp with time zone,
	"effective_until" timestamp with time zone,
	"notes" text,
	"verification_status" "verification_status" DEFAULT 'UNVERIFIED' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"verified_by" text,
	"provenance_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "state_rules_effective_range" CHECK ("state_rules"."effective_from" IS NULL OR "state_rules"."effective_until" IS NULL OR "state_rules"."effective_from" < "state_rules"."effective_until"),
	CONSTRAINT "state_rules_verified_has_date" CHECK ("state_rules"."verification_status" NOT IN ('VERIFIED', 'PARTIALLY_VERIFIED') OR "state_rules"."last_verified_at" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "affiliate_info" ADD CONSTRAINT "affiliate_info_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_editor_user_id_users_id_fk" FOREIGN KEY ("editor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption_rule_sources" ADD CONSTRAINT "redemption_rule_sources_redemption_rule_id_redemption_rules_id_fk" FOREIGN KEY ("redemption_rule_id") REFERENCES "public"."redemption_rules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption_rule_sources" ADD CONSTRAINT "redemption_rule_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemption_rules" ADD CONSTRAINT "redemption_rules_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_program_sources" ADD CONSTRAINT "referral_program_sources_referral_program_id_referral_programs_id_fk" FOREIGN KEY ("referral_program_id") REFERENCES "public"."referral_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_program_sources" ADD CONSTRAINT "referral_program_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_programs" ADD CONSTRAINT "referral_programs_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule_sources" ADD CONSTRAINT "reward_rule_sources_reward_rule_id_reward_rules_id_fk" FOREIGN KEY ("reward_rule_id") REFERENCES "public"."reward_rules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rule_sources" ADD CONSTRAINT "reward_rule_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_rules" ADD CONSTRAINT "reward_rules_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_rule_sources" ADD CONSTRAINT "state_rule_sources_state_rule_id_state_rules_id_fk" FOREIGN KEY ("state_rule_id") REFERENCES "public"."state_rules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_rule_sources" ADD CONSTRAINT "state_rule_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_rules" ADD CONSTRAINT "state_rules_platform_id_platforms_id_fk" FOREIGN KEY ("platform_id") REFERENCES "public"."platforms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "state_rules" ADD CONSTRAINT "state_rules_jurisdiction_code_jurisdictions_code_fk" FOREIGN KEY ("jurisdiction_code") REFERENCES "public"."jurisdictions"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "affiliate_info_platform_idx" ON "affiliate_info" USING btree ("platform_id");--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "redemption_rule_sources_source_idx" ON "redemption_rule_sources" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "redemption_rules_platform_idx" ON "redemption_rules" USING btree ("platform_id");--> statement-breakpoint
CREATE INDEX "referral_program_sources_source_idx" ON "referral_program_sources" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "referral_programs_platform_idx" ON "referral_programs" USING btree ("platform_id");--> statement-breakpoint
CREATE INDEX "reward_rule_sources_source_idx" ON "reward_rule_sources" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "reward_rules_platform_idx" ON "reward_rules" USING btree ("platform_id");--> statement-breakpoint
CREATE INDEX "state_rule_sources_source_idx" ON "state_rule_sources" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "state_rules_platform_jurisdiction_idx" ON "state_rules" USING btree ("platform_id","jurisdiction_code");