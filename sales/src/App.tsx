import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/auth/LoginPage';
import { AppLayout } from './components/layout/AppLayout';

// Partner Pages
import { Dashboard as PartnerDashboard } from './pages/partner/Dashboard';
import { GenerateLead } from './pages/partner/GenerateLead';
import { MyLeads } from './pages/partner/MyLeads';
import { LeadDetail } from './pages/partner/LeadDetail';
import { JourneyTracker } from './pages/partner/JourneyTracker';
import { MyEarnings } from './pages/partner/MyEarnings';

// Coordinator Pages
import { Dashboard as CoordinatorDashboard } from './pages/coordinator/Dashboard';
import { AllLeads as CoordinatorLeads } from './pages/coordinator/AllLeads';
import { MyTeam as CoordinatorTeam } from './pages/coordinator/MyTeam';

// Manager Pages
import { Dashboard as ManagerDashboard } from './pages/manager/Dashboard';
import { Pipeline as ManagerPipeline } from './pages/manager/Pipeline';
import { TeamManagement as ManagerTeam } from './pages/manager/TeamManagement';
import { Approvals as ManagerApprovals } from './pages/manager/Approvals';

// Finance Pages
import { Dashboard as FinanceDashboard } from './pages/finance/Dashboard';
import { Commissions as CommissionsLedger } from './pages/finance/Commissions';
import { Payouts as PayoutsManagement } from './pages/finance/Payouts';

// SuperAdmin Pages
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import { AllLeads as SuperAdminLeads } from './pages/superadmin/AllLeads';
import { TeamManagement as SuperAdminTeam } from './pages/superadmin/TeamManagement';
import { CommissionSlabs } from './pages/superadmin/CommissionSlabs';
import { AuditLog } from './pages/superadmin/AuditLog';

import { SalesRole } from './types/sales';

const RoleRedirect: React.FC = () => {
  const { user, profile, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="w-8 h-8 border-4 border-[#0D5C53] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const role = (profile?.role || user?.role) as SalesRole;
  switch (role) {
    case 'sales_partner':
      return <Navigate to="/partner/dashboard" replace />;
    case 'sales_coordinator':
      return <Navigate to="/coordinator/dashboard" replace />;
    case 'sales_manager':
      return <Navigate to="/manager/dashboard" replace />;
    case 'sales_finance':
      return <Navigate to="/finance/dashboard" replace />;
    case 'sales_super_admin':
      return <Navigate to="/superadmin/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

const ProtectedRoute: React.FC<{ allowedRole: SalesRole }> = ({ allowedRole }) => {
  const { user, profile, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#0D5C53] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const role = (profile?.role || user?.role) as SalesRole;
  if (role !== allowedRole && role !== 'sales_super_admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          {/* Public Login */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Role Redirect */}
          <Route path="/" element={<RoleRedirect />} />

          {/* Partner Routes */}
          <Route element={<ProtectedRoute allowedRole="sales_partner" />}>
            {/* Generate lead has its own DashboardLayout wrapping */}
            <Route path="/partner/leads/new" element={<GenerateLead />} />

            <Route element={<AppLayout title="Sales Partner" />}>
              <Route path="/partner/dashboard" element={<PartnerDashboard />} />
              <Route path="/partner/leads" element={<MyLeads />} />
              <Route path="/partner/leads/:leadId" element={<LeadDetail />} />
              <Route path="/partner/journey" element={<JourneyTracker />} />
              <Route path="/partner/earnings" element={<MyEarnings />} />
              <Route path="/partner/*" element={<Navigate to="/partner/dashboard" replace />} />
            </Route>
          </Route>

          {/* Coordinator Routes */}
          <Route element={<ProtectedRoute allowedRole="sales_coordinator" />}>
            <Route element={<AppLayout title="Coordinator Desk" />}>
              <Route path="/coordinator/dashboard" element={<CoordinatorDashboard />} />
              <Route path="/coordinator/leads" element={<CoordinatorLeads />} />
              <Route path="/coordinator/team" element={<CoordinatorTeam />} />
              <Route path="/coordinator/*" element={<Navigate to="/coordinator/dashboard" replace />} />
            </Route>
          </Route>

          {/* Manager Routes */}
          <Route element={<ProtectedRoute allowedRole="sales_manager" />}>
            <Route element={<AppLayout title="Sales Manager" />}>
              <Route path="/manager/dashboard" element={<ManagerDashboard />} />
              <Route path="/manager/pipeline" element={<ManagerPipeline />} />
              <Route path="/manager/team" element={<ManagerTeam />} />
              <Route path="/manager/approvals" element={<ManagerApprovals />} />
              <Route path="/manager/*" element={<Navigate to="/manager/dashboard" replace />} />
            </Route>
          </Route>

          {/* Finance Routes */}
          <Route element={<ProtectedRoute allowedRole="sales_finance" />}>
            <Route element={<AppLayout title="Finance & Payouts" />}>
              <Route path="/finance/dashboard" element={<FinanceDashboard />} />
              <Route path="/finance/commissions" element={<CommissionsLedger />} />
              <Route path="/finance/payouts" element={<PayoutsManagement />} />
              <Route path="/finance/*" element={<Navigate to="/finance/dashboard" replace />} />
            </Route>
          </Route>

          {/* Super Admin Routes */}
          <Route element={<ProtectedRoute allowedRole="sales_super_admin" />}>
            <Route element={<AppLayout title="Super Admin Control" />}>
              <Route path="/superadmin/dashboard" element={<SuperAdminDashboard />} />
              <Route path="/superadmin/leads" element={<SuperAdminLeads />} />
              <Route path="/superadmin/team" element={<SuperAdminTeam />} />
              <Route path="/superadmin/commissions" element={<CommissionsLedger />} />
              <Route path="/superadmin/payouts" element={<PayoutsManagement />} />
              <Route path="/superadmin/slabs" element={<CommissionSlabs />} />
              <Route path="/superadmin/audit" element={<AuditLog />} />
              <Route path="/superadmin/*" element={<Navigate to="/superadmin/dashboard" replace />} />
            </Route>
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
