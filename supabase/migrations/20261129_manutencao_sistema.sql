-- ═══════════════════════════════════════════════════════════════════════════
-- Modo manutenção do LogiFlow (bloqueia o acesso de não-admins durante
-- atualizações/ajustes no banco). Rode no SQL Editor do Supabase.
--
-- Para ligar manualmente:    UPDATE sistema_manutencao SET ativo = true,
--                              mensagem = 'Atualização em andamento.' WHERE id = 1;
-- Para desligar:             UPDATE sistema_manutencao SET ativo = false WHERE id = 1;
-- (também dá para ligar/desligar em Admin → Acesso ao sistema)
-- ═══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS sistema_manutencao (
    id               int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    ativo            boolean NOT NULL DEFAULT false,
    mensagem         text,
    previsao_retorno timestamptz,
    atualizado_por   uuid,
    updated_at       timestamptz DEFAULT now()
);
INSERT INTO sistema_manutencao (id, ativo) VALUES (1, false) ON CONFLICT (id) DO NOTHING;

ALTER TABLE sistema_manutencao ENABLE ROW LEVEL SECURITY;

-- leitura pública (a tela de login precisa saber, antes de autenticar)
DROP POLICY IF EXISTS "manutencao_leitura" ON sistema_manutencao;
CREATE POLICY "manutencao_leitura" ON sistema_manutencao FOR SELECT TO anon, authenticated USING (true);

-- somente admin altera
DROP POLICY IF EXISTS "manutencao_admin_escreve" ON sistema_manutencao;
CREATE POLICY "manutencao_admin_escreve" ON sistema_manutencao FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin'));
