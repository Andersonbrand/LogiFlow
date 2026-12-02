-- ═══════════════════════════════════════════════════════════════════════════
-- Troca de Óleo: sistemas editáveis pelo admin (Motor, Diferencial, Graxa...)
-- Antes os sistemas eram fixos no código e travados por CHECK no banco.
-- Rode no SQL Editor do Supabase (depois da 20261130d).
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS oleo_sistemas (
    id             text PRIMARY KEY,                 -- identificador (slug) estável, ex.: 'motor', 'graxa'
    label          text NOT NULL,
    icon           text NOT NULL DEFAULT 'Circle',
    cor            text NOT NULL DEFAULT '#475569',
    bg             text NOT NULL DEFAULT '#F1F5F9',
    intervalo_km   integer NOT NULL DEFAULT 10000,
    intervalo_dias integer NOT NULL DEFAULT 180,
    ordem          integer NOT NULL DEFAULT 0,
    created_at     timestamptz DEFAULT now()
);

INSERT INTO oleo_sistemas (id, label, icon, cor, bg, intervalo_km, intervalo_dias, ordem) VALUES
    ('motor',       'Motor',              'Cog',       '#D97706', '#FEF3C7', 10000, 180, 1),
    ('diferencial', 'Diferencial',        'Settings2', '#2563EB', '#DBEAFE', 50000, 365, 2),
    ('cambio',      'Caixa de câmbio',    'Settings',  '#7C3AED', '#EDE9FE', 50000, 365, 3),
    ('direcao',     'Direção hidráulica', 'Circle',    '#059669', '#D1FAE5', 40000, 365, 4),
    ('graxa',       'Graxa',              'Droplet',   '#0F766E', '#CCFBF1',  5000,  90, 5)
ON CONFLICT (id) DO NOTHING;

-- Remove as travas CHECK que limitavam "sistema" aos 4 valores antigos
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT c.conname, t.relname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE c.contype = 'c'
          AND t.relname IN ('oleo_catalogo', 'oleo_planos', 'oleo_trocas')
          AND pg_get_constraintdef(c.oid) ILIKE '%sistema%'
          AND pg_get_constraintdef(c.oid) ILIKE '%motor%'
    LOOP
        EXECUTE format('ALTER TABLE %I DROP CONSTRAINT %I', r.relname, r.conname);
    END LOOP;
END $$;

ALTER TABLE oleo_sistemas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "oleo_sistemas_leitura" ON oleo_sistemas;
CREATE POLICY "oleo_sistemas_leitura" ON oleo_sistemas FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "oleo_sistemas_staff" ON oleo_sistemas;
CREATE POLICY "oleo_sistemas_staff" ON oleo_sistemas FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'staff', 'operador', 'master')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'staff', 'operador', 'master')));

DO $$
BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE oleo_sistemas; EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;
