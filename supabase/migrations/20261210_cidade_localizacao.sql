-- Localização exata das cidades da Tabela de Frete (resolve nomes ambíguos como "Julião, BA").
-- O mapa do romaneio e o cálculo da rota passam a usar estas coordenadas em vez de só o nome.
ALTER TABLE public.carretas_fretes ADD COLUMN IF NOT EXISTS latitude         double precision;
ALTER TABLE public.carretas_fretes ADD COLUMN IF NOT EXISTS longitude        double precision;
ALTER TABLE public.carretas_fretes ADD COLUMN IF NOT EXISTS local_referencia text;   -- ex.: "Julião — Malhada, Bahia"
NOTIFY pgrst, 'reload schema';
