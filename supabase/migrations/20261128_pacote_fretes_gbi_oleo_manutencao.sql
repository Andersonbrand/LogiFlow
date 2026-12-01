-- ═══════════════════════════════════════════════════════════════════════════
-- PACOTE 2026-11-28 — Tabela de frete por cidade, romaneio com várias empresas,
-- Entregas GBI, catálogo de óleos/aditivos com marca e Manutenções dos motoristas.
-- Execute no Supabase SQL Editor (pode rodar mais de uma vez).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) TABELA DE FRETE POR CIDADE (carretas e caminhões) ────────────────────
CREATE TABLE IF NOT EXISTS fretes_tabela_cidades (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    veiculo_tipo    text NOT NULL DEFAULT 'carreta' CHECK (veiculo_tipo IN ('carreta', 'caminhao')),
    cidade          text NOT NULL,
    km_ida_volta    numeric(10, 1),
    valor_final     numeric(12, 2) NOT NULL,
    observacao      text,
    created_at      timestamptz DEFAULT now(),
    updated_at      timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fretes_tabela_cidades_tipo ON fretes_tabela_cidades (veiculo_tipo);

ALTER TABLE fretes_tabela_cidades ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ftc_select" ON fretes_tabela_cidades;
CREATE POLICY "ftc_select" ON fretes_tabela_cidades FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "ftc_write" ON fretes_tabela_cidades;
CREATE POLICY "ftc_write" ON fretes_tabela_cidades FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));

-- Romaneio (carretas): modo "tabela de frete por cidade" + várias empresas responsáveis
ALTER TABLE carretas_romaneios
    ADD COLUMN IF NOT EXISTS frete_tabela_id  uuid,
    ADD COLUMN IF NOT EXISTS frete_tabela_ref text,
    ADD COLUMN IF NOT EXISTS empresas         text[] DEFAULT '{}';

UPDATE carretas_romaneios SET empresas = ARRAY[empresa]
 WHERE (empresas IS NULL OR empresas = '{}') AND empresa IS NOT NULL AND empresa <> '';

-- ── 2) ENTREGAS GBI (painel de gerenciamento — cadastro manual pelo admin) ──
-- itens:      [{ descricao, categoria: 'Cimento'|'Outros', valor, percentual, frete }]
-- motoristas: [{ motorista_id, nome, placa }]
CREATE TABLE IF NOT EXISTS entregas_gbi (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_pedido  text NOT NULL,
    cliente        text,
    cidade         text,
    data_entrega   date NOT NULL DEFAULT CURRENT_DATE,
    status         text NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Entregue', 'Cancelado')),
    itens          jsonb NOT NULL DEFAULT '[]'::jsonb,
    motoristas     jsonb NOT NULL DEFAULT '[]'::jsonb,
    valor_total    numeric(14, 2) NOT NULL DEFAULT 0,
    frete_total    numeric(14, 2) NOT NULL DEFAULT 0,
    observacoes    text,
    criado_por     uuid,
    created_at     timestamptz DEFAULT now(),
    updated_at     timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_entregas_gbi_data ON entregas_gbi (data_entrega DESC);

ALTER TABLE entregas_gbi ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "gbi_admin_all" ON entregas_gbi;
CREATE POLICY "gbi_admin_all" ON entregas_gbi FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador')));

-- ── 3) MANUTENÇÕES INFORMADAS PELOS MOTORISTAS (caminhões e carretas) ───────
CREATE TABLE IF NOT EXISTS manutencoes_motorista (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    motorista_id   uuid NOT NULL,
    origem         text NOT NULL DEFAULT 'caminhao' CHECK (origem IN ('caminhao', 'carreta')),
    placa          text NOT NULL,
    oficina        text NOT NULL,
    km             numeric(12, 1),
    servico        text NOT NULL,
    valor          numeric(12, 2) NOT NULL DEFAULT 0,
    data_manutencao date NOT NULL DEFAULT CURRENT_DATE,
    created_at     timestamptz DEFAULT now(),
    updated_at     timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_manut_motorista_mot ON manutencoes_motorista (motorista_id, data_manutencao DESC);
CREATE INDEX IF NOT EXISTS idx_manut_motorista_placa ON manutencoes_motorista (placa);

ALTER TABLE manutencoes_motorista ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "manut_mot_own" ON manutencoes_motorista;
CREATE POLICY "manut_mot_own" ON manutencoes_motorista FOR ALL TO authenticated
    USING (motorista_id = auth.uid())
    WITH CHECK (motorista_id = auth.uid());
DROP POLICY IF EXISTS "manut_mot_admin" ON manutencoes_motorista;
CREATE POLICY "manut_mot_admin" ON manutencoes_motorista FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador', 'mecanico')))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'operador', 'mecanico')));

-- ── 4) ÓLEOS E ADITIVOS COM MARCA + QUANTIDADES POR PLANO ───────────────────
ALTER TABLE oleo_catalogo
    ADD COLUMN IF NOT EXISTS tipo    text NOT NULL DEFAULT 'oleo',
    ADD COLUMN IF NOT EXISTS marca   text,
    ADD COLUMN IF NOT EXISTS unidade text NOT NULL DEFAULT 'L';
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'oleo_catalogo_tipo_chk') THEN
        ALTER TABLE oleo_catalogo ADD CONSTRAINT oleo_catalogo_tipo_chk CHECK (tipo IN ('oleo', 'aditivo'));
    END IF;
END $$;

-- itens do plano: [{ catalogo_id, nome, marca, tipo, quantidade, unidade }]
ALTER TABLE oleo_planos ADD COLUMN IF NOT EXISTS itens jsonb NOT NULL DEFAULT '[]'::jsonb;
