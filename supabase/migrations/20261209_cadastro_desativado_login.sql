-- ═══════════════════════════════════════════════════════════════════════════
-- Correção do login de cadastros desativados
--
-- 1) A função admin_definir_ativo gravava banned_until = 'infinity'. O Supabase Auth não consegue ler esse
--    valor e o login de quem estava desativado dava "Database error querying schema". Agora grava uma data
--    real, 100 anos à frente (o mesmo que "876000h" do painel do Supabase). E conserta quem já foi gravado.
-- 2) Nova função pública cadastro_desativado(e-mail): o login pergunta ANTES de autenticar (igual à
--    manutenção) e mostra a mensagem amigável no centro da tela, mesmo sem a pessoa conseguir entrar.
-- Rode no SQL Editor do Supabase (depois da 20261203).
-- ═══════════════════════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.admin_definir_ativo(p_user uuid, p_ativo boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_alvo_dev boolean;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND role = 'admin') THEN
        RAISE EXCEPTION 'Apenas administradores podem ativar ou desativar cadastros.';
    END IF;
    IF p_user = auth.uid() AND p_ativo = false THEN
        RAISE EXCEPTION 'Você não pode desativar o seu próprio cadastro.';
    END IF;
    SELECT COALESCE(is_dev, false) INTO v_alvo_dev FROM public.user_profiles WHERE id = p_user;
    IF v_alvo_dev AND p_ativo = false
       AND NOT EXISTS (SELECT 1 FROM public.user_profiles WHERE id = auth.uid() AND COALESCE(is_dev, false)) THEN
        RAISE EXCEPTION 'Somente o desenvolvedor pode desativar o cadastro do desenvolvedor.';
    END IF;

    UPDATE public.user_profiles
       SET ativo = p_ativo, desativado_em = CASE WHEN p_ativo THEN NULL ELSE now() END, updated_at = now()
     WHERE id = p_user;

    -- Bloqueio no Supabase Auth: data REAL (nunca 'infinity', que o Auth não sabe ler)
    BEGIN
        UPDATE auth.users SET banned_until = CASE WHEN p_ativo THEN NULL ELSE now() + interval '100 years' END WHERE id = p_user;
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'admin_definir_ativo: não foi possível alterar banned_until (%). O app continua bloqueando pelo perfil.', SQLERRM;
    END;
END $$;

REVOKE ALL ON FUNCTION public.admin_definir_ativo(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_definir_ativo(uuid, boolean) TO authenticated;

-- Conserta os cadastros que já foram desativados com 'infinity'
UPDATE auth.users SET banned_until = now() + interval '100 years' WHERE banned_until = 'infinity'::timestamptz;

-- Pré-checagem do login (sem autenticar): este e-mail está desativado?
CREATE OR REPLACE FUNCTION public.cadastro_desativado(p_email text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_profiles up JOIN auth.users u ON u.id = up.id
        WHERE lower(u.email) = lower(trim(p_email)) AND up.ativo = false
    );
$$;
REVOKE ALL ON FUNCTION public.cadastro_desativado(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cadastro_desativado(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
