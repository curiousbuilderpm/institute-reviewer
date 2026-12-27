CREATE TYPE "public"."guild_club_category" AS ENUM('hobby', 'gaming', 'book', 'networking');--> statement-breakpoint
CREATE TYPE "public"."guild_persona" AS ENUM('teacher', 'parent', 'student', 'staff', 'institute');--> statement-breakpoint
CREATE TYPE "public"."guild_post_type" AS ENUM('job', 'tuition', 'institute_ad', 'celebration', 'club_update', 'discussion');--> statement-breakpoint
CREATE TYPE "public"."guild_reaction_type" AS ENUM('like', 'celebrate', 'insightful', 'support');--> statement-breakpoint
CREATE TYPE "public"."guild_status" AS ENUM('published', 'flagged', 'hidden');--> statement-breakpoint
CREATE TABLE "guild_bookmarks" (
	"post_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guild_bookmarks_post_id_profile_id_pk" PRIMARY KEY("post_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "guild_club_members" (
	"club_slug" text NOT NULL,
	"profile_id" uuid NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guild_club_members_club_slug_profile_id_pk" PRIMARY KEY("club_slug","profile_id")
);
--> statement-breakpoint
CREATE TABLE "guild_clubs" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"category" "guild_club_category" NOT NULL,
	"icon" text DEFAULT '✨' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"parent_id" uuid,
	"author_id" uuid NOT NULL,
	"author_display_name" text NOT NULL,
	"body" text NOT NULL,
	"status" "guild_status" DEFAULT 'published' NOT NULL,
	"report_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"author_display_name" text NOT NULL,
	"role_tag" "guild_persona",
	"post_type" "guild_post_type" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"institution_id" uuid,
	"club_slug" text,
	"city" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"link_url" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "guild_status" DEFAULT 'published' NOT NULL,
	"report_count" integer DEFAULT 0 NOT NULL,
	"auto_flags" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guild_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"guest_key_hash" text,
	"display_name" text NOT NULL,
	"persona_tag" "guild_persona",
	"headline" text,
	"city" text,
	"institution_id" uuid,
	"bridge_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guild_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "guild_profiles_guest_key_hash_unique" UNIQUE("guest_key_hash")
);
--> statement-breakpoint
CREATE TABLE "guild_reactions" (
	"post_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"type" "guild_reaction_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guild_reactions_post_id_profile_id_pk" PRIMARY KEY("post_id","profile_id")
);
--> statement-breakpoint
CREATE TABLE "guild_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid,
	"comment_id" uuid,
	"reporter_profile_id" uuid,
	"reason" "report_reason" NOT NULL,
	"details" text,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guild_bookmarks" ADD CONSTRAINT "guild_bookmarks_post_id_guild_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."guild_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_bookmarks" ADD CONSTRAINT "guild_bookmarks_profile_id_guild_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."guild_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_club_members" ADD CONSTRAINT "guild_club_members_club_slug_guild_clubs_slug_fk" FOREIGN KEY ("club_slug") REFERENCES "public"."guild_clubs"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_club_members" ADD CONSTRAINT "guild_club_members_profile_id_guild_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."guild_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_comments" ADD CONSTRAINT "guild_comments_post_id_guild_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."guild_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_comments" ADD CONSTRAINT "guild_comments_author_id_guild_profiles_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."guild_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_posts" ADD CONSTRAINT "guild_posts_author_id_guild_profiles_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."guild_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_posts" ADD CONSTRAINT "guild_posts_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_posts" ADD CONSTRAINT "guild_posts_club_slug_guild_clubs_slug_fk" FOREIGN KEY ("club_slug") REFERENCES "public"."guild_clubs"("slug") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_profiles" ADD CONSTRAINT "guild_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_profiles" ADD CONSTRAINT "guild_profiles_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_reactions" ADD CONSTRAINT "guild_reactions_post_id_guild_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."guild_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_reactions" ADD CONSTRAINT "guild_reactions_profile_id_guild_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."guild_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_reports" ADD CONSTRAINT "guild_reports_post_id_guild_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."guild_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_reports" ADD CONSTRAINT "guild_reports_comment_id_guild_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."guild_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guild_reports" ADD CONSTRAINT "guild_reports_reporter_profile_id_guild_profiles_id_fk" FOREIGN KEY ("reporter_profile_id") REFERENCES "public"."guild_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guild_bookmarks_profile_idx" ON "guild_bookmarks" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "guild_members_profile_idx" ON "guild_club_members" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "guild_comments_post_idx" ON "guild_comments" USING btree ("post_id","created_at");--> statement-breakpoint
CREATE INDEX "guild_posts_feed_idx" ON "guild_posts" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "guild_posts_type_idx" ON "guild_posts" USING btree ("post_type","created_at");--> statement-breakpoint
CREATE INDEX "guild_posts_institution_idx" ON "guild_posts" USING btree ("institution_id");--> statement-breakpoint
CREATE INDEX "guild_posts_club_idx" ON "guild_posts" USING btree ("club_slug");--> statement-breakpoint
CREATE INDEX "guild_posts_author_idx" ON "guild_posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "guild_reports_status_idx" ON "guild_reports" USING btree ("status","created_at");--> statement-breakpoint
-- Integrity guards (hand-written; Drizzle's DSL does not express these).
ALTER TABLE "guild_profiles" ADD CONSTRAINT "guild_profiles_identity" CHECK ("user_id" IS NOT NULL OR "guest_key_hash" IS NOT NULL);
--> statement-breakpoint
ALTER TABLE "guild_profiles" ADD CONSTRAINT "guild_profiles_name_len" CHECK (char_length("display_name") BETWEEN 2 AND 60);
--> statement-breakpoint
ALTER TABLE "guild_posts" ADD CONSTRAINT "guild_posts_title_len" CHECK (char_length("title") BETWEEN 3 AND 140);
--> statement-breakpoint
ALTER TABLE "guild_posts" ADD CONSTRAINT "guild_posts_body_len" CHECK (char_length("body") BETWEEN 1 AND 3000);
--> statement-breakpoint
ALTER TABLE "guild_comments" ADD CONSTRAINT "guild_comments_body_len" CHECK (char_length("body") BETWEEN 1 AND 1500);
--> statement-breakpoint
ALTER TABLE "guild_comments" ADD CONSTRAINT "guild_comments_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "guild_comments"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "guild_reports" ADD CONSTRAINT "guild_reports_target" CHECK (("post_id" IS NULL) <> ("comment_id" IS NULL));
