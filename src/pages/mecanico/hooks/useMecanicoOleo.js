import { useState, useCallback, useMemo } from 'react';

import { useFiltroMesPeriodo } from 'components';
import { fetchVeiculosProprios, fetchMotoristasProprios, fetchPecasCatalogo } from 'services/carretas';
import { fetchCaminhoesPlacas } from 'services/vehicleService';
import {
    fetchOleoRequisicoes, fetchOleoCatalogo, fetchOleoPlanos, fetchOleoTrocas, fetchKmReferencias, montarAlertas,
    iniciarOleoRequisicao, reportarProblemaOleo,
} from 'services/oleoService';
import { buildVeiculoOptions } from 'config/oleoConfig';

/** Estado e ações da guia "Troca de Óleo" do mecânico. */
export function useMecanicoOleo({ user, showToast }) {
    const hoje = new Date();
    const filtroData = useFiltroMesPeriodo(`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`);
    const { inicio, fim } = filtroData.intervalo;

    const [requisicoes, setRequisicoes] = useState([]);
    const [catalogo, setCatalogo]       = useState([]);
    const [pecasCatalogo, setPecasCatalogo] = useState([]);
    const [veiculos, setVeiculos]       = useState([]);
    const [caminhoes, setCaminhoes]     = useState([]);
    const [motoristas, setMotoristas]   = useState([]);
    const [alertas, setAlertas]         = useState([]);
    const [filtro, setFiltro]           = useState('');
    const [loading, setLoading]         = useState(true);
    const [semTabela, setSemTabela]     = useState(false);

    const [modalExecutar, setModalExecutar] = useState(null);
    const [modalProblema, setModalProblema] = useState(null);
    const [descProblema, setDescProblema]   = useState('');

    const load = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const [rq, cat, pecas, v, c, mo, pl, tr, km] = await Promise.all([
                fetchOleoRequisicoes({ mecanicoId: user.id }),
                fetchOleoCatalogo(),
                fetchPecasCatalogo().catch(() => []),
                fetchVeiculosProprios().catch(() => []),
                fetchCaminhoesPlacas().catch(() => []),
                fetchMotoristasProprios().catch(() => []),
                fetchOleoPlanos().catch(() => []),
                fetchOleoTrocas().catch(() => []),
                fetchKmReferencias().catch(() => ({})),
            ]);
            setRequisicoes(rq); setCatalogo(cat); setPecasCatalogo(pecas || []);
            setVeiculos(v); setCaminhoes(c); setMotoristas(mo);
            setAlertas(montarAlertas(pl, tr, km));
            setSemTabela(false);
        } catch (e) {
            if (/oleo_|does not exist|42P01/i.test(`${e.code} ${e.message}`)) setSemTabela(true);
            else showToast('Erro ao carregar: ' + e.message, 'error');
        } finally { setLoading(false); }
    }, [user?.id]); // eslint-disable-line

    // Abertas aparecem sempre; finalizadas respeitam o filtro de período
    const visiveis = useMemo(() => requisicoes.filter(r => {
        if (filtro && r.status !== filtro) return false;
        if (r.status !== 'Finalizada') return true;
        const dia = String(r.finalizada_em || r.created_at || '').slice(0, 10);
        return (!inicio || dia >= inicio) && (!fim || dia <= fim);
    }), [requisicoes, filtro, inicio, fim]);

    const veiculoOptions = useMemo(() => buildVeiculoOptions(veiculos, caminhoes), [veiculos, caminhoes]);

    const contar = (s) => requisicoes.filter(r => r.status === s).length;

    const handleIniciar = async (r) => {
        try { await iniciarOleoRequisicao(r.id, user.id); showToast('Serviço iniciado!', 'success'); load(); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    const handleReportarProblema = async () => {
        if (!descProblema.trim()) { showToast('Descreva o problema encontrado', 'error'); return; }
        try {
            await reportarProblemaOleo(modalProblema.id, descProblema.trim());
            showToast('Problema reportado ao administrador', 'success');
            setModalProblema(null); setDescProblema('');
            load();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    return {
        requisicoes, visiveis, catalogo, setCatalogo, pecasCatalogo, motoristas, veiculoOptions, veiculos, caminhoes, alertas,
        filtro, setFiltro, loading, semTabela, filtroData,
        modalExecutar, setModalExecutar, modalProblema, setModalProblema, descProblema, setDescProblema,
        load, handleIniciar, handleReportarProblema,
        pendentes: contar('Pendente'), andamento: contar('Em Andamento'), problemas: contar('Problema Reportado'),
    };
}
