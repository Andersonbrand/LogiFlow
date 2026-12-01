-- ═══════════════════════════════════════════════════════════════════════════
-- LogiFlow — Troca de Óleo: ajustes (alertas lidos + numeração sequencial)
-- Execute no Supabase SQL Editor DEPOIS de 20260826_troca_oleo.sql
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) ALERTAS LIDOS (cada usuário marca os seus) ──────────────────────────
-- chave = plano | status | data da última troca | KM da última troca.
-- Quando o óleo é trocado de novo (nova base) ou o alerta piora (Atenção →
-- Vencido), a chave muda e o alerta volta a aparecer sozinho.
CREATE TABLE IF NOT EXISTS oleo_alertas_lidos (
    user_id  uuid        NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    chave    text        NOT NULL,
    lido_em  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, chave)
);
ALTER TABLE oleo_alertas_lidos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "oleo_alertas_lidos_proprio" ON oleo_alertas_lidos;
CREATE POLICY "oleo_alertas_lidos_proprio" ON oleo_alertas_lidos FOR ALL
    USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ─── 2) NUMERAÇÃO SEQUENCIAL DAS REQUISIÇÕES (sem buracos) ──────────────────
-- Antes o número era uma identidade (1, 2, 3...) e nunca voltava atrás.
-- Agora: a nova requisição recebe MAX+1 e, ao excluir uma, todas as seguintes
-- descem um número (excluiu a 3 → a 4 vira 3, a 5 vira 4...).
ALTER TABLE oleo_requisicoes ALTER COLUMN numero DROP IDENTITY IF EXISTS;

-- Renumera as já existentes pela ordem de criação (corrige o 002 sem o 001)
WITH ordem AS (
    SELECT id, row_number() OVER (ORDER BY created_at, id) AS n FROM oleo_requisicoes
)
UPDATE oleo_requisicoes r SET numero = ordem.n FROM ordem WHERE r.id = ordem.id;

CREATE OR REPLACE FUNCTION oleo_req_numero_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('oleo_requisicoes_numero'));
    NEW.numero := COALESCE((SELECT MAX(numero) FROM oleo_requisicoes), 0) + 1;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION oleo_req_numero_delete() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('oleo_requisicoes_numero'));
    UPDATE oleo_requisicoes SET numero = numero - 1 WHERE numero > OLD.numero;
    RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS trg_oleo_req_numero_insert ON oleo_requisicoes;
CREATE TRIGGER trg_oleo_req_numero_insert BEFORE INSERT ON oleo_requisicoes
    FOR EACH ROW EXECUTE FUNCTION oleo_req_numero_insert();

DROP TRIGGER IF EXISTS trg_oleo_req_numero_delete ON oleo_requisicoes;
CREATE TRIGGER trg_oleo_req_numero_delete AFTER DELETE ON oleo_requisicoes
    FOR EACH ROW EXECUTE FUNCTION oleo_req_numero_delete();

-- ─── VERIFICAÇÃO ────────────────────────────────────────────────────────────
-- SELECT numero, veiculo_placa, created_at FROM oleo_requisicoes ORDER BY numero;
