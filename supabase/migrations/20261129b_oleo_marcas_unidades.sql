-- ═══════════════════════════════════════════════════════════════════════════
-- Óleos e aditivos: marcas e unidades de medida gerenciáveis pelo admin
-- (Troca de Óleo → Óleos e aditivos → Gerenciar marcas / unidades).
-- Rode no SQL Editor do Supabase (depois da 20261128).
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS oleo_marcas (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome       text NOT NULL UNIQUE,
    created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS oleo_unidades (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sigla      text NOT NULL UNIQUE,
    nome       text,
    created_at timestamptz DEFAULT now()
);

-- marcas já digitadas no catálogo viram registros da lista
INSERT INTO oleo_marcas (nome)
SELECT DISTINCT trim(marca) FROM oleo_catalogo WHERE marca IS NOT NULL AND trim(marca) <> ''
ON CONFLICT (nome) DO NOTHING;

-- unidades padrão (+ as já usadas)
INSERT INTO oleo_unidades (sigla, nome) VALUES
    ('L', 'Litros'), ('un', 'Unidade'), ('ml', 'Mililitros'), ('kg', 'Quilos')
ON CONFLICT (sigla) DO NOTHING;
INSERT INTO oleo_unidades (sigla, nome)
SELECT DISTINCT trim(unidade), trim(unidade) FROM oleo_catalogo WHERE unidade IS NOT NULL AND trim(unidade) <> ''
ON CONFLICT (sigla) DO NOTHING;

ALTER TABLE oleo_marcas ENABLE ROW LEVEL SECURITY;
ALTER TABLE oleo_unidades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "oleo_marcas_leitura" ON oleo_marcas;
CREATE POLICY "oleo_marcas_leitura" ON oleo_marcas FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "oleo_marcas_staff" ON oleo_marcas;
CREATE POLICY "oleo_marcas_staff" ON oleo_marcas FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')));

DROP POLICY IF EXISTS "oleo_unidades_leitura" ON oleo_unidades;
CREATE POLICY "oleo_unidades_leitura" ON oleo_unidades FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "oleo_unidades_staff" ON oleo_unidades;
CREATE POLICY "oleo_unidades_staff" ON oleo_unidades FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')));
