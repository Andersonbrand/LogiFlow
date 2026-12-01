import { useEffect, useState, useCallback } from 'react';
import { supabase } from 'services/supabaseClient';

/**
 * Modo manutenção do LogiFlow.
 * Tabela `sistema_manutencao` (1 linha, id = 1). Quando `ativo = true`, apenas
 * administradores acessam o sistema; os demais veem a tela "Em manutenção".
 *
 * O suporte pode ligar/desligar:
 *   • pela tela Admin → Acesso ao sistema; ou
 *   • pelo SQL Editor:  UPDATE sistema_manutencao SET ativo = true WHERE id = 1;
 */
export const MANUTENCAO_PADRAO = { ativo: false, mensagem: '', previsao_retorno: null };

export async function fetchManutencaoSistema() {
    const { data, error } = await supabase.from('sistema_manutencao').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    return data || MANUTENCAO_PADRAO;
}

export async function salvarManutencaoSistema({ ativo, mensagem, previsao_retorno, userId }) {
    const { error } = await supabase.from('sistema_manutencao').upsert({
        id: 1, ativo: !!ativo, mensagem: mensagem || null,
        previsao_retorno: previsao_retorno || null, atualizado_por: userId || null,
        updated_at: new Date().toISOString(),
    }, { onConflict: 'id' });
    if (error) throw error;
}

/** Lê o estado e se atualiza a cada 45 s e ao voltar para a aba. Falha de leitura = não bloqueia. */
export function useManutencaoSistema(intervaloMs = 45000) {
    const [manutencao, setManutencao] = useState(MANUTENCAO_PADRAO);
    const [carregado, setCarregado] = useState(false);

    const recarregar = useCallback(async () => {
        try { setManutencao(await fetchManutencaoSistema()); }
        catch { /* tabela ausente/rede fora: nunca trava o acesso por isso */ }
        finally { setCarregado(true); }
    }, []);

    useEffect(() => {
        recarregar();
        const t = setInterval(() => { if (document.visibilityState === 'visible') recarregar(); }, intervaloMs);
        const vis = () => { if (document.visibilityState === 'visible') recarregar(); };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
    }, [recarregar, intervaloMs]);

    return { manutencao, carregado, recarregar };
}

/**
 * Pré-checagem do login (sem autenticar): { ativo, bloqueado, mensagem, previsao_retorno }.
 * bloqueado = manutenção ativa e o e-mail NÃO é do desenvolvedor. Retorna null se a função não existir.
 */
export async function verificarBloqueioLogin(email) {
    try {
        const { data, error } = await supabase.rpc('manutencao_bloqueia_login', { p_email: String(email || '').trim() });
        if (error) return null;
        return data || null;
    } catch { return null; }
}
