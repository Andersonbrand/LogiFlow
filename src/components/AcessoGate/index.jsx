import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from 'context/AuthContext';
import { useManutencaoSistema } from 'services/manutencaoSistemaService';
import AppIcon from 'components/AppIcon';
import TelaManutencao from './TelaManutencao';

/**
 * Guarda de acesso global:
 *  1) Modo manutenção — com `sistema_manutencao.ativo`, só o desenvolvedor (is_dev) continua usando o sistema.
 *  2) Logoff automático por inatividade — para quem deixa a aba logada aberta.
 *     A atividade é compartilhada entre abas (localStorage), então usar uma aba mantém as outras vivas.
 */
export const INATIVIDADE_MIN = { padrao: 30, campo: 120 }; // staff / motoristas, carreteiros, mecânicos
const AVISO_SEG = 60;
const CHAVE = 'logiflow:ultima-atividade';

const lerAtividade = () => { try { return Number(localStorage.getItem(CHAVE)) || Date.now(); } catch { return Date.now(); } };
const gravarAtividade = () => { try { localStorage.setItem(CHAVE, String(Date.now())); } catch { /* storage bloqueado */ } };

export default function AcessoGate({ children }) {
    const { user, profile, signOut } = useAuth();
    const navigate = useNavigate();
    const { manutencao } = useManutencaoSistema();
    const [restante, setRestante] = useState(null); // segundos até o logoff (só quando em aviso)
    const ultimoGravado = useRef(0);
    const expulsou = useRef(false);

    const role = profile?.role;
    const limiteMs = (['motorista', 'carreteiro', 'mecanico'].includes(role) ? INATIVIDADE_MIN.campo : INATIVIDADE_MIN.padrao) * 60 * 1000;

    // tipo 'manutencao': o motivo só é mostrado no login se a manutenção ainda estiver ativa (ver pages/login)
    const sair = useCallback(async (motivo, tipo = 'outro') => {
        try { sessionStorage.setItem('logiflow:motivo-saida', JSON.stringify({ texto: motivo, tipo, ts: Date.now() })); } catch { /* ignore */ }
        try { await signOut(); } catch { /* ignore */ }
        navigate('/login');
    }, [signOut, navigate]);

    // registra atividade (no máx. 1 gravação a cada 5 s)
    useEffect(() => {
        if (!user) return undefined;
        gravarAtividade();
        const marca = () => {
            const agora = Date.now();
            if (agora - ultimoGravado.current < 5000) return;
            ultimoGravado.current = agora;
            gravarAtividade();
        };
        const evs = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
        evs.forEach(e => window.addEventListener(e, marca, { passive: true }));
        return () => evs.forEach(e => window.removeEventListener(e, marca));
    }, [user]);

    // confere a inatividade a cada 5 s (usa relógio real: funciona mesmo com aba em segundo plano)
    useEffect(() => {
        if (!user) { setRestante(null); return undefined; }
        const checar = () => {
            const ocioso = Date.now() - lerAtividade();
            if (ocioso >= limiteMs) { sair('Você foi desconectado por inatividade. Entre novamente para continuar.'); return; }
            const falta = Math.ceil((limiteMs - ocioso) / 1000);
            setRestante(falta <= AVISO_SEG ? falta : null);
        };
        checar();
        const t = setInterval(checar, 5000);
        const vis = () => { if (document.visibilityState === 'visible') checar(); };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
    }, [user, limiteMs, sair]);

    // contagem regressiva visível durante o aviso
    useEffect(() => {
        if (restante === null) return undefined;
        const t = setInterval(() => setRestante(r => (r === null ? r : Math.max(r - 1, 0))), 1000);
        return () => clearInterval(t);
    }, [restante === null]); // eslint-disable-line

    // Em manutenção só o desenvolvedor usa o sistema (admins também ficam de fora)
    const bloqueado = !!user && !!profile && manutencao?.ativo && profile.is_dev !== true;

    // Manutenção ligada: desloga na hora todo usuário logado que não seja o desenvolvedor
    useEffect(() => {
        if (!bloqueado) { expulsou.current = false; return; }
        if (expulsou.current) return;
        expulsou.current = true;
        sair(manutencao?.mensagem?.trim() || 'O sistema entrou em manutenção e você foi desconectado. Tente novamente mais tarde.', 'manutencao');
    }, [bloqueado]); // eslint-disable-line

    if (bloqueado) {
        return <TelaManutencao manutencao={manutencao} onSair={() => sair('Você saiu do sistema durante a manutenção.', 'manutencao')} />;
    }

    return (
        <>
            {children}
            {restante !== null && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center px-4" style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}>
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
                        <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ backgroundColor: '#EFF6FF' }}>
                            <AppIcon name="Clock" size={24} color="#2563EB" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-800 mb-1">Ainda está aí?</h2>
                        <p className="text-sm text-slate-500 mb-4">
                            Por segurança, você será desconectado em <strong>{restante}s</strong> por inatividade.
                        </p>
                        <button type="button" onClick={() => { gravarAtividade(); setRestante(null); }}
                            className="w-full h-11 rounded-xl text-white text-sm font-bold" style={{ backgroundColor: '#1E3A5F' }}>
                            Continuar conectado
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
