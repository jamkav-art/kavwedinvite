-- WedInviter: stop public reading of customer orders, events and media.
-- RUN ONLY AFTER the matching website update is live. Run before it,
-- every customer invitation would stop opening.
-- Changes access rules only. No customer data is changed or deleted.

BEGIN;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvps  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read for active/paid orders" ON public.orders;
DROP POLICY IF EXISTS "Allow public read for events" ON public.events;
DROP POLICY IF EXISTS "Allow public read for media" ON public.media;
DROP POLICY IF EXISTS "Allow public insert for RSVPs" ON public.rsvps;

-- Also closes any similar rule that was saved under another name.
REVOKE ALL ON public.orders, public.events, public.media, public.rsvps
  FROM anon, authenticated;

COMMIT;

-- Check: all four rows should say false, false.
SELECT t AS table_name,
       has_table_privilege('anon', 'public.' || t, 'SELECT') AS public_can_read,
       has_table_privilege('anon', 'public.' || t, 'INSERT') AS public_can_add
FROM unnest(ARRAY['orders','events','media','rsvps']) AS t;
