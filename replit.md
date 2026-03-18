# ComandaFácil — Replit Project

## Overview
ComandaFácil is a digital restaurant order management system (Comanda Eletrônica). It allows restaurant owners to manage tables, menus, and orders in real time. Customers can place orders via QR code / direct link.

## Architecture
- **Frontend**: React 18 + Vite + TypeScript (pure SPA, no backend server)
- **Database & Auth**: Supabase (PostgreSQL, Realtime, Storage)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Routing**: React Router v6
- **State**: TanStack Query + Supabase Realtime subscriptions

## Pages
- `/` — Landing page (marketing, registration/login dialog)
- `/dashboard` — Restaurant owner admin panel (tables, menu, orders)
- `/cliente` — Customer-facing order page (accessed via `?est=<id>&mesa=<table>`)
- `/super-admin` — Super-admin panel for managing all establishments

## Key Files
- `src/integrations/supabase/client.ts` — Supabase client (uses VITE_ env vars)
- `src/hooks/useRestaurant.ts` — Core data hooks with Supabase Realtime
- `src/pages/` — All page components
- `src/components/landing/` — Landing page sections
- `src/components/customer/` — Customer-facing components

## Environment Variables
All set via Replit Secrets (shared environment):
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase anon/public key
- `VITE_SUPABASE_PROJECT_ID` — Supabase project ID

## Supabase Project
- Project ID: `bqnttgnehgzerzfskymh`
- Tables: `establishments`, `restaurant_tables`, `menu_items`, `orders`, `order_items`, `active_sessions`, `testimonials`
- Realtime enabled on all tables
- Storage bucket: `menu-images` (public)

## Running the App
The workflow `Start application` runs `npm run dev` on port 5000.

## Deployment
Static frontend — can be deployed via Replit's autoscale deployment. Build command: `npm run build`.
