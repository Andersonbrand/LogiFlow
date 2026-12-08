-- ═══════════════════════════════════════════════════════════════════════════
-- Nível "desenvolvedor" (is_dev) — admin + Acesso ao sistema + usa o sistema em manutenção.
-- O papel (role) continua 'admin', então todas as regras RLS/telas de admin seguem valendo.
-- Rode no SQL Editor do Supabase (depois da 20261129_manutencao_sistema.sql).
-- ═══════════════════════════════════════════════════════════════════════════
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_dev boolean NOT NULL DEFAULT false;

-- Só um desenvolvedor (ou o SQL Editor / service role) pode alterar is_dev — ninguém se promove sozinho.
CREATE OR REPLACE FUNCTION proteger_is_dev() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.is_dev AND auth.uid() IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_dev) THEN
            NEW.is_dev := false;
        END IF;
    ELSIF NEW.is_dev IS DISTINCT FROM OLD.is_dev AND auth.uid() IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_dev) THEN
        NEW.is_dev := OLD.is_dev;
    END IF;
    RETURN NEW;
END $$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_proteger_is_dev ON user_profiles;
CREATE TRIGGER trg_proteger_is_dev BEFORE INSERT OR UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION proteger_is_dev();

-- Promove o desenvolvedor responsável (admin + desenvolvedor).
-- TROQUE o e-mail abaixo pelo do desenvolvedor antes de rodar.
UPDATE user_profiles SET is_dev = true, role = 'admin'
 WHERE id IN (SELECT id FROM auth.users WHERE lower(email) = 'SEU-EMAIL@exemplo.com');

-- Manutenção: somente o desenvolvedor liga/desliga
DROP POLICY IF EXISTS "manutencao_admin_escreve" ON sistema_manutencao;
DROP POLICY IF EXISTS "manutencao_dev_escreve" ON sistema_manutencao;
CREATE POLICY "manutencao_dev_escreve" ON sistema_manutencao FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_dev))
    WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND is_dev));

NOTIFY pgrst, 'reload schema';
-- Conferência:  SELECT p.name, u.email, p.role, p.is_dev FROM user_profiles p JOIN auth.users u ON u.id = p.id WHERE p.is_dev;
