import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AdminPanel } from "./pages/AdminPanel";
import FacultyPanel from "./pages/FacultyPanel";
import HodPanel from "./pages/HodPanel";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // Warm the backend early to reduce cold-start latency on login.
    const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:8000";
    
    // Initial warm-up - use lightweight ping endpoint
    void fetch(`${backendUrl}/ping`).catch(() => undefined);
    
    // Keep-alive ping every 5 minutes to prevent cold starts (only in production)
    if (backendUrl.includes('onrender.com')) {
      const keepAliveInterval = setInterval(() => {
        void fetch(`${backendUrl}/ping`).catch(() => undefined);
      }, 5 * 60 * 1000); // 5 minutes
      
      return () => clearInterval(keepAliveInterval);
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/dashboard" element={<Index />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/faculty" element={<FacultyPanel />} />
            <Route path="/hod" element={<HodPanel />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
