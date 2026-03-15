
-- Establishments table (each restaurant owner)
CREATE TABLE public.establishments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  paid_until TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '15 days'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add establishment_id to existing tables
ALTER TABLE public.restaurant_tables ADD COLUMN establishment_id UUID REFERENCES public.establishments(id) ON DELETE CASCADE;
ALTER TABLE public.menu_items ADD COLUMN establishment_id UUID REFERENCES public.establishments(id) ON DELETE CASCADE;
ALTER TABLE public.orders ADD COLUMN establishment_id UUID REFERENCES public.establishments(id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;

-- Public policies for establishments (app-level auth via password)
CREATE POLICY "Anyone can view establishments" ON public.establishments FOR SELECT USING (true);
CREATE POLICY "Anyone can insert establishments" ON public.establishments FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update establishments" ON public.establishments FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete establishments" ON public.establishments FOR DELETE USING (true);

-- Add trigger for updated_at
CREATE TRIGGER update_establishments_updated_at BEFORE UPDATE ON public.establishments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.establishments;
