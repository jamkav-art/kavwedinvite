-- Access rules for customer data: orders, events, media and rsvps.
--
-- The website reads and writes these tables only on the server, with the
-- service role key, which is not limited by these rules. Visitors therefore
-- get no direct access at all. Do not add public policies here: orders hold
-- phone numbers, email addresses and payment details.
--
-- Same rules as supabase/migrations/20261225_close_public_read.sql

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE rsvps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read for active/paid orders" ON orders;
DROP POLICY IF EXISTS "Allow public read for events" ON events;
DROP POLICY IF EXISTS "Allow public read for media" ON media;
DROP POLICY IF EXISTS "Allow public insert for RSVPs" ON rsvps;
DROP POLICY IF EXISTS "Allow admin read for RSVPs" ON rsvps;

REVOKE ALL ON orders, events, media, rsvps FROM anon, authenticated;

-- Shows any rules that remain on these tables. Expected: none.
SELECT tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename IN ('orders', 'events', 'media', 'rsvps')
ORDER BY tablename, policyname;
