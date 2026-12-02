// ─────────────────────────────────────────────────────────────────────────────
// Troca de Óleo — configuração compartilhada (admin + mecânico + impressão)
// ─────────────────────────────────────────────────────────────────────────────

// Sistemas atendidos pela oficina. Os intervalos são só o PADRÃO inicial ao
// criar um plano — cada veículo pode ter o seu (editável na aba Planos).
// Padrão usado enquanto a tabela oleo_sistemas não carrega (ou se a migration 20261201 ainda não rodou).
export const SISTEMAS_OLEO_PADRAO = [
    { id: 'motor',       label: 'Motor',                   icon: 'Cog',        cor: '#D97706', bg: '#FEF3C7', intervaloKm: 10000, intervaloDias: 180 },
    { id: 'diferencial', label: 'Diferencial',             icon: 'Settings2',  cor: '#2563EB', bg: '#DBEAFE', intervaloKm: 50000, intervaloDias: 365 },
    { id: 'cambio',      label: 'Caixa de câmbio',         icon: 'Settings',   cor: '#7C3AED', bg: '#EDE9FE', intervaloKm: 50000, intervaloDias: 365 },
    { id: 'direcao',     label: 'Direção hidráulica',      icon: 'Circle',     cor: '#059669', bg: '#D1FAE5', intervaloKm: 40000, intervaloDias: 365 },
];

// Cores sugeridas para sistemas novos (cor do texto/ícone + fundo claro)
export const CORES_SISTEMA_NOVO = [
    ['#0F766E', '#CCFBF1'], ['#BE123C', '#FFE4E6'], ['#4F46E5', '#E0E7FF'], ['#B45309', '#FEF9C3'],
    ['#0369A1', '#E0F2FE'], ['#A21CAF', '#FAE8FF'], ['#15803D', '#DCFCE7'], ['#C2410C', '#FFEDD5'],
];

// Registro compartilhado: SISTEMAS_OLEO e SISTEMA_POR_ID são atualizados NO LUGAR por setSistemasOleo()
// (carregado do banco por useSistemasOleo), então quem importa continua enxergando a lista vigente.
export const SISTEMAS_OLEO = SISTEMAS_OLEO_PADRAO.map(s => ({ ...s }));
export const SISTEMA_POR_ID = Object.fromEntries(SISTEMAS_OLEO.map(s => [s.id, s]));

export function setSistemasOleo(lista) {
    const novos = (lista && lista.length ? lista : SISTEMAS_OLEO_PADRAO).map(s => ({ ...s }));
    SISTEMAS_OLEO.splice(0, SISTEMAS_OLEO.length, ...novos);
    Object.keys(SISTEMA_POR_ID).forEach(k => delete SISTEMA_POR_ID[k]);
    novos.forEach(s => { SISTEMA_POR_ID[s.id] = s; });
}
export const labelSistema = (id) => SISTEMA_POR_ID[id]?.label || id;

export const STATUS_OLEO_REQ = ['Rascunho', 'Pendente', 'Em Andamento', 'Problema Reportado', 'Finalizada'];

export const STATUS_OLEO_CORES = {
    'Rascunho':           { bg: '#F1F5F9', text: '#475569' },
    'Pendente':           { bg: '#FEF9C3', text: '#B45309' },
    'Em Andamento':       { bg: '#DBEAFE', text: '#1D4ED8' },
    'Problema Reportado': { bg: '#FEE2E2', text: '#B91C1C' },
    'Finalizada':         { bg: '#D1FAE5', text: '#065F46' },
};

// Estado do alerta de cada sistema
export const ALERTA_CORES = {
    ok:       { label: 'Em dia',   bg: '#D1FAE5', text: '#065F46', cor: '#059669' },
    atencao:  { label: 'Atenção',  bg: '#FEF3C7', text: '#B45309', cor: '#D97706' },
    vencido:  { label: 'Vencido',  bg: '#FEE2E2', text: '#B91C1C', cor: '#DC2626' },
    sem_base: { label: 'Sem base', bg: '#F1F5F9', text: '#64748B', cor: '#94A3B8' },
};

// Veículos usam o mesmo prefixo das telas de Pneus: cv:<uuid> = carreta/cavalo, vh:<id> = caminhão
export const veiculoKey = (row) => row?.veiculo_caminhao_id != null ? `vh:${row.veiculo_caminhao_id}` : (row?.veiculo_id ? `cv:${row.veiculo_id}` : '');

export function parseVeiculoKey(key) {
    if (!key) return { veiculo_id: null, veiculo_caminhao_id: null };
    const [tipo, id] = String(key).split(':');
    return tipo === 'vh'
        ? { veiculo_id: null, veiculo_caminhao_id: Number(id) }
        : { veiculo_id: id, veiculo_caminhao_id: null };
}

export function buildVeiculoOptions(carretas = [], caminhoes = []) {
    return [
        ...carretas.map(v => ({ value: `cv:${v.id}`, label: v.placa, sublabel: v.modelo ? `${v.modelo} · Carreta` : 'Carreta' })),
        ...caminhoes.map(v => ({ value: `vh:${v.id}`, label: v.placa, sublabel: v.modelo ? `${v.modelo} · Caminhão` : 'Caminhão' })),
    ];
}

export const numeroRequisicao = (n) => (n != null ? `TO-${String(n).padStart(4, '0')}` : '—');
