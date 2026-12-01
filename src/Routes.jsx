import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop    from "components/ScrollToTop";
import ErrorBoundary  from "components/ErrorBoundary";
import ProtectedRoute, { AdminRoute, StaffRoute, MotoristaRoute, CarreteiroRoute, MecanicoRoute } from "components/ProtectedRoute";
import { AuthProvider } from "utils/AuthContext";
import { PageTabsProvider } from "utils/PageTabsContext";

import NotFound              from "pages/NotFound";
import Login                 from "pages/login";
import MainDashboard         from "pages/main-dashboard";
import MaterialCatalog       from "pages/material-catalog";
import VehicleFleet          from "pages/vehicle-fleet-management";
import Romaneios             from "pages/romaneios";
import Relatorios            from "pages/relatorios";
import AdminPanel            from "pages/admin";
import Consolidacao          from "pages/consolidacao";
import MotoristaDashboard    from "pages/motorista";
import ResetPassword         from "pages/reset-password";
import CarretasPage          from "pages/carretas";
import CarreteiroDashboard   from "pages/carreteiro";
import MecanicoPage          from "pages/mecanico";
import PerfilUsuario         from "pages/perfil-usuario";
import EmailConfirmado       from "pages/email-confirmado";
import DespesasCaminhoes    from "pages/despesas-caminhoes";
import DespesasAdmTransporte from "pages/despesas-adm-transporte";
import EntregasAcessorios   from "pages/entregas-acessorios";
import EntregasGbi          from "pages/entregas-gbi";

const Routes = () => (
    <BrowserRouter>
        <AuthProvider>
            <PageTabsProvider>
            <ErrorBoundary>
                <ScrollToTop />
                <RouterRoutes>
                    <Route path="/login"          element={<Login />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    {/* Página de confirmação de e-mail — pública (link vem do e-mail) */}
                    <Route path="/email-confirmado"          element={<EmailConfirmado />} />

                    {/* Perfil do usuário — acessível por todos os papéis autenticados */}
                    <Route path="/perfil"                   element={<ProtectedRoute><PerfilUsuario /></ProtectedRoute>} />

                    {/* Rotas para admin e operador */}
                    <Route path="/"                         element={<StaffRoute><MainDashboard /></StaffRoute>} />
                    <Route path="/main-dashboard"           element={<StaffRoute><MainDashboard /></StaffRoute>} />
                    <Route path="/material-catalog"         element={<StaffRoute><MaterialCatalog /></StaffRoute>} />
                    <Route path="/vehicle-fleet-management" element={<StaffRoute><VehicleFleet /></StaffRoute>} />
                    <Route path="/romaneios"                element={<StaffRoute><Romaneios /></StaffRoute>} />
                    <Route path="/relatorios"               element={<StaffRoute><Relatorios /></StaffRoute>} />
                    <Route path="/consolidacao"             element={<StaffRoute><Consolidacao /></StaffRoute>} />

                    {/* Rotas exclusivas do admin */}
                    <Route path="/admin"                    element={<AdminRoute><AdminPanel /></AdminRoute>} />

                    {/* Rota do motorista (caminhão) */}
                    <Route path="/motorista"                element={<MotoristaRoute><MotoristaDashboard /></MotoristaRoute>} />

                    {/* Módulo Transporte - Carretas (admin apenas) */}
                    <Route path="/carretas"                 element={<AdminRoute><CarretasPage /></AdminRoute>} />

                    {/* Módulo Despesas — Caminhões (admin apenas) */}
                    <Route path="/despesas-caminhoes"       element={<AdminRoute><DespesasCaminhoes /></AdminRoute>} />

                    {/* Módulo Despesas Administrativas — Transporte (admin apenas) */}
                    <Route path="/despesas-adm-transporte"  element={<AdminRoute><DespesasAdmTransporte /></AdminRoute>} />

                    {/* Entregas de Acessórios aos motoristas (admin apenas) */}
                    <Route path="/entregas-acessorios"      element={<AdminRoute><EntregasAcessorios /></AdminRoute>} />
                    <Route path="/entregas-gbi"             element={<StaffRoute><EntregasGbi /></StaffRoute>} />


                    {/* Rota do carreteiro */}
                    <Route path="/carreteiro"               element={<CarreteiroRoute><CarreteiroDashboard /></CarreteiroRoute>} />

                    {/* Rota do mecânico */}
                    <Route path="/mecanico"                 element={<MecanicoRoute><MecanicoPage /></MecanicoRoute>} />

                    <Route path="*" element={<NotFound />} />
                </RouterRoutes>
            </ErrorBoundary>
            </PageTabsProvider>
        </AuthProvider>
    </BrowserRouter>
);

export default Routes;
