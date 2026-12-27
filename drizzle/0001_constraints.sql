-- Data-integrity guards that Drizzle's schema DSL does not express.
ALTER TABLE "review_ratings" ADD CONSTRAINT "review_ratings_score_range" CHECK ("score" BETWEEN 1 AND 5);
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_overall_range" CHECK ("overall_rating" BETWEEN 1 AND 5);
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_summary_len" CHECK (char_length("summary") BETWEEN 20 AND 600);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_phone_e164" CHECK ("phone_e164" ~ '^\+[1-9][0-9]{7,14}$');
