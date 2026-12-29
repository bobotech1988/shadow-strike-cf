-- ============================================================
-- SHADOW STRIKE: ĐỘT KÍCH ONLINE V6.0 — Supabase Schema
-- Cloud Save (PC <-> Mobile Sync), Global Leaderboard & Giftcodes
-- ============================================================

CREATE TABLE IF NOT EXISTS public.cf_players (
  player_id TEXT PRIMARY KEY CHECK (char_length(player_id) BETWEEN 4 AND 48),
  sync_code TEXT UNIQUE NOT NULL CHECK (char_length(sync_code) BETWEEN 4 AND 16),
  nickname TEXT NOT NULL CHECK (char_length(nickname) BETWEEN 2 AND 24),
  rank_level INT NOT NULL DEFAULT 1 CHECK (rank_level >= 1 AND rank_level <= 10),
  xp INT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  gp INT NOT NULL DEFAULT 6500 CHECK (gp >= 0),
  kills INT NOT NULL DEFAULT 0 CHECK (kills >= 0),
  deaths INT NOT NULL DEFAULT 0 CHECK (deaths >= 0),
  headshots INT NOT NULL DEFAULT 0 CHECK (headshots >= 0),
  wins INT NOT NULL DEFAULT 0 CHECK (wins >= 0),
  matches INT NOT NULL DEFAULT 0 CHECK (matches >= 0),
  profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cf_players_kills_desc
  ON public.cf_players (kills DESC, headshots DESC);

CREATE INDEX IF NOT EXISTS idx_cf_players_sync_code
  ON public.cf_players (sync_code);

ALTER TABLE public.cf_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cf_players_select_public" ON public.cf_players;
CREATE POLICY "cf_players_select_public"
  ON public.cf_players FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "cf_players_insert_public" ON public.cf_players;
CREATE POLICY "cf_players_insert_public"
  ON public.cf_players FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(player_id) >= 4 AND char_length(nickname) >= 2);

DROP POLICY IF EXISTS "cf_players_update_public" ON public.cf_players;
CREATE POLICY "cf_players_update_public"
  ON public.cf_players FOR UPDATE
  TO anon, authenticated
  USING (char_length(player_id) >= 4)
  WITH CHECK (char_length(nickname) >= 2 AND gp >= 0 AND kills >= 0);

-- Giftcodes table
CREATE TABLE IF NOT EXISTS public.cf_giftcodes (
  code TEXT PRIMARY KEY,
  reward_gp INT NOT NULL DEFAULT 0 CHECK (reward_gp >= 0),
  reward_tokens INT NOT NULL DEFAULT 0 CHECK (reward_tokens >= 0),
  description TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.cf_giftcodes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cf_giftcodes_read_active" ON public.cf_giftcodes;
CREATE POLICY "cf_giftcodes_read_active"
  ON public.cf_giftcodes FOR SELECT
  TO anon, authenticated
  USING (active = true);

-- Giftcode claims (duplicate-proof per player_id + code)
CREATE TABLE IF NOT EXISTS public.cf_giftcode_claims (
  player_id TEXT NOT NULL CHECK (char_length(player_id) BETWEEN 4 AND 48),
  code TEXT NOT NULL REFERENCES public.cf_giftcodes(code) ON DELETE CASCADE,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, code)
);

CREATE INDEX IF NOT EXISTS idx_cf_giftcode_claims_code
  ON public.cf_giftcode_claims (code);

ALTER TABLE public.cf_giftcode_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cf_claims_select" ON public.cf_giftcode_claims;
CREATE POLICY "cf_claims_select"
  ON public.cf_giftcode_claims FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "cf_claims_insert" ON public.cf_giftcode_claims;
CREATE POLICY "cf_claims_insert"
  ON public.cf_giftcode_claims FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(player_id) >= 4);

-- Seed starter viral Giftcodes!
INSERT INTO public.cf_giftcodes (code, reward_gp, reward_tokens, description, active)
VALUES
  ('DOTKICH', 3000, 0, 'Quà Tân Thủ Đột Kích Online (+3,000 GP)', true),
  ('VVIP2026', 5000, 1, 'Siêu Quà VVIP 2026 (+5,000 GP & +1 Hộp Tự Chọn VVIP!)', true),
  ('SHADOWCF', 2500, 0, 'Mã Quà Cộng Đồng Shadow Strike (+2,500 GP)', true),
  ('TANTHU', 2000, 0, 'Quà Khởi Nghiệp Xạ Thủ (+2,000 GP)', true)
ON CONFLICT (code) DO UPDATE SET
  reward_gp = EXCLUDED.reward_gp,
  reward_tokens = EXCLUDED.reward_tokens,
  description = EXCLUDED.description,
  active = EXCLUDED.active;
