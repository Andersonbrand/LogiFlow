-- ═══════════════════════════════════════════════════════════════════════════
-- 1) Desativar/ativar cadastros de usuários SEM excluí-los (preserva todo o histórico).
--    user_profiles.ativo = false  →  o usuário não entra no LogiFlow ("Cadastro Desativado").
--    A função admin_definir_ativo também BLOQUEIA o login no Supabase Auth (banned_until), então o bloqueio
--    vale no servidor e não só na tela. Reativar remove o bloqueio.
-- 2) Limpa a configuração do antigo aviso de cobrança (a funcionalidade foi removida do app).
-- Rode no SQL Editor do Supabase.
-- ═══════════════════════════════════════════════════════════════════════════
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS ativo         boolean NOT NULL DEFAULT true;
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS desativado_em timestamptz;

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

    -- Bloqueio no Supabase Auth: impede novo login e a renovação da sessão
    BEGIN
        UPDATE auth.users SET banned_until = CASE WHEN p_ativo THEN NULL ELSE now() + interval '100 years' END WHERE id = p_user;
    EXCEPTION WHEN OTHERS THEN
        RAISE WARNING 'admin_definir_ativo: não foi possível alterar banned_until (%). O app continua bloqueando pelo perfil.', SQLERRM;
    END;
END $$;

REVOKE ALL ON FUNCTION public.admin_definir_ativo(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_definir_ativo(uuid, boolean) TO authenticated;

DELETE FROM public.app_settings WHERE key = 'aviso_cobranca';

NOTIFY pgrst, 'reload schema';
