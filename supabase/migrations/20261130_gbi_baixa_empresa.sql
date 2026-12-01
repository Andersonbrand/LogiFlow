-- ═══════════════════════════════════════════════════════════════════════════
-- Pacote 2026-11-30 — Entregas GBI: empresa por pedido + baixa com alerta de pendência.
-- Rode no SQL Editor do Supabase (idempotente, só ALTER leves).
-- ═══════════════════════════════════════════════════════════════════════════

-- Empresa responsável pelo pedido (nome, igual ao cadastro de Carretas → Empresas)
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS empresa          text;

-- Baixa da entrega (feita pelo operador/admin)
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS baixa_em         timestamptz;
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS baixa_por        uuid;
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS baixa_por_nome   text;
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS baixa_obs        text;
-- true = alerta especial ligado pelo operador (entrega pendente / faltou material)
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS alerta           boolean NOT NULL DEFAULT false;
-- itens que NÃO foram entregues: [{ descricao, quantidade, unidade }]
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS itens_faltantes  jsonb   NOT NULL DEFAULT '[]'::jsonb;

-- Novo status 'Parcial' (entregue, mas faltou material): recria a CHECK de status
DO $$
DECLARE c text;
BEGIN
    FOR c IN SELECT conname FROM pg_constraint
             WHERE conrelid = 'entregas_gbi'::regclass AND contype = 'c'
               AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
        EXECUTE format('ALTER TABLE entregas_gbi DROP CONSTRAINT %I', c);
    END LOOP;
    ALTER TABLE entregas_gbi ADD CONSTRAINT entregas_gbi_status_check
        CHECK (status IN ('Pendente', 'Parcial', 'Entregue', 'Cancelado'));
END $$;

CREATE INDEX IF NOT EXISTS idx_entregas_gbi_alerta ON entregas_gbi (alerta) WHERE alerta = true;
NOTIFY pgrst, 'reload schema';

-- ═══ Empresa "Confiance" (caminhões) = "Confiance Industria" (carretas) ═══
-- Unifica o nome já gravado, para a DRE geral somar caminhões + carretas na mesma empresa.
-- (O sistema também trata "Confiance" como "Confiance Industria" na leitura, então é seguro rodar a qualquer hora.)
DO $$
DECLARE t text;
BEGIN
    FOREACH t IN ARRAY ARRAY['romaneio_pedidos', 'romaneios_rascunho_pedidos', 'rascunho_pedidos', 'entregas_gbi']
    LOOP
        IF to_regclass(t) IS NOT NULL AND EXISTS (
            SELECT 1 FROM information_schema.columns WHERE table_name = t AND column_name = 'empresa') THEN
            EXECUTE format($f$UPDATE %I SET empresa = 'Confiance Industria' WHERE trim(empresa) ILIKE 'confiance'$f$, t);
        END IF;
    END LOOP;
END $$;

-- ═══ Fretes → "Tabela por empresa / veículo": empresa vinculada a cada frete negociado por cidade ═══
ALTER TABLE fretes_tabela_cidades ADD COLUMN IF NOT EXISTS empresa text;   -- vazio = vale para qualquer empresa
NOTIFY pgrst, 'reload schema';

-- ═══ Romaneio de Carretas com placa de CAMINHÃO ═══
-- Quando a placa escolhida é de um caminhão (tabela vehicles), o frete conta na DRE de Caminhões
-- e NÃO na DRE de Carretas. veiculo_id (carreta) fica nulo nesses registros.
ALTER TABLE carretas_romaneios ADD COLUMN IF NOT EXISTS veiculo_caminhao_id bigint;
ALTER TABLE carretas_romaneios ADD COLUMN IF NOT EXISTS placa_caminhao      text;
ALTER TABLE carretas_romaneios ADD COLUMN IF NOT EXISTS modelo_caminhao     text;
CREATE INDEX IF NOT EXISTS idx_carretas_rom_caminhao ON carretas_romaneios (veiculo_caminhao_id) WHERE veiculo_caminhao_id IS NOT NULL;
NOTIFY pgrst, 'reload schema';
