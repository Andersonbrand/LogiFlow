-- ═══════════════════════════════════════════════════════════════════════════
-- Manutenções dos motoristas: catálogo de oficinas/serviços (cadastrado pelo admin),
-- fotos anexas e observação. Rode no SQL Editor do Supabase (depois da 20261128).
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS manutencao_oficinas (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome       text NOT NULL UNIQUE,
    ativo      boolean NOT NULL DEFAULT true,
    created_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS manutencao_servicos (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome       text NOT NULL UNIQUE,
    ativo      boolean NOT NULL DEFAULT true,
    created_at timestamptz DEFAULT now()
);

ALTER TABLE manutencao_oficinas  ENABLE ROW LEVEL SECURITY;
ALTER TABLE manutencao_servicos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "manut_oficinas_ler" ON manutencao_oficinas;
CREATE POLICY "manut_oficinas_ler" ON manutencao_oficinas FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "manut_oficinas_admin" ON manutencao_oficinas;
CREATE POLICY "manut_oficinas_admin" ON manutencao_oficinas FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')));

DROP POLICY IF EXISTS "manut_servicos_ler" ON manutencao_servicos;
CREATE POLICY "manut_servicos_ler" ON manutencao_servicos FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "manut_servicos_admin" ON manutencao_servicos;
CREATE POLICY "manut_servicos_admin" ON manutencao_servicos FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')));

-- Aproveita o que os motoristas já digitaram até hoje como ponto de partida do catálogo
INSERT INTO manutencao_oficinas (nome)
    SELECT DISTINCT trim(oficina) FROM manutencoes_motorista WHERE trim(coalesce(oficina, '')) <> '' ON CONFLICT DO NOTHING;
INSERT INTO manutencao_servicos (nome)
    SELECT DISTINCT trim(servico) FROM manutencoes_motorista WHERE trim(coalesce(servico, '')) <> '' AND length(trim(servico)) <= 80 ON CONFLICT DO NOTHING;

-- Fotos (URLs públicas) e observação livre no registro
ALTER TABLE manutencoes_motorista ADD COLUMN IF NOT EXISTS fotos_urls  jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE manutencoes_motorista ADD COLUMN IF NOT EXISTS observacao   text;

-- Bucket das fotos (público: o app usa getPublicUrl)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('manutencoes-fotos', 'manutencoes-fotos', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

DROP POLICY IF EXISTS "manut_fotos_select_public" ON storage.objects;
CREATE POLICY "manut_fotos_select_public" ON storage.objects FOR SELECT USING (bucket_id = 'manutencoes-fotos');
DROP POLICY IF EXISTS "manut_fotos_insert_auth" ON storage.objects;
CREATE POLICY "manut_fotos_insert_auth" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'manutencoes-fotos' AND auth.role() = 'authenticated');
DROP POLICY IF EXISTS "manut_fotos_update_auth" ON storage.objects;
CREATE POLICY "manut_fotos_update_auth" ON storage.objects FOR UPDATE USING (bucket_id = 'manutencoes-fotos' AND auth.role() = 'authenticated');
DROP POLICY IF EXISTS "manut_fotos_delete_admin" ON storage.objects;
CREATE POLICY "manut_fotos_delete_admin" ON storage.objects FOR DELETE USING (
    bucket_id = 'manutencoes-fotos' AND EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'master')));

NOTIFY pgrst, 'reload schema';
