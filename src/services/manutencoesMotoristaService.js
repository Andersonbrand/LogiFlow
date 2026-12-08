import { supabase } from 'services/supabaseClient';

/** Manutenções informadas pelo próprio motorista (oficina, KM, placa, serviço, valor). */
export async function fetchManutencoesMotorista({ motoristaId, dataInicio, dataFim } = {}) {
    let q = supabase.from('manutencoes_motorista')
        .select('*')
        .order('data_manutencao', { ascending: false }).order('created_at', { ascending: false });
    if (motoristaId) q = q.eq('motorista_id', motoristaId);
    if (dataInicio) q = q.gte('data_manutencao', dataInicio);
    if (dataFim) q = q.lte('data_manutencao', dataFim);
    const { data, error } = await q;
    if (error) throw error;
    const rows = data || [];
    // Nome do motorista buscado à parte: a tabela não tem FK para user_profiles,
    // então o "embed" do PostgREST (motorista_id(...)) falhava com
    // "Could not find a relationship between 'manutencoes_motorista' and 'motorista_id'".
    const ids = [...new Set(rows.map(r => r.motorista_id).filter(Boolean))];
    if (ids.length) {
        const { data: perfis } = await supabase.from('user_profiles').select('id, name').in('id', ids);
        const mapa = new Map((perfis || []).map(p => [p.id, p]));
        rows.forEach(r => { r.motorista = mapa.get(r.motorista_id) || null; });
    }
    return rows;
}
export async function createManutencaoMotorista(payload) {
    const { data, error } = await supabase.from('manutencoes_motorista').insert(payload).select().single();
    if (error) throw error;
    return data;
}
export async function updateManutencaoMotorista(id, payload) {
    const { error } = await supabase.from('manutencoes_motorista').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
export async function deleteManutencaoMotorista(id) {
    const { error } = await supabase.from('manutencoes_motorista').delete().eq('id', id);
    if (error) throw error;
}

// ─── Catálogo (cadastrado pelo admin): oficinas e serviços ───────────────────
const TABELAS = { oficinas: 'manutencao_oficinas', servicos: 'manutencao_servicos' };
export async function fetchCatalogoManutencao(tipo) {
    const { data, error } = await supabase.from(TABELAS[tipo]).select('*').eq('ativo', true).order('nome', { ascending: true });
    if (error) throw error;
    return data || [];
}
export async function saveCatalogoManutencao(tipo, item) {
    const nome = String(item.nome || '').trim();
    if (!nome) throw new Error('Informe o nome');
    const { error } = item.id
        ? await supabase.from(TABELAS[tipo]).update({ nome }).eq('id', item.id)
        : await supabase.from(TABELAS[tipo]).insert({ nome });
    if (error) throw error;
}
export async function deleteCatalogoManutencao(tipo, item) {
    const { error } = await supabase.from(TABELAS[tipo]).delete().eq('id', item.id);
    if (error) throw error;
}

// ─── Fotos (bucket "manutencoes-fotos") ──────────────────────────────────────
/** Recebe data-URLs (novas) e URLs (já enviadas); envia só as novas e devolve a lista final de URLs. */
export async function enviarFotosManutencao(fotos = []) {
    const urls = [];
    for (const [i, f] of fotos.entries()) {
        if (!String(f).startsWith('data:')) { urls.push(f); continue; }
        let ultimoErro = null;
        for (let t = 1; t <= 3; t++) {
            try {
                const blob = await (await fetch(f)).blob();
                const ext = (blob.type.split('/')[1] || 'jpg').split('+')[0];
                const nome = `manut_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
                const { data, error } = await supabase.storage.from('manutencoes-fotos').upload(nome, blob, { contentType: blob.type, upsert: true });
                if (error) throw error;
                urls.push(supabase.storage.from('manutencoes-fotos').getPublicUrl(data.path).data?.publicUrl);
                ultimoErro = null; break;
            } catch (e) { ultimoErro = e; await new Promise(r => setTimeout(r, 500 * t)); }
        }
        if (ultimoErro) throw new Error(`Não foi possível enviar a foto ${i + 1} (${/bucket/i.test(ultimoErro.message) ? 'rode a migration 20261130d' : ultimoErro.message})`);
    }
    return urls.filter(Boolean);
}
