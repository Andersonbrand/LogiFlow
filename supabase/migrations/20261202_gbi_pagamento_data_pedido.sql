-- Entregas em Guanambi: data do pedido e forma de pagamento por pedido.
-- (As opções de forma de pagamento ficam em app_settings → 'formas_pagamento_gbi', editáveis pelo admin.)
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS data_pedido      date;
ALTER TABLE entregas_gbi ADD COLUMN IF NOT EXISTS forma_pagamento  text;
CREATE INDEX IF NOT EXISTS idx_entregas_gbi_data_pedido ON entregas_gbi (data_pedido DESC);
NOTIFY pgrst, 'reload schema';
