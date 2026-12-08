-- Entregas GBI: vários pedidos no mesmo lançamento (agrupados como romaneio)
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS lancamento_id uuid;
CREATE INDEX IF NOT EXISTS idx_entregas_gbi_lancamento ON entregas_gbi(lancamento_id) WHERE lancamento_id IS NOT NULL;
NOTIFY pgrst, 'reload schema';
