import React, { useState, useEffect } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';

import Icon from 'components/AppIcon';
import { useAuth } from 'context/AuthContext';
import { usePageTabs } from 'context/PageTabsContext';
import { LicenseNoticeBanner } from 'components/LicenseNotice';
import NotificationBell from 'components/NotificationBell';
import paths from 'constants/paths';

import MobileMenuOverlay from '../MobileMenuOverlay';

const NAV_ITEMS = [
    { id: 'dashboard',    name: 'Dashboard',  path: '/',                         icon: 'LayoutDashboard', roles: ['admin','operador'] },
    { id: 'entregas-gbi', name: 'Entregas em Guanambi', path: paths.EntregasGbi,         icon: 'PackageCheck',    roles: ['admin','operador'] },
    { id: 'romaneios',    name: 'Romaneios',  path: paths.Romaneios,                icon: 'FileText',        roles: ['admin','operador'] },
    { id: 'materiais',    name: 'Materiais',  path: paths.MaterialCatalog,         icon: 'Package',         roles: ['admin','operador'] },
    { id: 'veiculos',     name: 'Veículos',   path: paths.VehicleFleet, icon: 'Truck',           roles: ['admin','operador'] },
    { id: 'consolidacao', name: 'Consolid.',  path: paths.Consolidacao,             icon: 'GitMerge',        roles: ['admin','operador'] },
    { id: 'relatorios',   name: 'Relatórios', path: paths.Relatorios,               icon: 'BarChart3',       roles: ['admin','operador'] },
    { id: 'despesas-cam', name: 'Despesas',   path: paths.DespesasCaminhoes,       icon: 'Receipt',         roles: ['admin'] },
    { id: 'despesas-adm', name: 'Desp. Adm', path: paths.DespesasAdmTransporte,  icon: 'ShoppingCart',    roles: ['admin'] },
    { id: 'acessorios',   name: 'Acessórios', path: paths.EntregasAcessorios,    icon: 'Package',         roles: ['admin'] },
    { id: 'admin',        name: 'Admin',      path: paths.Admin,                    icon: 'Shield',          roles: ['admin'] },
    // Carretas (admin apenas) — botão destacado, fora do fluxo normal
    { id: 'carretas',     name: 'Carretas',   path: paths.Carretas,                 icon: 'Truck',           roles: ['admin'] },
    // Motorista caminhão
    { id: 'motorista',    name: 'Minhas Viagens', path: paths.Motorista,            icon: 'Truck',           roles: ['motorista'] },
    // Carreteiro
    { id: 'carreteiro',   name: 'Minhas Viagens', path: paths.Carreteiro,           icon: 'Truck',           roles: ['carreteiro'] },
    // Mecânico
    { id: 'mecanico',     name: 'Ordens de Serviço', path: paths.Mecanico,          icon: 'Wrench',          roles: ['mecanico'] },
];

export default function NavigationBar() {
    const location  = useLocation();
    const navigate  = useNavigate();
    const { user, profile, signOut, isAdmin } = useAuth();
    const { pageTabs } = usePageTabs();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled]     = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 4);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => { setMobileOpen(false); }, [location?.pathname]);

    const isActive = (path) => location?.pathname === path || location?.pathname?.startsWith(path + '/');

    const visibleItems = NAV_ITEMS.filter(item => {
        if (!item.roles) return true;
        const role = profile?.role;
        const tipoVeiculo = profile?.tipo_veiculo;
        const isCarretaUser = role === 'carreteiro' || (role === 'motorista' && tipoVeiculo === 'carreta');
        // Carreteiros nao veem /motorista
        if (item.path === paths.Motorista && isCarretaUser) return false;
        // /carreteiro aparece SOMENTE para carreteiros
        if (item.path === paths.Carreteiro) return isCarretaUser;
        // /mecanico aparece SOMENTE para mecânicos
        if (item.path === paths.Mecanico) return role === 'mecanico';
        return item.roles.includes(role);
    });

    const handleLogout = async () => {
        try { await signOut(); navigate(paths.Login); } catch {}
    };

    return (
        <>
            <nav className="nav-bar" style={{ boxShadow: scrolled ? '0 2px 8px rgba(15,23,42,0.12)' : '0 1px 3px rgba(15,23,42,0.08)' }}>
                <div className="nav-container">
                    <div className="nav-logo-area">
                        <div className="nav-logo-icon"><Icon name="Truck" size={20} color="#FFFFFF" strokeWidth={2} /></div>
                        <div className="flex flex-col leading-none">
                            <span className="nav-logo-text mb-2">LogiFlow</span>
                            <span className="nav-logo-sub">Gestão Logística</span>
                        </div>
                    </div>

                    <div className="nav-items hidden tab:flex">
                        {visibleItems.map(item => {
                            const active = isActive(item.path);
                            return (
                                <button key={item.name} onClick={() => navigate(item.path)}
                                    className={`nav-item${active ? ' active' : ''}`}>
                                    <Icon name={item.icon} size={16} color="currentColor" strokeWidth={2} />
                                    <span>{item.name}</span>
                                    {active && <span className="nav-item-indicator" />}
                                </button>
                            );
                        })}
                    </div>


                    <div className="nav-right-group flex items-center gap-3 flex-shrink-0 ml-auto">
                        {user && <NotificationBell />}
                        {user && (
                            <div className="hidden tab:flex items-center gap-2 mr-2 relative group">
                                <button
                                    onClick={() => navigate(paths.Perfil)}
                                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-100"
                                    title="Meu Perfil"
                                >
                                    <div className="flex items-center justify-center rounded-full text-xs font-semibold text-white flex-shrink-0"
                                        style={{ width: 30, height: 30, backgroundColor: 'var(--color-primary)', fontSize: 12 }}>
                                        {(profile?.name || user.email || 'U')[0].toUpperCase()}
                                    </div>
                                    <div className="nav-user-text flex flex-col leading-none text-left">
                                        <span className="text-xs font-medium max-w-[120px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                                            {profile?.name || user.email}
                                        </span>
                                        <span className="text-[10px] font-caption capitalize" style={{ color: 'var(--color-muted-foreground)' }}>
                                            {profile?.is_dev ? 'desenvolvedor' : (profile?.role || 'operador')}
                                        </span>
                                    </div>
                                    <Icon name="ChevronDown" size={12} color="var(--color-muted-foreground)" />
                                </button>
                                {/* Dropdown */}
                                <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border shadow-lg overflow-hidden z-50 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-150"
                                    style={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}>
                                    <button
                                        onClick={() => navigate(paths.Perfil)}
                                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-left transition-colors hover:bg-gray-50"
                                        style={{ color: 'var(--color-text-primary)' }}
                                    >
                                        <Icon name="UserCircle" size={14} color="var(--color-primary)" />
                                        Meu Perfil
                                    </button>
                                </div>
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            title="Sair da conta"
                            className="hidden tab:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border"
                            style={{ color: '#DC2626', borderColor: '#FECACA', backgroundColor: 'transparent' }}
                            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                            <Icon name="LogOut" size={14} color="#DC2626" strokeWidth={2} />
                            <span className="nav-logout-label">Sair</span>
                        </button>
                        <button className="nav-mobile-toggle tab:hidden" aria-label="Abrir menu" onClick={() => setMobileOpen(true)}>
                            <Icon name="Menu" size={22} color="currentColor" />
                        </button>
                    </div>
                </div>
            </nav>
            <LicenseNoticeBanner />
            <MobileMenuOverlay
                isOpen={mobileOpen}
                onClose={() => setMobileOpen(false)}
                navItems={visibleItems}
                activeChecker={isActive}
                onNavigate={(path) => navigate(path)}
                onLogout={handleLogout}
                user={user}
                profile={profile}
                pageTabs={pageTabs}
            />
        </>
    );
}
