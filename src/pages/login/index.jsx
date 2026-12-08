import React, { useState, useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import { AppIcon as Icon } from 'components';
import { useAuth } from 'context/AuthContext';
import { diagnosticarErro } from 'utils/friendlyError';
import { fetchManutencaoSistema, verificarBloqueioLogin } from 'services/manutencaoSistemaService';
import { supabase } from 'services/supabaseClient';
import TelaManutencao from 'components/AcessoGate/TelaManutencao';

import BrandPanel from './components/BrandPanel';

/* ─────────────────────────────────────────────
   Modos da página:
   'login'      → entrar na conta
   'register'   → criar conta
   'forgot'     → esqueci a senha
   'email-sent' → e-mail de reset enviado
   'verify'     → aguardando confirmação de e-mail
───────────────────────────────────────────── */

const MSGS_ERRO = {
    'Invalid login credentials': 'E-mail ou senha incorretos.',
    'User is banned': 'Cadastro Desativado',
    'Cadastro Desativado': 'Cadastro Desativado',
    'User already registered': 'Este e-mail já está cadastrado. Faça login.',
    'Password should be at least 6 characters': 'A senha deve ter pelo menos 6 caracteres.',
    'Email not confirmed': 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
    'For security purposes, you can only request this once every 60 seconds':
        'Aguarde 60 segundos antes de solicitar outro e-mail.',
    'User not found': 'Nenhuma conta encontrada com este e-mail.',
    'Email rate limit exceeded': 'Muitas tentativas. Aguarde alguns minutos.',
    'Error sending recovery email': 'Não foi possível enviar o e-mail agora. Se o problema persistir, avise o suporte (configuração de envio de e-mail pendente).',
};

/** Devolve { msg, codigo, tecnico } — mensagens conhecidas do Supabase Auth ou diagnóstico de rede/servidor. */
function translateError(err) {
    const bruto = typeof err === 'string' ? err : (err?.message || '');
    if (MSGS_ERRO[bruto]) return { msg: MSGS_ERRO[bruto] };
    const d = diagnosticarErro(err);
    return { msg: d.mensagem, codigo: d.codigo, tecnico: d.tecnico };
}

/* ── Indicador de força de senha ───────────── */
function PasswordStrength({ password }) {
    if (!password) return null;
    const checks = [
        password.length >= 8,
        /[A-Z]/.test(password),
        /[0-9]/.test(password),
        /[^A-Za-z0-9]/.test(password),
    ];
    const score = checks.filter(Boolean).length;
    const labels = ['', 'Fraca', 'Regular', 'Boa', 'Forte'];
    const colors = ['', '#EF4444', '#F97316', '#EAB308', '#22C55E'];
    return (
        <div className="mt-2">
            <div className="flex gap-1 mb-1">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-1 flex-1 rounded-full transition-all duration-300"
                        style={{ backgroundColor: i <= score ? colors[score] : '#E2E8F0' }} />
                ))}
            </div>
            {score > 0 && (
                <p className="text-xs font-medium" style={{ color: colors[score] }}>
                    Senha {labels[score]}
                </p>
            )}
        </div>
    );
}

/* ── Campo de input reutilizável ────────────── */
function Field({ label, name, type = 'text', value, onChange, placeholder, required, hint, children }) {
    const [show, setShow] = useState(false);
    const isPass = type === 'password';
    return (
        <div>
            <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-slate-700">{label}</label>
                {hint}
            </div>
            <div className="relative">
                {isPass && <style>{'input[type="password"]::-ms-reveal,input[type="password"]::-ms-clear{display:none}'}</style>}
                <input
                    name={name}
                    type={isPass && show ? 'text' : type}
                    required={required}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={name === 'password' ? 'current-password' : name === 'email' ? 'email' : 'off'}
                    className="w-full h-11 pl-4 pr-10 rounded-xl text-sm transition-all outline-none bg-slate-50 text-slate-800 placeholder-slate-400"
                    style={{ border: '2px solid #E2E8F0' }}
                    onFocus={e => { e.target.style.borderColor = '#1E3A5F'; e.target.style.backgroundColor = '#fff'; }}
                    onBlur={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.backgroundColor = '#F8FAFC'; }}
                />
                {isPass && (
                    <button type="button" tabIndex={-1} aria-pressed={show} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
                        onPointerDown={e => { e.preventDefault(); setShow(s => !s); }}
                        onClick={e => e.preventDefault()}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShow(s => !s); } }}
                        className="absolute right-0 top-0 z-10 w-11 h-11 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors">
                        <Icon name={show ? 'EyeOff' : 'Eye'} size={16} color="currentColor" />
                    </button>
                )}
            </div>
            {children}
        </div>
    );
}

/* ── Spinner ────────────────────────────────── */
function Spinner() {
    return (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}

function ErrorBox({ msg, info }) {
    const [copiado, setCopiado] = useState(false);
    // Cadastro desativado pelo administrador: mensagem clara, sem aspecto de "erro do sistema"
    if (msg === 'Cadastro Desativado') {
        return (
            <div className="flex items-start gap-3 px-4 py-4 rounded-xl" style={{ backgroundColor: '#FFF7ED', border: '1px solid #FED7AA' }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#FFEDD5' }}>
                    <Icon name="UserX" size={18} color="#C2410C" />
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-bold" style={{ color: '#9A3412' }}>Cadastro Desativado</p>
                    <p className="text-sm mt-1 leading-relaxed" style={{ color: '#9A3412' }}>
                        Seu acesso ao LogiFlow está desativado no momento. Seus dados e registros continuam guardados.
                    </p>
                    <p className="text-sm mt-1 leading-relaxed" style={{ color: '#9A3412' }}>
                        Para voltar a entrar, fale com o <strong>administrador do sistema</strong> e peça a reativação do seu cadastro.
                    </p>
                </div>
            </div>
        );
    }
    const copiar = async () => {
        const texto = `LogiFlow — erro de acesso\nCódigo: ${info.codigo}\nHora: ${info.hora}\nDetalhe técnico: ${info.tecnico}\nNavegador: ${navigator.userAgent}`;
        try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* sem permissão de área de transferência */ }
    };
    return (
        <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl text-sm"
            style={{ backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }}>
            <span className="mt-0.5 flex-shrink-0"><Icon name="AlertCircle" size={15} color="#DC2626" /></span>
            <div className="min-w-0">
                <p>{msg}</p>
                {info?.codigo && (
                    <p className="mt-1.5 text-xs flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: '#B91C1C' }}>
                        <span>Código: <strong className="font-mono">{info.codigo}</strong> · {info.hora}</span>
                        <button type="button" onClick={copiar} className="underline font-semibold">{copiado ? 'Copiado!' : 'Copiar detalhes para o suporte'}</button>
                    </p>
                )}
            </div>
        </div>
    );
}

function SuccessBox({ msg }) {
    return (
        <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl text-sm mb-4"
            style={{ backgroundColor: '#F0FDF4', color: '#166534', border: '1px solid #BBF7D0' }}>
            <Icon name="CheckCircle2" size={15} color="#16A34A" />
            <span>{msg}</span>
        </div>
    );
}

/* Wrapper para telas sem split layout */
function PageShell({ children }) {
    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#F8FAFC' }}>
            <div className="w-full max-w-md">
                <div className="flex items-center justify-center gap-2 mb-8">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: '#F97316' }}>
                        <Icon name="Truck" size={20} color="#fff" />
                    </div>
                    <span className="font-black text-2xl text-slate-800">LogiFlow</span>
                </div>
                <div className="bg-white rounded-2xl p-8" style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10)', border: '1px solid #F1F5F9' }}>
                    {children}
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════
   COMPONENTE PRINCIPAL
═══════════════════════════════════════════ */
export default function Login() {
    const { signIn, signUp, sendPasswordReset } = useAuth();
    const navigate = useNavigate();

    const [mode, setMode] = useState('login');
    const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [errorInfo, setErrorInfo] = useState(null);
    const [telaManutencao, setTelaManutencao] = useState(null); // dados da manutenção quando o login é barrado
    // Motivo da última desconexão (inatividade/manutenção). É lido uma única vez, descartado se velho
    // (>30 min) e, quando foi por manutenção, só aparece se a manutenção AINDA estiver ativa.
    const [motivoSaida, setMotivoSaida] = useState(null);
    useEffect(() => {
        let bruto = null;
        try { bruto = sessionStorage.getItem('logiflow:motivo-saida'); sessionStorage.removeItem('logiflow:motivo-saida'); } catch { /* ignore */ }
        if (!bruto) return;
        let m;
        try { m = JSON.parse(bruto); } catch { m = null; }
        if (!m || typeof m !== 'object' || !m.texto || !m.ts || Date.now() - m.ts > 30 * 60 * 1000) return;
        if (m.tipo === 'desativado') { setError(m.texto); return; }
        if (m.tipo === 'manutencao') {
            fetchManutencaoSistema().then(x => { if (x?.ativo) setMotivoSaida(m.texto); }).catch(() => {});
        } else {
            setMotivoSaida(m.texto);
        }
    }, []);
    const mostrarErro = (err) => { const r = translateError(err); setError(r.msg); setErrorInfo(r.codigo ? { ...r, hora: new Date().toLocaleString('pt-BR') } : null); };
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState('');

    useEffect(() => {
        // Link de reset de senha vindos por e-mail têm type=recovery no hash
        if (window.location.hash.includes('type=recovery')) {
            setMode('reset-password');
        }
    }, []);

    const change = (e) => { setForm(p => ({ ...p, [e.target.name]: e.target.value })); setError(''); setErrorInfo(null); };
    const goTo = (m) => { setMode(m); setError(''); setErrorInfo(null); setSuccess(''); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(''); setErrorInfo(null); setSuccess('');

        if (mode === 'register') {
            if (form.name.trim().length < 2) { setError('Informe seu nome completo.'); return; }
            if (form.password.length < 6) { setError('A senha deve ter pelo menos 6 caracteres.'); return; }
            if (form.password !== form.confirmPassword) { setError('As senhas não coincidem.'); return; }
        }

        setLoading(true);
        try {
            if (mode === 'login') {
                // Estado da manutenção sempre fresco no clique (falha de leitura = não bloqueia)
                // 1) Pré-checagem SEM autenticar: manutenção ativa + e-mail que não é do desenvolvedor → só o aviso
                const pre = await verificarBloqueioLogin(form.email);
                if (pre?.bloqueado) { setTelaManutencao(pre); return; }
                // 2) Fallback (RPC ausente): autentica, confere is_dev e desloga se necessário
                const manut = pre ? null : await fetchManutencaoSistema().catch(() => null);
                const dados = await signIn(form.email, form.password);
                if (manut?.ativo) {
                    const { data: perfil } = await supabase.from('user_profiles').select('is_dev').eq('id', dados?.user?.id).maybeSingle();
                    if (perfil?.is_dev !== true) {
                        await supabase.auth.signOut();
                        setTelaManutencao(manut);
                        return;
                    }
                }
                setMotivoSaida(null);
                navigate('/');

            } else if (mode === 'register') {
                const data = await signUp(form.email, form.password, form.name.trim());
                setRegisteredEmail(form.email);
                if (data?.session) {
                    navigate('/'); // confirmação desativada (dev/staging)
                } else {
                    goTo('verify'); // confirmação por e-mail ativada
                }

            } else if (mode === 'forgot') {
                await sendPasswordReset(form.email);
                goTo('email-sent');
            }

        } catch (err) {
            mostrarErro(err);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (!registeredEmail) return;
        setLoading(true);
        try {
            await sendPasswordReset(registeredEmail);
            setSuccess('E-mail reenviado! Verifique sua caixa de entrada e também o spam.');
        } catch (err) {
            mostrarErro(err);
        } finally {
            setLoading(false);
        }
    };


    /* ── Tela: aguardando verificação de e-mail ── */
    if (mode === 'verify') {
        return (
            <PageShell>
                <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
                        style={{ background: 'linear-gradient(135deg, #EFF6FF, #DBEAFE)' }}>
                        <Icon name="MailCheck" size={38} color="#1D4ED8" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-2">Verifique seu e-mail</h2>
                    <p className="text-slate-500 text-sm leading-relaxed mb-3">
                        Enviamos um link de ativação para:
                    </p>
                    <div className="w-full px-4 py-2.5 bg-slate-100 rounded-xl mb-5 font-bold text-slate-800 text-sm text-center">
                        {registeredEmail || form.email}
                    </div>
                    <p className="text-slate-500 text-sm leading-relaxed mb-6 max-w-xs">
                        Clique no link recebido para <strong>ativar sua conta</strong> e acessar o sistema.
                        Verifique também sua pasta de <strong>spam</strong>.
                    </p>

                    {error && <ErrorBox msg={error} info={errorInfo} />}
                    {success && <SuccessBox msg={success} />}

                    <button onClick={handleResend} disabled={loading}
                        className="w-full h-11 rounded-xl text-sm font-bold text-white mb-3 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                        style={{ backgroundColor: '#1E3A5F' }}>
                        {loading ? <Spinner /> : <Icon name="RefreshCw" size={14} color="#fff" />}
                        Reenviar e-mail de confirmação
                    </button>

                    <button onClick={() => goTo('login')}
                        className="text-sm text-slate-500 hover:text-slate-700 flex items-center gap-1.5 transition-colors">
                        <Icon name="ArrowLeft" size={13} color="currentColor" />
                        Voltar para o login
                    </button>
                </div>
            </PageShell>
        );
    }

    /* ── Tela: e-mail de reset enviado ── */
    if (mode === 'email-sent') {
        return (
            <PageShell>
                <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
                        style={{ background: 'linear-gradient(135deg, #F0FDF4, #DCFCE7)' }}>
                        <Icon name="CheckCircle2" size={38} color="#16A34A" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-2">E-mail enviado!</h2>
                    <p className="text-slate-500 text-sm mb-3">Enviamos as instruções para:</p>
                    <div className="w-full px-4 py-2.5 bg-slate-100 rounded-xl mb-5 font-bold text-slate-800 text-sm text-center">
                        {form.email}
                    </div>
                    <p className="text-slate-500 text-sm leading-relaxed mb-5 max-w-xs">
                        Clique no link do e-mail para criar uma nova senha. O link expira em <strong>1 hora</strong>.
                    </p>
                    <div className="w-full p-3.5 rounded-xl mb-6 flex items-start gap-2.5"
                        style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A' }}>
                        <Icon name="AlertTriangle" size={14} color="#92400E" />
                        <p className="text-xs" style={{ color: '#78350F' }}>
                            Não encontrou o e-mail? Verifique a pasta de <strong>spam/lixo eletrônico</strong>.
                        </p>
                    </div>
                    <button onClick={() => goTo('login')}
                        className="text-sm font-bold flex items-center gap-1.5 hover:opacity-75 transition-opacity"
                        style={{ color: '#1E3A5F' }}>
                        <Icon name="ArrowLeft" size={13} color="currentColor" />
                        Voltar para o login
                    </button>
                </div>
            </PageShell>
        );
    }

    /* ── Formulário principal (login / register / forgot) ── */
    return (
        <div className="min-h-screen grid lg:grid-cols-2" style={{ backgroundColor: '#F8FAFC' }}>
            {telaManutencao && (
                <TelaManutencao overlay manutencao={telaManutencao} labelSair="Voltar ao login"
                    onSair={() => { setTelaManutencao(null); setForm(f => ({ ...f, password: '' })); }} />
            )}
            <BrandPanel />

            {/* Painel direito */}
            <div className="flex flex-col items-center justify-center px-6 py-12 lg:px-14">

                {/* Logo — só mobile */}
                <div className="flex items-center gap-2 mb-8 lg:hidden">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: '#F97316' }}>
                        <Icon name="Truck" size={20} color="#fff" />
                    </div>
                    <span className="font-black text-2xl text-slate-800">LogiFlow</span>
                </div>

                <div className="w-full max-w-md">

                    {/* Título */}
                    <div className="mb-8">
                        <h1 className="text-[2.2rem] font-black text-slate-800 leading-tight">
                            {mode === 'login' && <>Bem-vindo<br /><span style={{ color: '#1E3A5F' }}>de volta.</span></>}
                            {mode === 'register' && <>Criar<br /><span style={{ color: '#1E3A5F' }}>nova conta.</span></>}
                            {mode === 'forgot' && <>Redefinir<br /><span style={{ color: '#1E3A5F' }}>sua senha.</span></>}
                        </h1>
                        <p className="text-slate-500 text-sm mt-2.5 leading-relaxed">
                            {mode === 'login' && 'Informe suas credenciais para acessar o painel logístico.'}
                            {mode === 'register' && 'Preencha os dados abaixo para criar sua conta de acesso.'}
                            {mode === 'forgot' && 'Informe seu e-mail e enviaremos um link de redefinição de senha.'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">

                        {mode === 'login' && !error && motivoSaida && (
                            <div className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl text-sm" style={{ backgroundColor: '#EFF6FF', color: '#1E40AF', border: '1px solid #BFDBFE' }}>
                                <span className="mt-0.5 flex-shrink-0"><Icon name="Clock" size={15} color="#2563EB" /></span>
                                <span>{motivoSaida}</span>
                            </div>
                        )}

                        {mode === 'register' && (
                            <Field label="Nome completo" name="name" value={form.name}
                                onChange={change} placeholder="Seu nome completo" required />
                        )}

                        <Field label="E-mail" name="email" type="email" value={form.email}
                            onChange={change} placeholder="seu@email.com" required />

                        {mode !== 'forgot' && (
                            <Field label="Senha" name="password" type="password" value={form.password}
                                onChange={change} placeholder="••••••••" required
                                hint={
                                    mode === 'login' ? (
                                        <button type="button" onClick={() => goTo('forgot')}
                                            className="text-xs font-semibold transition-colors hover:underline"
                                            style={{ color: '#1E3A5F' }}>
                                            Esqueci a senha
                                        </button>
                                    ) : null
                                }>
                                {mode === 'register' && <PasswordStrength password={form.password} />}
                            </Field>
                        )}

                        {mode === 'register' && (
                            <Field label="Confirmar senha" name="confirmPassword" type="password"
                                value={form.confirmPassword} onChange={change}
                                placeholder="Repita a senha" required />
                        )}

                        {error && <ErrorBox msg={error} info={errorInfo} />}

                        <button type="submit" disabled={loading}
                            className="w-full h-12 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-60 mt-1"
                            style={{
                                background: 'linear-gradient(135deg, #1E3A5F 0%, #2D5A8E 100%)',
                                boxShadow: '0 4px 16px rgba(30,58,95,0.30)',
                            }}>
                            {loading ? <Spinner /> : (
                                <>
                                    <Icon
                                        name={mode === 'login' ? 'LogIn' : mode === 'register' ? 'UserPlus' : 'Send'}
                                        size={16} color="#fff" />
                                    {mode === 'login' && 'Entrar na conta'}
                                    {mode === 'register' && 'Criar minha conta'}
                                    {mode === 'forgot' && 'Enviar link de redefinição'}
                                </>
                            )}
                        </button>

                        <div className="flex items-center gap-3">
                            <div className="flex-1 h-px bg-slate-200" />
                            <span className="text-xs text-slate-400 font-medium">ou</span>
                            <div className="flex-1 h-px bg-slate-200" />
                        </div>

                        {mode === 'login' && (
                            <p className="text-sm text-center text-slate-500">
                                Não tem conta?{' '}
                                <button type="button" onClick={() => goTo('register')}
                                    className="font-bold hover:underline transition-colors"
                                    style={{ color: '#F97316' }}>
                                    Criar agora →
                                </button>
                            </p>
                        )}

                        {mode === 'register' && (
                            <p className="text-sm text-center text-slate-500">
                                Já tem conta?{' '}
                                <button type="button" onClick={() => goTo('login')}
                                    className="font-bold hover:underline transition-colors"
                                    style={{ color: '#F97316' }}>
                                    Entrar →
                                </button>
                            </p>
                        )}

                        {mode === 'forgot' && (
                            <button type="button" onClick={() => goTo('login')}
                                className="text-sm text-slate-500 hover:text-slate-700 flex items-center justify-center gap-1.5 transition-colors">
                                <Icon name="ArrowLeft" size={13} color="currentColor" />
                                Voltar para o login
                            </button>
                        )}
                    </form>

                    {/* Aviso de role (só no cadastro) */}
                    {mode === 'register' && (
                        <div className="mt-5 p-3.5 rounded-xl flex items-start gap-2.5"
                            style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A' }}>
                            <Icon name="Info" size={14} color="#92400E" />
                            <p className="text-xs leading-relaxed" style={{ color: '#78350F' }}>
                                Novas contas são criadas como <strong>Operador</strong>.
                                Para acesso administrativo, solicite ao administrador do sistema.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
