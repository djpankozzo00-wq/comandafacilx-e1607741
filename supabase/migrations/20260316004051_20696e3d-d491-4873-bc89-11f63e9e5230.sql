
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS notes text DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT NULL;

CREATE TABLE IF NOT EXISTS public.active_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id uuid REFERENCES public.establishments(id) ON DELETE CASCADE,
  session_key text NOT NULL,
  page text NOT NULL DEFAULT 'customer',
  last_seen_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active sessions" ON public.active_sessions FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can insert active sessions" ON public.active_sessions FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can update active sessions" ON public.active_sessions FOR UPDATE TO public USING (true);
CREATE POLICY "Anyone can delete active sessions" ON public.active_sessions FOR DELETE TO public USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.active_sessions;
