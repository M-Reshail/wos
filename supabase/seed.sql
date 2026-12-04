-- ============================================================================
-- Whiteout Survival - Alliance Member Management System
-- Seed Data: Furnace Levels (Lv.1 - Lv.30, FC1 - FC10), Troop Tiers, Heroes
-- ============================================================================

-- 1. Furnace Levels (Ordered scale so sorting & averaging FC levels is accurate)
INSERT INTO public.furnace_levels (code, label, sort_order, is_active) VALUES
  ('Lv.1',  'Furnace Lv.1',  1,  true),
  ('Lv.2',  'Furnace Lv.2',  2,  true),
  ('Lv.3',  'Furnace Lv.3',  3,  true),
  ('Lv.4',  'Furnace Lv.4',  4,  true),
  ('Lv.5',  'Furnace Lv.5',  5,  true),
  ('Lv.6',  'Furnace Lv.6',  6,  true),
  ('Lv.7',  'Furnace Lv.7',  7,  true),
  ('Lv.8',  'Furnace Lv.8',  8,  true),
  ('Lv.9',  'Furnace Lv.9',  9,  true),
  ('Lv.10', 'Furnace Lv.10', 10, true),
  ('Lv.11', 'Furnace Lv.11', 11, true),
  ('Lv.12', 'Furnace Lv.12', 12, true),
  ('Lv.13', 'Furnace Lv.13', 13, true),
  ('Lv.14', 'Furnace Lv.14', 14, true),
  ('Lv.15', 'Furnace Lv.15', 15, true),
  ('Lv.16', 'Furnace Lv.16', 16, true),
  ('Lv.17', 'Furnace Lv.17', 17, true),
  ('Lv.18', 'Furnace Lv.18', 18, true),
  ('Lv.19', 'Furnace Lv.19', 19, true),
  ('Lv.20', 'Furnace Lv.20', 20, true),
  ('Lv.21', 'Furnace Lv.21', 21, true),
  ('Lv.22', 'Furnace Lv.22', 22, true),
  ('Lv.23', 'Furnace Lv.23', 23, true),
  ('Lv.24', 'Furnace Lv.24', 24, true),
  ('Lv.25', 'Furnace Lv.25', 25, true),
  ('Lv.26', 'Furnace Lv.26', 26, true),
  ('Lv.27', 'Furnace Lv.27', 27, true),
  ('Lv.28', 'Furnace Lv.28', 28, true),
  ('Lv.29', 'Furnace Lv.29', 29, true),
  ('Lv.30', 'Furnace Lv.30', 30, true),
  ('FC1',   'Fire Crystal 1',  31, true),
  ('FC2',   'Fire Crystal 2',  32, true),
  ('FC3',   'Fire Crystal 3',  33, true),
  ('FC4',   'Fire Crystal 4',  34, true),
  ('FC5',   'Fire Crystal 5',  35, true),
  ('FC6',   'Fire Crystal 6',  36, true),
  ('FC7',   'Fire Crystal 7',  37, true),
  ('FC8',   'Fire Crystal 8',  38, true),
  ('FC9',   'Fire Crystal 9',  39, true),
  ('FC10',  'Fire Crystal 10', 40, true)
ON CONFLICT (code) DO UPDATE
SET label = EXCLUDED.label,
    sort_order = EXCLUDED.sort_order;

-- 2. Troop Tiers (Extensible: Admin can add T12+ via System Settings)
INSERT INTO public.troop_tiers (code, label, sort_order, is_active) VALUES
  ('T9',  'Tier 9',  9,  true),
  ('T10', 'Tier 10', 10, true),
  ('T11', 'Tier 11', 11, true)
ON CONFLICT (code) DO UPDATE
SET label = EXCLUDED.label,
    sort_order = EXCLUDED.sort_order;

-- 3. Default Alliance Settings
INSERT INTO public.alliance_settings (id, alliance_name, alliance_tag, server_state)
VALUES (1, 'Frostguard Vanguard', 'FGV', 'State #1024')
ON CONFLICT (id) DO NOTHING;

-- 4. Whiteout Survival Hero Catalog (Gen 1 - Gen 6+)
INSERT INTO public.heroes (name, generation, hero_class, rarity, is_active, sort_order) VALUES
  ('Jeronimo', 1, 'Infantry', 'SSR', true, 10),
  ('Natalia',  1, 'Infantry', 'SSR', true, 20),
  ('Molly',    1, 'Lancer',   'SSR', true, 30),
  ('Zinman',   1, 'Marksman', 'SSR', true, 40),
  ('Sergey',   1, 'Infantry', 'SR',  true, 50),
  ('Jessie',   1, 'Lancer',   'SR',  true, 60),
  ('Patrick',  1, 'Infantry', 'SR',  true, 70),
  ('Bahiti',   1, 'Marksman', 'SR',  true, 80),
  ('Gina',     1, 'Marksman', 'SR',  true, 90),
  ('Jasser',   1, 'Marksman', 'SR',  true, 100),
  ('Seo-yoon', 1, 'Marksman', 'SR',  true, 110),
  ('Walis Bokan', 1, 'Lancer', 'SR', true, 120),
  ('Flint',    2, 'Infantry', 'SSR', true, 130),
  ('Philly',   2, 'Lancer',   'SSR', true, 140),
  ('Alonso',   2, 'Marksman', 'SSR', true, 150),
  ('Logan',    3, 'Infantry', 'SSR', true, 160),
  ('Mia',      3, 'Lancer',   'SSR', true, 170),
  ('Greg',     3, 'Marksman', 'SSR', true, 180),
  ('Ahmose',   4, 'Infantry', 'SSR', true, 190),
  ('Reina',    4, 'Lancer',   'SSR', true, 200),
  ('Lynn',     4, 'Marksman', 'SSR', true, 210),
  ('Hector',   5, 'Infantry', 'SSR', true, 220),
  ('Norah',    5, 'Lancer',   'SSR', true, 230),
  ('Gwen',     5, 'Marksman', 'SSR', true, 240),
  ('Wu Ming',  6, 'Infantry', 'SSR', true, 250),
  ('Renee',    6, 'Lancer',   'SSR', true, 260),
  ('Wayne',    6, 'Marksman', 'SSR', true, 270),
  ('Edith',    7, 'Infantry', 'SSR', true, 280),
  ('Gordon',   7, 'Lancer',   'SSR', true, 290),
  ('Bradley',  7, 'Marksman', 'SSR', true, 300)
ON CONFLICT ((lower(trim(name)))) DO NOTHING;
