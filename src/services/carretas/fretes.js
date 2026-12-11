import { supabase } from '../supabaseClient';
import { chaveCidade } from '../../utils/cidadeLocal';

// ─── Tabela de Fretes por Cidade ─────────────────────────────────────────────
export async function fetchFretesCidades(tipo = 'frota') {
    const { data, error } = await supabase
        .from('carretas_fretes')
        .select('id, cidade, km, frete_por_saco')
        .eq('tipo', tipo)
        .order('cidade', { ascending: true });
    if (error) throw error;
    return data || [];
}

// ─── Helpers de frota separada ────────────────────────────────────────────────

// Veículos APENAS da frota própria (is_terceiro = false ou null)
// Veículos da frota própria (is_terceiro != true)
export async function fetchVeiculosProprios() {
    const { data, error } = await supabase
        .from('carretas_veiculos')
        .select('*')
        .neq('is_terceiro', true)
        .order('placa', { ascending: true });
    if (error) throw error;
    return data || [];
}

// Veículos terceirizados (is_terceiro = true)
export async function fetchVeiculosTerceiros() {
    const { data, error } = await supabase
        .from('carretas_veiculos')
        .select('*')
        .eq('is_terceiro', true)
        .order('placa', { ascending: true });
    if (error) throw error;
    return data || [];
}

// Motoristas da frota própria (is_terceiro != true)
export async function fetchMotoristasProprios() {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('id, name, role, tipo_veiculo, is_terceiro')
        .neq('ativo', false) // cadastro desativado não aparece nas listas
        .in('role', ['motorista', 'carreteiro'])
        .neq('is_terceiro', true)
        .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
}

// Apenas carreteiros da frota própria (tipo_veiculo = 'carreta' e não terceirizado)
export async function fetchCarreteirosPropriosOnly() {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('id, name, role, tipo_veiculo, is_terceiro')
        .neq('ativo', false) // cadastro desativado não aparece nas listas
        .eq('role', 'motorista')
        .eq('tipo_veiculo', 'carreta')
        .neq('is_terceiro', true)
        .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
}

// Motoristas terceirizados (is_terceiro = true)
export async function fetchMotoristasTerceiros() {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('id, name, role, tipo_veiculo, is_terceiro')
        .neq('ativo', false) // cadastro desativado não aparece nas listas
        .eq('role', 'motorista')
        .eq('is_terceiro', true)
        .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
}

// ─── CRUD da tabela de fretes por cidade ─────────────────────────────────────
/** Retorna { data, error } com o registro criado. */
export function createFrete(payload) {
    return supabase.from('carretas_fretes').insert(payload).select().single();
}
export function updateFrete(id, payload) {
    return supabase.from('carretas_fretes').update(payload).eq('id', id);
}
export function deleteFrete(id) {
    return supabase.from('carretas_fretes').delete().eq('id', id);
}
/** Fretes de um tipo ('frota' | 'terceiros' | 'liz'), por cidade. Retorna { data, error }. */
export function fetchFretesPorTipo(tipo) {
    return supabase.from('carretas_fretes').select('*').eq('tipo', tipo).order('cidade', { ascending: true });
}
/** Insere vários fretes de uma vez (semente inicial). Retorna { data, error }. */
export function insertFretes(linhas) {
    return supabase.from('carretas_fretes').insert(linhas).select();
}

// ─── Tabela de frete por cidade (carretas e caminhões — KM ida e volta + valor final) ───
/** tipo: 'carreta' | 'caminhao' | undefined (todos). */
export async function fetchFretesTabelaCidades(tipo) {
    let q = supabase.from('fretes_tabela_cidades').select('*').order('cidade', { ascending: true });
    if (tipo) q = q.eq('veiculo_tipo', tipo);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}
export async function createFreteTabelaCidade(payload) {
    const { data, error } = await supabase.from('fretes_tabela_cidades').insert(payload).select().single();
    if (error) throw error;
    return data;
}
export async function updateFreteTabelaCidade(id, payload) {
    const { error } = await supabase.from('fretes_tabela_cidades').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
export async function deleteFreteTabelaCidade(id) {
    const { error } = await supabase.from('fretes_tabela_cidades').delete().eq('id', id);
    if (error) throw error;
}

// ─── Localização exata das cidades (mapa e rota do romaneio) ─────────────────────────────────
/** { chaveCidade: { lat, lng, referencia } } das cidades com localização cadastrada. Sem a migration → {}. */
export async function fetchLocaisCidades() {
    try {
        const { data, error } = await supabase.from('carretas_fretes').select('cidade, latitude, longitude, local_referencia').not('latitude', 'is', null).not('longitude', 'is', null);
        if (error) return {};
        const mapa = {};
        (data || []).forEach(r => {
            const lat = Number(r.latitude), lng = Number(r.longitude);
            if (Number.isFinite(lat) && Number.isFinite(lng)) mapa[chaveCidade(r.cidade)] = { lat, lng, referencia: r.local_referencia || '' };
        });
        return mapa;
    } catch { return {}; }
}

const UF_NOME = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
const sa = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * Candidatos de localização para um nome de cidade/povoado (base GeoNames via Open-Meteo, gratuita e sem chave).
 * Devolve TODAS as localidades do estado com esse nome — é o usuário quem confirma qual é a certa.
 * "Arapiranga, Rio de Contas" usa o 2º nome como dica de município para ordenar.
 */
export async function buscarCandidatosCidade(textoCidade, uf = 'BA') {
    const partes = String(textoCidade || '').replace(/\([^)]*\)/g, '').split(',').map(p => p.trim()).filter(Boolean);
    if (partes.length > 1 && /^[A-Za-z]{2}$/.test(partes[partes.length - 1])) { uf = partes.pop().toUpperCase(); }
    const nome = partes[0] || '';
    const dicas = partes.slice(1).map(sa);
    if (!nome) return [];
    const estado = sa(UF_NOME[uf] || '');
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=50&language=pt&format=json&countryCode=BR`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Serviço de busca de localidades indisponível. Tente novamente.');
    const json = await resp.json();
    const lista = (json?.results || [])
        .filter(r => typeof r.latitude === 'number' && typeof r.longitude === 'number' && (!estado || sa(r.admin1) === estado))
        .map(r => ({
            id: r.id, nome: r.name, municipio: r.admin2 || r.admin3 || '', estado: r.admin1 || '', populacao: r.population || 0,
            lat: r.latitude, lng: r.longitude, exato: sa(r.name) === sa(nome),
            dica: dicas.some(d => d && (sa(r.admin2).includes(d) || sa(r.admin3).includes(d))),
        }));
    return lista.sort((a, b) => (b.dica - a.dica) || (b.exato - a.exato) || (b.populacao - a.populacao));
}
