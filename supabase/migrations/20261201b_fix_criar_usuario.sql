-- ═══════════════════════════════════════════════════════════════════════════
-- Corrige "Database error saving new user" ao criar usuário (Admin → Usuários e cadastro).
--
-- Esse erro vem do Supabase Auth quando um TRIGGER em auth.users falha ao criar a linha em
-- user_profiles (coluna nova NOT NULL, CHECK de role, coluna inexistente...). O app já cria/atualiza o
-- perfil sozinho logo após o cadastro (createDriverUser / signUp), então o trigger precisa apenas
-- criar um perfil básico e NUNCA derrubar o cadastro.
--
-- PASSO 0 (opcional, só para diagnóstico — rode antes e guarde o resultado):
--   SELECT t.tgname, pg_get_triggerdef(t.oid) FROM pg_trigger t
--    WHERE t.tgrelid = 'auth.users'::regclass AND NOT t.tgisinternal;
--   SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
--    WHERE conrelid = 'public.user_profiles'::regclass;
--
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- ═══════════════════════════════════════════════════════════════════════════

-- Colunas que o cadastro do admin grava (ignora se já existirem)
ALTER TABLE public.user_profiles
    ADD COLUMN IF NOT EXISTS cnh_numero      text,
    ADD COLUMN IF NOT EXISTS cnh_categoria   text,
    ADD COLUMN IF NOT EXISTS cnh_vencimento  date,
    ADD COLUMN IF NOT EXISTS data_nascimento date,
    ADD COLUMN IF NOT EXISTS cnh_foto_url    text,
    ADD COLUMN IF NOT EXISTS tipo_veiculo    text,
    ADD COLUMN IF NOT EXISTS is_terceiro     boolean DEFAULT false,
    ADD COLUMN IF NOT EXISTS updated_at      timestamptz DEFAULT now();

-- Guarda uma cópia dos triggers/funções de auth.users que serão substituídos (para poder voltar atrás)
CREATE TABLE IF NOT EXISTS public._backup_triggers_auth_users (
    id          bigserial PRIMARY KEY,
    salvo_em    timestamptz DEFAULT now(),
    trigger_def text,
    funcao_def  text
);
ALTER TABLE public._backup_triggers_auth_users ENABLE ROW LEVEL SECURITY;  -- sem policy = só o dono/service role lê

INSERT INTO public._backup_triggers_auth_users (trigger_def, funcao_def)
SELECT pg_get_triggerdef(t.oid), pg_get_functiondef(t.tgfoid)
FROM pg_trigger t
JOIN pg_proc p ON p.oid = t.tgfoid
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE t.tgrelid = 'auth.users'::regclass AND NOT t.tgisinternal AND n.nspname = 'public';

-- Função nova: cria o perfil básico e NUNCA falha o cadastro.
-- Por segurança ignora qualquer "role" vindo dos metadados do cadastro (o app define o papel depois,
-- com a sessão do admin) — assim ninguém se cadastra como admin pela API pública.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    BEGIN
        INSERT INTO public.user_profiles (id, name, role)
        VALUES (NEW.id,
                COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1)),
                'operador')
        ON CONFLICT (id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'handle_new_user: perfil não criado para % (%)', NEW.id, SQLERRM;
    END;
    RETURN NEW;
END $$;

-- Remove os triggers antigos (função em public) de auth.users e instala um único
DO $$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT t.tgname
        FROM pg_trigger t
        JOIN pg_proc p ON p.oid = t.tgfoid
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE t.tgrelid = 'auth.users'::regclass AND NOT t.tgisinternal AND n.nspname = 'public'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON auth.users', r.tgname);
    END LOOP;
END $$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

NOTIFY pgrst, 'reload schema';
