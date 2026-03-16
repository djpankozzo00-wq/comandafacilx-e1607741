
CREATE UNIQUE INDEX IF NOT EXISTS active_sessions_session_key_idx ON public.active_sessions (session_key);
