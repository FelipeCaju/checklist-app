import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Dashboard from '@/pages/Dashboard';
import MyChecklists from '@/pages/MyChecklists';
import RunExecution from '@/pages/RunExecution';
import ExecutionDetail from '@/pages/ExecutionDetail';
import Executions from '@/pages/Executions';
import Overtime from '@/pages/Overtime';
import Tracking from '@/pages/Tracking';
import Approvals from '@/pages/Approvals';
import Templates from '@/pages/Templates';
import TemplateEditor from '@/pages/TemplateEditor';
import Locations from '@/pages/Locations';
import Users from '@/pages/Users';
import History from '@/pages/History';
import Funcionarios from '@/pages/Funcionarios';
import Clientes from '@/pages/Clientes';
import Produtos from '@/pages/Produtos';
import Profile from '@/pages/Profile';
import Onboarding from '@/pages/Onboarding';
import Payment from '@/pages/Payment';
import RegisterCompany from '@/pages/RegisterCompany';
import CompaniesOverview from '@/pages/CompaniesOverview';
import UserRegistrations from '@/pages/UserRegistrations';
import SuperAdminRoute from '@/components/SuperAdminRoute';
import SuperAdminDashboard from '@/pages/superadmin/Dashboard';
import SuperAdminCompanies from '@/pages/superadmin/Companies';
import SuperAdminCompanyDetail from '@/pages/superadmin/CompanyDetail';
import SuperAdminPlans from '@/pages/superadmin/Plans';
import SuperAdminFinance from '@/pages/superadmin/Finance';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    // For auth_required and other errors, fall through to render Routes.
    // ProtectedRoute handles the redirect to /login via React Router (no full
    // page reload), and auth pages (/login, /register, etc.) render normally.
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/pagamento" element={<Payment />} />
        <Route path="/cadastro-empresa" element={<RegisterCompany />} />
        <Route element={<SuperAdminRoute />}>
          <Route path="/admin" element={<SuperAdminDashboard />} />
          <Route path="/admin/empresas" element={<SuperAdminCompanies />} />
          <Route path="/admin/empresas/:id" element={<SuperAdminCompanyDetail />} />
          <Route path="/admin/planos" element={<SuperAdminPlans />} />
          <Route path="/admin/financeiro" element={<SuperAdminFinance />} />
        </Route>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/meus-checklists" element={<MyChecklists />} />
          <Route path="/executar/:id" element={<RunExecution />} />
          <Route path="/execucao/:id" element={<ExecutionDetail />} />
          <Route path="/execucoes" element={<Executions />} />
          <Route path="/tempo-excedido" element={<Overtime />} />
          <Route path="/rastreamento" element={<Tracking />} />
          <Route path="/aprovacoes" element={<Approvals />} />
          <Route path="/modelos" element={<Templates />} />
          <Route path="/modelos/:id" element={<TemplateEditor />} />
          <Route path="/funcionarios" element={<Funcionarios />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/locais" element={<Locations />} />
          <Route path="/usuarios" element={<Users />} />
          <Route path="/historico" element={<History />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/empresas" element={<CompaniesOverview />} />
          <Route path="/cadastros" element={<UserRegistrations />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App