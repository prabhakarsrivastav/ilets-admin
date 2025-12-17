import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/admin/LoginPage";
import SignupPage from "./pages/admin/SignupPage";
import DashboardPage from "./pages/admin/DashboardPage";
import AssessmentsPage from "./pages/admin/AssessmentsPage";
import CreateAssessmentPage from "./pages/admin/CreateAssessmentPage";
import BookingsPage from "./pages/admin/BookingsPage";
import UsersPage from "./pages/admin/UsersPage";
import RolesPage from "./pages/admin/RolesPage";
import SubmissionsPage from "./pages/admin/SubmissionsPage";
import FreeAssessmentsPage from "./pages/admin/FreeAssessmentsPage";
import ManageListeningPage from "./pages/admin/ManageListeningPage";
import ManageReadingPage from "./pages/admin/ManageReadingPage";
import ManageWritingPage from "./pages/admin/ManageWritingPage";
import SchedulerPage from "./pages/admin/SchedulerPage";
import EvaluationPage from "./pages/admin/EvaluationPage";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  
  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/admin/login" element={
        <PublicRoute>
          <LoginPage />
        </PublicRoute>
      } />
      <Route path="/admin/signup" element={
        <PublicRoute>
          <SignupPage />
        </PublicRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/assessments" element={
        <ProtectedRoute>
          <AssessmentsPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/assessments/create" element={
        <ProtectedRoute>
          <CreateAssessmentPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/scheduler" element={
        <ProtectedRoute>
          <SchedulerPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/bookings" element={
        <ProtectedRoute>
          <BookingsPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/evaluate/:id" element={
        <ProtectedRoute>
          <EvaluationPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute>
          <UsersPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/roles" element={
        <ProtectedRoute>
          <RolesPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/submissions" element={
        <ProtectedRoute>
          <SubmissionsPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/free-assessments" element={
        <ProtectedRoute>
          <FreeAssessmentsPage />
        </ProtectedRoute>
      } />
      {/* Listening Routes */}
      <Route path="/admin/manage-free-assessment/listening/general" element={
        <ProtectedRoute>
          <ManageListeningPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/listening/academic" element={
        <ProtectedRoute>
          <ManageListeningPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/listening" element={
        <Navigate to="/admin/manage-free-assessment/listening/general" replace />
      } />
      {/* Reading Routes */}
      <Route path="/admin/manage-free-assessment/reading/general" element={
        <ProtectedRoute>
          <ManageReadingPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/reading/academic" element={
        <ProtectedRoute>
          <ManageReadingPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/reading" element={
        <Navigate to="/admin/manage-free-assessment/reading/general" replace />
      } />
      {/* Writing Routes */}
      <Route path="/admin/manage-free-assessment/writing/general" element={
        <ProtectedRoute>
          <ManageWritingPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/writing/academic" element={
        <ProtectedRoute>
          <ManageWritingPage />
        </ProtectedRoute>
      } />
      <Route path="/admin/manage-free-assessment/writing" element={
        <Navigate to="/admin/manage-free-assessment/writing/general" replace />
      } />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
