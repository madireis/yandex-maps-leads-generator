import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./contexts/AuthContext";
import { WorkspaceProvider } from "./contexts/WorkspaceContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      gcTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const Home = lazy(() => import("./pages/Home"));
const Product = lazy(() => import("./pages/Product"));
const Pricing = lazy(() => import("./pages/Pricing"));
const UseCases = lazy(() => import("./pages/UseCases"));
const Docs = lazy(() => import("./pages/Docs"));
const Security = lazy(() => import("./pages/Security"));
const Blog = lazy(() => import("./pages/Blog"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const AUP = lazy(() => import("./pages/AUP"));
const Status = lazy(() => import("./pages/Status"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DashboardLayout = lazy(() => import("./components/dashboard/DashboardLayout").then((module) => ({ default: module.DashboardLayout })));
const ProtectedRoute = lazy(() => import("./components/auth/ProtectedRoute").then((module) => ({ default: module.ProtectedRoute })));
const DashboardOverview = lazy(() => import("./pages/dashboard/DashboardOverview"));
const JobsPage = lazy(() => import("./pages/dashboard/JobsPage"));
const JobDetailPage = lazy(() => import("./pages/dashboard/JobDetailPage"));
const CreateJobPage = lazy(() => import("./pages/dashboard/CreateJobPage"));
const DatasetsPage = lazy(() => import("./pages/dashboard/DatasetsPage"));
const ExportsPage = lazy(() => import("./pages/dashboard/ExportsPage"));
const UsagePage = lazy(() => import("./pages/dashboard/UsagePage"));
const ApiKeysPage = lazy(() => import("./pages/dashboard/ApiKeysPage"));
const WebhooksPage = lazy(() => import("./pages/dashboard/WebhooksPage"));
const SettingsPage = lazy(() => import("./pages/dashboard/SettingsPage"));
const AdminPage = lazy(() => import("./pages/dashboard/AdminPage"));
const PlaygroundPage = lazy(() => import("./pages/dashboard/PlaygroundPage"));
const WhatsAppPage = lazy(() => import("./pages/dashboard/WhatsAppPage"));
const CustomersPage = lazy(() => import("./pages/dashboard/CustomersPage"));
const CommunicationsPage = lazy(() => import("./pages/dashboard/CommunicationsPage"));
const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));

const RouteFallback = () => (
  <div className="flex h-screen items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route path="/" element={<Home />} />
                <Route path="/product" element={<Product />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/use-cases" element={<UseCases />} />
                <Route path="/docs" element={<Docs />} />
                <Route path="/security" element={<Security />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/aup" element={<AUP />} />
                <Route path="/status" element={<Status />} />

                <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                  <Route index element={<DashboardOverview />} />
                  <Route path="jobs" element={<JobsPage />} />
                  <Route path="jobs/new" element={<CreateJobPage />} />
                  <Route path="jobs/:id" element={<JobDetailPage />} />
                  <Route path="results" element={<DatasetsPage />} />
                  <Route path="playground" element={<PlaygroundPage />} />
                  <Route path="customers" element={<CustomersPage />} />
                  <Route path="communications" element={<CommunicationsPage />} />
                  <Route path="whatsapp" element={<WhatsAppPage />} />
                  <Route path="exports" element={<ExportsPage />} />
                  <Route path="usage" element={<UsagePage />} />
                  <Route path="api-keys" element={<ApiKeysPage />} />
                  <Route path="webhooks" element={<WebhooksPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="admin" element={<AdminPage />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
