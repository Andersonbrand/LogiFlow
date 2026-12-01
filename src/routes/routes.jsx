import React, { lazy, Suspense } from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ProtectedRoute, { AdminRoute, StaffRoute, MotoristaRoute, CarreteiroRoute, MecanicoRoute } from "routes/private-routes";
import { AuthProvider } from "context/AuthContext";
import { PageTabsProvider } from "context/PageTabsContext";
import AcessoGate from "components/AcessoGate";

import Login from "pages/login";
import NotFound from "pages/not-found";
import paths from "constants/paths";
import { ScrollToTop, ErrorBoundary } from 'components';

// Telas carregadas sob demanda: o navegador baixa só o que a pessoa realmente abre
// (o motorista, por exemplo, não baixa o código do painel administrativo).
const lazyPage = (loader) => lazy(loader);
const MainDashboard         = lazyPage(() => import("pages/main-dashboard"));
const MaterialCatalog       = lazyPage(() => import("pages/material-catalog"));
const VehicleFleet          = lazyPage(() => import("pages/vehicle-fleet-management"));
const Romaneios             = lazyPage(() => import("pages/romaneios"));
const Relatorios            = lazyPage(() => import("pages/relatorios"));
const AdminPanel            = lazyPage(() => import("pages/admin"));
const Consolidacao          = lazyPage(() => import("pages/consolidacao"));
const MotoristaDashboard    = lazyPage(() => import("pages/motorista"));
const ResetPassword         = lazyPage(() => import("pages/reset-password"));
const CarretasPage          = lazyPage(() => import("pages/carretas"));
const CarreteiroDashboard   = lazyPage(() => import("pages/carreteiro"));
const MecanicoPage          = lazyPage(() => import("pages/mecanico"));
const PerfilUsuario         = lazyPage(() => import("pages/perfil-usuario"));
const EmailConfirmado       = lazyPage(() => import("pages/email-confirmado"));
const DespesasCaminhoes     = lazyPage(() => import("pages/despesas-caminhoes"));
const DespesasAdmTransporte = lazyPage(() => import("pages/despesas-adm-transporte"));
const EntregasAcessorios    = lazyPage(() => import("pages/entregas-acessorios"));
const EntregasGbi           = lazyPage(() => import("pages/entregas-gbi"));

const Carregando = () => (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', fontFamily: 'system-ui, sans-serif', fontSize: 14 }}>
        Carregando…
    </div>
);

const Routes = () => (
    <BrowserRouter>
        <AuthProvider>
            <PageTabsProvider>
            <ErrorBoundary>
                <ScrollToTop />
                <AcessoGate>
                <Suspense fallback={<Carregando />}>
                <RouterRoutes>
                    <Route path={paths.Login}          element={<Login />} />
                    <Route path={paths.ResetPassword} element={<ResetPassword />} />

                    {/* Página de confirmação de e-mail — pública (link vem do e-mail) */}
                    <Route path={paths.EmailConfirmado}          element={<EmailConfirmado />} />

                    {/* Perfil do usuário — acessível por todos os papéis autenticados */}
                    <Route path={paths.Perfil}                   element={<ProtectedRoute><PerfilUsuario /></ProtectedRoute>} />

                    {/* Rotas para admin e operador */}
                    <Route path={paths.Home}                         element={<StaffRoute><MainDashboard /></StaffRoute>} />
                    <Route path={paths.MainDashboard}           element={<StaffRoute><MainDashboard /></StaffRoute>} />
                    <Route path={paths.MaterialCatalog}         element={<StaffRoute><MaterialCatalog /></StaffRoute>} />
                    <Route path={paths.VehicleFleet} element={<StaffRoute><VehicleFleet /></StaffRoute>} />
                    <Route path={paths.Romaneios}                element={<StaffRoute><Romaneios /></StaffRoute>} />
                    <Route path={paths.Relatorios}               element={<StaffRoute><Relatorios /></StaffRoute>} />
                    <Route path={paths.Consolidacao}             element={<StaffRoute><Consolidacao /></StaffRoute>} />

                    {/* Rotas exclusivas do admin */}
                    <Route path={paths.Admin}                    element={<AdminRoute><AdminPanel /></AdminRoute>} />

                    {/* Rota do motorista (caminhão) */}
                    <Route path={paths.Motorista}                element={<MotoristaRoute><MotoristaDashboard /></MotoristaRoute>} />

                    {/* Módulo Transporte - Carretas (admin apenas) */}
                    <Route path={paths.Carretas}                 element={<AdminRoute><CarretasPage /></AdminRoute>} />

                    {/* Módulo Despesas — Caminhões (admin apenas) */}
                    <Route path={paths.DespesasCaminhoes}       element={<AdminRoute><DespesasCaminhoes /></AdminRoute>} />

                    {/* Módulo Despesas Administrativas — Transporte (admin apenas) */}
                    <Route path={paths.DespesasAdmTransporte}  element={<AdminRoute><DespesasAdmTransporte /></AdminRoute>} />

                    {/* Entregas de Acessórios aos motoristas (admin apenas) */}
                    <Route path={paths.EntregasAcessorios}      element={<AdminRoute><EntregasAcessorios /></AdminRoute>} />
                    <Route path={paths.EntregasGbi}             element={<StaffRoute><EntregasGbi /></StaffRoute>} />


                    {/* Rota do carreteiro */}
                    <Route path={paths.Carreteiro}               element={<CarreteiroRoute><CarreteiroDashboard /></CarreteiroRoute>} />

                    {/* Rota do mecânico */}
                    <Route path={paths.Mecanico}                 element={<MecanicoRoute><MecanicoPage /></MecanicoRoute>} />

                    <Route path={paths.NotFound} element={<NotFound />} />
                </RouterRoutes>
                </Suspense>
                </AcessoGate>
            </ErrorBoundary>
            </PageTabsProvider>
        </AuthProvider>
    </BrowserRouter>
);

export default Routes;
