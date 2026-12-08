-- ═══════════════════════════════════════════════════════════════════════════
-- Entregas em Guanambi: Status, Cidade/bairro e Forma de pagamento viram listas EDITÁVEIS
-- (admin e operador criam, editam e excluem). Substitui a lista de formas que ficava em app_settings.
-- Rode no SQL Editor do Supabase (depois da 20261202).
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.gbi_opcoes (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo       text NOT NULL CHECK (tipo IN ('status', 'cidade', 'forma_pagamento')),
    valor      text NOT NULL,
    ordem      integer NOT NULL DEFAULT 0,
    sistema    boolean NOT NULL DEFAULT false,   -- status que movem as regras do módulo (não renomeia/exclui)
    created_at timestamptz DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_gbi_opcoes_tipo_valor ON public.gbi_opcoes (tipo, lower(valor));

-- O status deixa de ser limitado aos 4 valores antigos (o app protege os que têm regra própria)
DO $$
DECLARE r record;
BEGIN
    FOR r IN SELECT conname FROM pg_constraint
             WHERE conrelid = 'public.entregas_gbi'::regclass AND contype = 'c'
               AND pg_get_constraintdef(oid) ILIKE '%status%' AND pg_get_constraintdef(oid) ILIKE '%Pendente%'
    LOOP
        EXECUTE format('ALTER TABLE public.entregas_gbi DROP CONSTRAINT %I', r.conname);
    END LOOP;
END $$;

-- Sementes (só se a tabela estiver vazia)
INSERT INTO public.gbi_opcoes (tipo, valor, ordem, sistema)
SELECT 'status', v, o, true FROM (VALUES ('Pendente', 1), ('Parcial', 2), ('Entregue', 3), ('Cancelado', 4)) t(v, o)
WHERE NOT EXISTS (SELECT 1 FROM public.gbi_opcoes WHERE tipo = 'status');

-- Formas de pagamento: aproveita a lista que o admin já tinha salva; senão, o padrão
DO $$
DECLARE lista jsonb;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.gbi_opcoes WHERE tipo = 'forma_pagamento') THEN
        BEGIN
            SELECT value->'lista' INTO lista FROM public.app_settings WHERE key = 'formas_pagamento_gbi';
        EXCEPTION WHEN OTHERS THEN lista := NULL;
        END;
        IF lista IS NOT NULL AND jsonb_typeof(lista) = 'array' AND jsonb_array_length(lista) > 0 THEN
            INSERT INTO public.gbi_opcoes (tipo, valor, ordem)
            SELECT 'forma_pagamento', trim(x.v), x.o FROM jsonb_array_elements_text(lista) WITH ORDINALITY AS x(v, o)
            WHERE trim(x.v) <> '' ON CONFLICT DO NOTHING;
        ELSE
            INSERT INTO public.gbi_opcoes (tipo, valor, ordem) VALUES
                ('forma_pagamento', 'Nota assinada', 1), ('forma_pagamento', 'Receber no local à vista', 2),
                ('forma_pagamento', 'Receber no local a prazo - Cheque', 3), ('forma_pagamento', 'Boleto', 4),
                ('forma_pagamento', 'Transferência (Pix)', 5), ('forma_pagamento', 'Depósito em dinheiro', 6)
            ON CONFLICT DO NOTHING;
        END IF;
    END IF;
END $$;

-- Cidades/bairros: Guanambi + os já usados nos pedidos
INSERT INTO public.gbi_opcoes (tipo, valor, ordem)
SELECT 'cidade', c, row_number() OVER (ORDER BY (c <> 'Guanambi'), c)
FROM (SELECT 'Guanambi' AS c UNION SELECT DISTINCT trim(cidade) FROM public.entregas_gbi WHERE trim(coalesce(cidade, '')) <> '') s
WHERE NOT EXISTS (SELECT 1 FROM public.gbi_opcoes WHERE tipo = 'cidade')
ON CONFLICT DO NOTHING;

ALTER TABLE public.gbi_opcoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "gbi_opcoes_leitura" ON public.gbi_opcoes;
CREATE POLICY "gbi_opcoes_leitura" ON public.gbi_opcoes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "gbi_opcoes_staff" ON public.gbi_opcoes;
CREATE POLICY "gbi_opcoes_staff" ON public.gbi_opcoes FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin', 'master', 'staff', 'operador')))
    WITH CHECK (EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role IN ('admin', 'master', 'staff', 'operador')));

DO $$ BEGIN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gbi_opcoes; EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;
NOTIFY pgrst, 'reload schema';
