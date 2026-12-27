ALTER TABLE "review_ratings" ADD COLUMN "comment" text;--> statement-breakpoint
ALTER TABLE "review_ratings" ADD CONSTRAINT "review_ratings_comment_len" CHECK ("comment" IS NULL OR char_length("comment") BETWEEN 1 AND 280);
