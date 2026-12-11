import { createClient } from '@supabase/supabase-js';

import { supabase } from './supabaseClient';

// Sprint 2 — User profiles & roles
export async function fetchUserProfile(userId) {
    const { data, error } = await supabase
        .from('user_profiles').select('*').eq('id', userId).single();
    if (error) return null;
    return data;
}

/** Por padrão NÃO traz cadastros desativados (listas de escolha). O admin → Usuários passa incluirDesativados:true. */
export async function fetchAllUsers({ incluirDesativados = false } = {}) {
    const lista = await buscarTodosUsuarios();
    return incluirDesativados ? lista : (lista || []).filter(u => u.ativo !== false);
}

async function buscarTodosUsuarios() {
    // Tenta buscar via RPC que une user_profiles + auth.users (retorna email)
    // Só funciona para admins — SECURITY DEFINER verifica o role internamente.
    try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_users_with_email');
        if (!rpcError && rpcData && rpcData.length > 0) {
            // Complementa com todos os campos de user_profiles mesclando pelo id
            const { data: profiles } = await supabase.from('user_profiles').select('*').order('name');
            if (profiles) {
                const emailMap = Object.fromEntries((rpcData).map(r => [r.id, r.email]));
                return profiles.map(p => ({ ...p, email: emailMap[p.id] || null }));
            }
            return rpcData;
        }
    } catch {
        // silencioso — cai no fallback
    }

    // Fallback: busca sem email (migration ainda nao executada)
    const { data, error } = await supabase
        .from('user_profiles').select('*').order('name');
    if (error) throw error;
    return data;
}

/** Pré-checagem do login (sem autenticar): este e-mail está com o cadastro desativado? Falha = false (não bloqueia). */
export async function verificarCadastroDesativado(email) {
    try {
        const e = String(email || '').trim();
        if (!e) return false;
        const { data, error } = await supabase.rpc('cadastro_desativado', { p_email: e });
        return !error && data === true;
    } catch { return false; }
}

/** Desativa/ativa o cadastro sem excluir (histórico preservado). Só admin; bloqueia também o login no Auth. */
export async function setUsuarioAtivo(userId, ativo) {
    const { error } = await supabase.rpc('admin_definir_ativo', { p_user: userId, p_ativo: !!ativo });
    if (error) throw error;
}

export async function updateUserProfile(userId, updates) {
    const { data, error } = await supabase
        .from('user_profiles').update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId).select().single();
    if (error) throw error;
    return data;
}

export async function upsertUserProfile(userId, profile) {
    const { data, error } = await supabase
        .from('user_profiles').upsert({ id: userId, ...profile }).select().single();
    if (error) throw error;
    return data;
}

// Sprint 4 — Notifications
// Início do mês corrente (00:00 do dia 1, horário local) em ISO.
// Notificações anteriores a isso "vencem" e deixam de aparecer.
export function inicioDoMesAtualISO() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0).toISOString();
}

export async function fetchNotifications(userId) {
    const { data, error } = await supabase
        .from('notifications').select('*, romaneios(numero)')
        .eq('user_id', userId)
        .gte('created_at', inicioDoMesAtualISO())
        .order('created_at', { ascending: false }).limit(50);
    if (error) return [];
    return data;
}

export async function markNotificationRead(id) {
    await supabase.from('notifications').update({ lida: true }).eq('id', id);
}

export async function markAllNotificationsRead(userId) {
    await supabase.from('notifications').update({ lida: true })
        .eq('user_id', userId).eq('lida', false);
}

// Limpa (exclui) todas as notificações do usuário
export async function clearAllNotifications(userId) {
    const { error } = await supabase.from('notifications').delete().eq('user_id', userId);
    if (error) throw error;
}

// Remove uma notificação específica do usuário
export async function deleteNotification(id) {
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) throw error;
}

// Sprint 2 — Maintenance alerts
export async function fetchMaintenanceAlerts() {
    const { data, error } = await supabase
        .from('maintenance_alerts').select('*, vehicles(placa, tipo)')
        .eq('resolvido', false).order('created_at', { ascending: false });
    if (error) return [];
    return data;
}

export async function createMaintenanceAlert(vehicleId, tipo, mensagem) {
    const { error } = await supabase.from('maintenance_alerts')
        .insert({ vehicle_id: vehicleId, tipo, mensagem });
    if (error) throw error;
}

export async function resolveMaintenanceAlert(id) {
    await supabase.from('maintenance_alerts').update({ resolvido: true }).eq('id', id);
}

// ────────────────────────────────────────────────────────────────────────────
// Motoristas — cadastro pelo admin
// Requer as colunas extras em user_profiles. Execute no SQL Editor do Supabase:
//   ALTER TABLE user_profiles
//     ADD COLUMN IF NOT EXISTS cnh_numero       TEXT,
//     ADD COLUMN IF NOT EXISTS cnh_categoria    TEXT,
//     ADD COLUMN IF NOT EXISTS cnh_vencimento   DATE,
//     ADD COLUMN IF NOT EXISTS data_nascimento  DATE,
//     ADD COLUMN IF NOT EXISTS cnh_foto_url     TEXT;
// ────────────────────────────────────────────────────────────────────────────

/**
 * Cria um novo usuário (motorista) via signUp e salva o perfil completo.
 * Usa cliente temporário isolado (persistSession: false) para não afetar
 * a sessão do admin nem disparar redirecionamentos no app.
 */
export async function createDriverUser(supabaseClient, { nome, email, senha, role, tipoVeiculo, cnhNumero, cnhCategoria, cnhVencimento, dataNascimento, cnhFotoUrl, is_terceiro }) {
    // Cliente temporário isolado — não compartilha sessão com o app
    const tempClient = createClient(
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_ANON_KEY,
        { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const realRoleForMeta = role === 'motorista_carreta' ? 'motorista' : role;

    const { data: signUpData, error: signUpError } = await tempClient.auth.signUp({
        email: email.trim(),
        password: senha,
        options: { data: { name: nome.trim(), role: realRoleForMeta } },
    });
    if (signUpError) throw signUpError;

    const newUserId = signUpData.user?.id;
    if (!newUserId) throw new Error('Usuário não foi criado. Verifique se o e-mail já está em uso.');

    const realRole = role === 'motorista_carreta' ? 'motorista' : role;
    const extra = role === 'motorista_carreta' ? { tipo_veiculo: 'carreta' }
                : role === 'motorista'          ? { tipo_veiculo: tipoVeiculo || 'caminhao' }
                : {};

    const profilePayload = {
        id:              newUserId,
        name:            nome.trim(),
        role:            realRole,
        ...extra,
        cnh_numero:      cnhNumero      || null,
        cnh_categoria:   cnhCategoria   || null,
        cnh_vencimento:  cnhVencimento  || null,
        data_nascimento: dataNascimento || null,
        cnh_foto_url:    cnhFotoUrl     || null,
        is_terceiro:     is_terceiro    || false,
        updated_at:      new Date().toISOString(),
    };

    // Aguarda o trigger do Supabase criar o perfil antes de tentar salvar
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Aguarda o trigger do Supabase criar o perfil (é assíncrono)
    for (let attempt = 0; attempt < 6; attempt++) {
        await sleep(attempt === 0 ? 1000 : 500);

        // Verifica se o perfil já existe
        const { data: existing } = await supabaseClient
            .from('user_profiles')
            .select('id')
            .eq('id', newUserId)
            .maybeSingle();

        if (existing) {
            // Perfil existe: faz update com os dados completos
            const { error: updateErr } = await supabaseClient
                .from('user_profiles')
                .update(profilePayload)
                .eq('id', newUserId);
            if (updateErr) throw updateErr;
            return newUserId;
        }

        // Perfil ainda não existe: tenta insert direto
        const { error: insertErr } = await supabaseClient
            .from('user_profiles')
            .insert(profilePayload);

        if (!insertErr) return newUserId;

        // Conflito: trigger criou entre o select e o insert — vai tentar update na próxima iteração
        if (insertErr.code !== '23505') throw insertErr;
    }

    // Última tentativa: force update sem checar existência
    const { error: finalErr } = await supabaseClient
        .from('user_profiles')
        .update(profilePayload)
        .eq('id', newUserId);
    if (finalErr) throw new Error('Não foi possível salvar o perfil do motorista. Tente novamente.');

    return newUserId;
}

/**
 * Busca todos os perfis com role motorista ou mecanico.
 */
export async function fetchDriverProfiles() {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .neq('ativo', false) // cadastro desativado não aparece na lista
        .in('role', ['motorista', 'mecanico'])
        .order('name');
    if (error) throw error;
    return data || [];
}

/**
 * Remove um motorista/mecânico e todo o seu histórico via função SQL (SECURITY DEFINER).
 * Execute o script supabase/migrations/fn_delete_driver_user.sql no Supabase SQL Editor.
 */
export async function deleteDriverUser(userId) {
    const { error } = await supabase.rpc('delete_driver_user', { target_user_id: userId });
    if (error) throw new Error(error.message);
}
