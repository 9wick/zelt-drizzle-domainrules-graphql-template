-- Final guard for the noOverlap rule: two confirmed reservations of one room cannot share time,
-- even when concurrent requests both pass the rule.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "reservation"
  ADD CONSTRAINT "reservation_no_overlap"
  EXCLUDE USING gist ("room_id" WITH =, tstzrange("start_at", "end_at") WITH &&)
  WHERE ("status" = 'CONFIRMED');
