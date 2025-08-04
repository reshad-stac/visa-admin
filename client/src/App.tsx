import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Applications from "@/pages/applications";
import Clients from "@/pages/clients";
import Documents from "@/pages/documents";
import Reports from "@/pages/reports";
import Settings from "@/pages/settings";
import Notes from "@/pages/attributes/notes";
import VisaProcess from "@/pages/attributes/visa-process";
import VisaOverview from "@/pages/attributes/visa-overview";
import RequiredDocuments from "@/pages/attributes/required-documents";
import Countries from "@/pages/countries";
import VisaTypes from "@/pages/visa-types";
import VisaApplications from "@/pages/visa-applications";
import Sidebar from "@/components/layout/sidebar";
import ProtectedRoute from "@/components/auth/protected-route";

console.log("App component loading...");

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/applications" component={Applications} />
      <Route path="/clients" component={Clients} />
      <Route path="/documents" component={Documents} />
      <Route path="/reports" component={Reports} />
      <Route path="/settings" component={Settings} />
      <Route path="/attributes/notes" component={Notes} />
      <Route path="/attributes/visa-process" component={VisaProcess} />
      <Route path="/attributes/visa-overview" component={VisaOverview} />
      <Route path="/attributes/required-documents" component={RequiredDocuments} />
      <Route path="/countries" component={Countries} />
      <Route path="/countries/:countryId/visa-types" component={VisaTypes} />
      <Route path="/visa-applications" component={VisaApplications} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout() {
  const [location] = useLocation();
  
  // Show login page without sidebar
  if (location === "/login") {
    return <Router />;
  }
  
  // Show admin layout with sidebar for all other pages (protected)
  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 overflow-auto">
          <Router />
        </main>
      </div>
    </ProtectedRoute>
  );
}

function App() {
  console.log("App component rendering...");
  
  try {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppLayout />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    );
  } catch (error) {
    console.error("App render error:", error);
    return (
      <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
        <h1>Loading Error</h1>
        <p>There was an error loading the application.</p>
        <pre>{String(error)}</pre>
      </div>
    );
  }
}

export default App;
