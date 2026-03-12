-- ============================================================
-- Servisní Kniha - Seed Data
-- Default service categories with Czech names and lucide icons
-- ============================================================

-- Clear existing system categories (idempotent seed)
DELETE FROM public.service_categories WHERE is_system = TRUE;

INSERT INTO public.service_categories (name, icon, color, sort_order, is_system) VALUES
    ('Výměna oleje',        'Droplets',        '#f59e0b',  1, TRUE),
    ('Výměna filtrů',       'Filter',          '#8b5cf6',  2, TRUE),
    ('Pneumatiky - nákup',  'Circle',          '#3b82f6',  3, TRUE),
    ('Přezutí pneumatik',   'RefreshCw',       '#06b6d4',  4, TRUE),
    ('STK',                 'ClipboardCheck',  '#10b981',  5, TRUE),
    ('Emise',               'Wind',            '#6366f1',  6, TRUE),
    ('Pojištění',           'Shield',          '#ec4899',  7, TRUE),
    ('Dálniční známka',     'Ticket',          '#f97316',  8, TRUE),
    ('Oprava',              'Wrench',          '#ef4444',  9, TRUE),
    ('Porucha',             'AlertTriangle',   '#dc2626', 10, TRUE),
    ('Karoserie/lak',       'Paintbrush',      '#a855f7', 11, TRUE),
    ('DPF aditivum',        'Flame',           '#78716c', 12, TRUE),
    ('Brzdové destičky',    'Disc',            '#64748b', 13, TRUE),
    ('Baterie/akumulátor',  'Battery',         '#eab308', 14, TRUE),
    ('Jiné',                'MoreHorizontal',  '#9ca3af', 99, TRUE);
