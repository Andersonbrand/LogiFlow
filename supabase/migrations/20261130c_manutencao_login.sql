-- Pré-checagem de login em manutenção (sem autenticar). Rode depois da 20261129e.
-- Retorna: ativo, bloqueado (ativo e o e-mail NÃO é do desenvolvedor), mensagem, previsao_retorno.
CREATE OR REPLACE FUNCTION manutencao_bloqueia_login(p_email text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE m sistema_manutencao%ROWTYPE; dev boolean;
BEGIN
    SELECT * INTO m FROM sistema_manutencao WHERE id = 1;
    IF NOT FOUND OR NOT m.ativo THEN RETURN jsonb_build_object('ativo', false, 'bloqueado', false); END IF;
    SELECT EXISTS (SELECT 1 FROM user_profiles p JOIN auth.users u ON u.id = p.id
                    WHERE lower(u.email) = lower(trim(p_email)) AND p.is_dev) INTO dev;
    RETURN jsonb_build_object('ativo', true, 'bloqueado', NOT dev, 'mensagem', m.mensagem, 'previsao_retorno', m.previsao_retorno);
END $$;
GRANT EXECUTE ON FUNCTION manutencao_bloqueia_login(text) TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
