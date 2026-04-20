/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shield, User, Layout, Plus, ClipboardList, Settings, LogOut, ChevronRight, AlertCircle, AlertTriangle, X } from "lucide-react";
import TicketForm from "./components/TicketForm";
import AdminDashboard from "./components/AdminDashboard";
import AdminTools from "./components/AdminTools";
import TicketReviewView from "./components/TicketReviewView";
import { ITicket, UserProfile, TicketCategory, TicketStatus, TicketPriority, IManagedUser, IProjectManager } from "./types";
import { cn } from "./lib/utils";
import { analyzeTicket } from "./services/geminiService";

// No demo data - app relies on Google Sheets integration
const DEMO_TICKETS: ITicket[] = [];

export default function App() {
  const [user, setUser] = useState<IManagedUser | null>(null);
  const [view, setView] = useState<"submit" | "dashboard" | "admin-tools">("submit");
  const [tickets, setTickets] = useState<ITicket[]>([]);
  const [managedUsers, setManagedUsers] = useState<IManagedUser[]>([]);
  const [projectManagers, setProjectManagers] = useState<IProjectManager[]>([]);
  const [reviewTicket, setReviewTicket] = useState<ITicket | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sysDataError, setSysDataError] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginError, setLoginError] = useState("");

  const getSheetsUrl = () => {
    try {
      const url = (import.meta as any).env?.VITE_SHEETS_API_URL;
      if (!url || String(url) === "undefined" || String(url).trim() === "") return null;
      return url;
    } catch (e) {
      return null;
    }
  };

  const checkUrlIssues = (url: string | null) => {
    if (!url) return "missing";
    if (url.includes("/dev")) return "is-dev";
    if (!url.startsWith("https://script.google.com")) return "invalid-domain";
    return null;
  };

  const sheetsUrl = getSheetsUrl();
  const urlIssue = checkUrlIssues(sheetsUrl);
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("omniclick_user");
      if (savedUser && savedUser !== "undefined") {
        const parsed = JSON.parse(savedUser);
        if (parsed && typeof parsed === "object") setUser(parsed);
      }
    } catch (e) {
      console.error("Auth hydration failed", e);
    }

    try {
      const savedTickets = localStorage.getItem("omniclick_tickets");
      if (savedTickets && savedTickets !== "undefined") {
        const parsed = JSON.parse(savedTickets);
        if (Array.isArray(parsed)) setTickets(parsed);
        else setTickets(DEMO_TICKETS);
      } else {
        setTickets(DEMO_TICKETS);
      }
    } catch (e) {
      console.error("Tickets hydration failed", e);
      setTickets(DEMO_TICKETS);
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    if (tickets.length > 0) {
      localStorage.setItem("omniclick_tickets", JSON.stringify(tickets));
    }
  }, [tickets]);

  // Deep Link Handling for reviews
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ticketId = params.get("ticketId");
    
    if (ticketId && tickets.length > 0) {
      const found = tickets.find(t => t.id === ticketId);
      if (found) {
        setReviewTicket(found);
      }
    }
  }, [tickets]);

  // Helper to check for elevated permissions based on keywords in the role string
  const hasElevatedAccess = (role: string) => {
    const r = (role || "").toLowerCase();
    return r.includes("it") || r.includes("admin") || r.includes("procure") || r.includes("purchas") || r.includes("manager");
  };

  // Safety wrapper for fetching Sheets data with better error reporting
  const safeFetch = async (url: string, params: Record<string, string> = {}) => {
    const query = new URLSearchParams(params).toString();
    const fullUrl = `${url}${query ? '?' + query : ''}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    try {
      const response = await fetch(fullUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`HTTP_${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') throw new Error('TIMEOUT');
      if (err.message.includes('Failed to fetch') || err instanceof TypeError) {
        throw new Error('CORS_OR_NETWORK');
      }
      throw err;
    }
  };

  const fetchManagedUsers = async () => {
    const url = getSheetsUrl();
    if (!url) return;
    
    setSysDataError(null);
    try {
      const [usersData, mgrData] = await Promise.all([
        safeFetch(url, { action: "getUsers" }),
        safeFetch(url, { action: "getProjectManagers" })
      ]);

      const rawMgrs = mgrData.managers || mgrData.data || [];

      if (usersData.status === "success" && Array.isArray(usersData.users)) {
        setManagedUsers(usersData.users);
        localStorage.setItem("managed_users", JSON.stringify(usersData.users));
      }
      
      if ((mgrData.status === "success" || mgrData.managers || mgrData.data) && Array.isArray(rawMgrs)) {
        const normalizedManagers = rawMgrs.map((m: any) => ({
          project: m.project || m.Project || m["Project Name"] || "",
          managerName: m.managerName || m["Manager Name"] || m.manager_name || m.name || "",
          managerEmail: m.managerEmail || m["Manager Email"] || m.manager_email || m.email || ""
        })).filter((m: any) => m.project);
        
        setProjectManagers(normalizedManagers);
        localStorage.setItem("project_managers", JSON.stringify(normalizedManagers));
      }
    } catch (err: any) {
      console.error("Fetch failed", err);
      let msg = "System sync failed.";
      
      const isCorsError = err.message === 'CORS_OR_NETWORK';
      const isTimeout = err.message === 'TIMEOUT';

      if (isTimeout) {
        msg = "The Google Script is taking too long to respond (Timeout). Check if your internet is stable.";
      } else if (isCorsError) {
        msg = "Connection Blocked (CORS): Your browser blocked the request to Google Sheets. Verify the script is deployed to 'Anyone' and ends in /exec.";
      } else {
        msg = `Sync Error: ${err.message || "Network Error"}`;
      }
      
      setSysDataError(msg);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("managed_users");
      if (saved && saved !== "undefined") {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setManagedUsers(parsed);
      }
      const savedMgrs = localStorage.getItem("project_managers");
      if (savedMgrs && savedMgrs !== "undefined") {
        const parsed = JSON.parse(savedMgrs);
        if (Array.isArray(parsed)) setProjectManagers(parsed);
      }
    } catch (e) {
      console.error("Meta data hydration failed", e);
    }
    
    if (user) {
      fetchManagedUsers();
    }
  }, [user]);

  // Auto-switch view based on role
  useEffect(() => {
    if (user) {
      setView(hasElevatedAccess(user.role) ? "dashboard" : "submit");
    }
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;
    setIsLoading(true);
    setLoginError("");

    const url = getSheetsUrl();

    // 1. Explicitly block /dev URLs before fetching to prevent generic "Failed to fetch"
    if (url && url.includes("/dev")) {
      setLoginError("SECURITY BLOCKED: Your URL ends in /dev. Google Sheets restricts cross-origin access for /dev links. You MUST use the /exec link from a new Deployment (Anyone).");
      setIsLoading(false);
      return;
    }

    if (!url) {
      // Fallback for demo if no API URL exists
      const demoUser: IManagedUser = {
        id: "DEMO-1",
        name: "Demo Admin",
        email: loginEmail,
        role: "admin",
        projectOrDept: "IT Dept",
        createdAt: new Date().toISOString()
      };
      setUser(demoUser);
      localStorage.setItem("omniclick_user", JSON.stringify(demoUser));
      setIsLoading(false);
      return;
    }

    try {
      const result = await safeFetch(url, { action: "validateUser", email: loginEmail });

      if (result.status === "success") {
        setUser(result.user);
        localStorage.setItem("omniclick_user", JSON.stringify(result.user));
        // Refresh routing data
        fetchManagedUsers();
      } else {
        setLoginError(result.message || "Email not authorized in the system. Check if you spelled it correctly.");
      }
    } catch (err: any) {
      console.error("Auth failed:", err);
      const isCors = err.message === 'CORS_OR_NETWORK';
      const isTimeout = err.message === 'TIMEOUT';

      if (isTimeout) {
        setLoginError("Connection Timeout: The Google Script is taking too long. Check your script deployment or try again.");
      } else if (isCors) {
        setLoginError("Connection Blocked: Your browser blocked the connection. You MUST deploy your Google Script as a 'Web App' with 'Who has access: Anyone'.");
      } else {
        setLoginError(`Connection Error: ${err.message || "Please check your API configuration."}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("omniclick_user");
    setUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f3f2f1] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md border border-border"
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20">
              <Shield className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-center text-text-main mb-2">IT Support Login</h1>
          <p className="text-text-sec text-center text-sm mb-8 font-medium italic">Authorized Personnel Access Only</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-text-sec uppercase mb-1.5 ml-1">Work Email</label>
              <input 
                type="email"
                required
                className="w-full px-4 py-3 bg-bg border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-slate-400"
                placeholder="email@company.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>

            {loginError && (
              <p className="text-[11px] text-red-500 font-bold bg-red-50 p-3 rounded-lg border border-red-100 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </p>
            )}

            {urlIssue && (
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-tight">Configuration Warning</span>
                </div>
                <p className="text-[10px] text-amber-600 font-medium leading-relaxed">
                  {urlIssue === "missing" ? (
                    "Google Sheets API URL is not configured. Features will be limited. Add the URL in Settings to enable live tracking."
                  ) : urlIssue === "is-dev" ? (
                    "Your API URL ends in /dev. This will cause authentication to fail. Please deploy as a Web App (Anyone) and use the /exec URL."
                  ) : (
                    "The API URL format seems incorrect. Please verify it in Settings."
                  )}
                </p>
              </div>
            )}

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full mt-6 bg-primary text-white py-4 rounded-lg font-bold shadow-lg shadow-primary/25 hover:shadow-primary/35 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isLoading ? "Verifying..." : "Sign In"}
              {!isLoading && <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold bg-white px-2 text-text-sec">Or</div>
            </div>

            <button 
              type="button"
              onClick={() => {
                const demoUser: IManagedUser = {
                  id: "DEMO-ADMIN",
                  name: "Global Admin (Demo)",
                  email: "admin@demo.com",
                  role: "admin",
                  projectOrDept: "Head Office",
                  createdAt: new Date().toISOString()
                };
                setUser(demoUser);
                localStorage.setItem("omniclick_user", JSON.stringify(demoUser));
              }}
              className="w-full border border-border py-4 rounded-lg text-xs font-bold text-text-sec hover:bg-slate-50 transition-all uppercase tracking-tight"
            >
              Enter as Guest (Demo Mode)
            </button>
          </form>
          <div className="mt-8 pt-6 border-t border-border text-center">
            <p className="text-[10px] text-text-sec uppercase font-bold tracking-widest leading-loose">
              Access is restricted based on authorized <br/> records in the Enterprise Cloud system.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  const handleCreateTicket = async (data: Partial<ITicket>) => {
    if (!user) return;
    setIsLoading(true);
    const url = getSheetsUrl();

    try {
      const analysis = await analyzeTicket(
        data.title || "", 
        `${data.type || 'Support'}: ${data.description || ""}`
      );
      
      // Use the projectManagers state for accurate looking up
      const searchProj = (data.projectCC || "N/A").toLowerCase().trim();
      const identifiedManager = (projectManagers || []).find(m => (m.project || "").toLowerCase().trim() === searchProj) 
        || (managedUsers || []).find(u => (u.role || "").toLowerCase().includes("manager") && (u.projectOrDept || "").toLowerCase().trim() === searchProj);
      
      const newTicket: ITicket = {
        id: data.id || `TIC-${Math.floor(Math.random() * 900000) + 100000}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        type: data.type || "Technical Support",
        title: data.title || "",
        category: data.category || "Hardware",
        description: data.description || "",
        priority: (analysis?.suggestedPriority as any) || "Medium",
        status: (data.status as any) || "Pending Manager Approval",
        requesterName: user.name,
        requesterEmail: user.email,
        
        // Extended Fields
        jobTitle: data.jobTitle || user.jobTitle || user.role || "",
        employeeId: data.employeeId || "",
        projectCC: data.projectCC || "",
        managerName: data.managerName || (identifiedManager as any)?.managerName || (identifiedManager as any)?.name || "Project Manager",
        managerEmail: data.managerEmail || (identifiedManager as any)?.managerEmail || (identifiedManager as any)?.email || "",
        items: data.items || [],
        attachmentUrl: data.attachmentUrl,
        attachmentType: data.attachmentType,
        attachmentName: data.attachmentName,
        signatures: data.signatures || {},
        history: data.history || []
      };

      // 1. Save to local state for immediate feedback
      setTickets([newTicket, ...tickets]);

      // 2. Save to Google Sheets (External Persistence)
      if (url) {
        try {
          // Prepare flattened payload for Sheets columns
          const sheetPayload = {
            ...newTicket,
            // Flatten signatures for direct column mapping
            signature_employee: newTicket.signatures.employee || "",
            signature_manager: newTicket.signatures.manager || "",
            signature_it: newTicket.signatures.itApprover || "",
            // Flatten items for Sheet storage ease
            itemsSummary: newTicket.items.map(i => `${i.name} (x${i.quantity})`).join(", "),
            // Explicitly pass data for better script handling
            attachmentBase64: newTicket.attachmentUrl || "",
            historyLog: newTicket.history.map(h => `[${h.timestamp}] ${h.user}: ${h.status} - ${h.comment}`).join("\n")
          };

          await fetch(url, {
            method: "POST",
            mode: "no-cors", 
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sheetPayload)
          });
          console.log("Ticket synced to Google Sheets");
        } catch (sErr) {
          console.error("Sheets Sync Failed:", sErr);
        }
      }
      
      const isElevated = ["admin", "it", "procurement", "manager"].includes(user.role);
      setView(isElevated ? "dashboard" : "submit");
    } catch (error) {
      console.error("Critical submission error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = (id: string, status: TicketStatus) => {
    setTickets(tickets.map(t => t.id === id ? { ...t, status } : t));
  };

  const handleUpdatePriority = (id: string, priority: TicketPriority) => {
    setTickets(tickets.map(t => t.id === id ? { ...t, priority } : t));
  };

  const handleUpdateTicket = async (updated: ITicket) => {
    setTickets(tickets.map(t => t.id === updated.id ? updated : t));
    setReviewTicket(updated);

    // Sync update to Google Sheets
    const url = getSheetsUrl();
    if (url) {
      try {
        const sheetPayload = {
          ...updated,
          action: "update",
          signature_employee: updated.signatures.employee || "",
          signature_manager: updated.signatures.manager || "",
          signature_it: updated.signatures.itApprover || "",
          itemsSummary: updated.items.map(i => `${i.name} (x${i.quantity})`).join(", "),
          attachmentBase64: updated.attachmentUrl || "",
          historyLog: updated.history.map(h => `[${h.timestamp}] ${h.user}: ${h.status} - ${h.comment}`).join("\n")
        };

        await fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sheetPayload)
        });
      } catch (err) {
        console.error("Failed to sync ticket update:", err);
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-bg">
      <AnimatePresence>
        {sysDataError && (
          <div className="fixed bottom-6 right-6 z-[100] max-w-sm">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg shadow-xl flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[11px] font-black text-amber-900 uppercase tracking-tight">System Sync Error</p>
                <p className="text-[10px] text-amber-700 font-medium leading-relaxed">{sysDataError}</p>
                <button 
                  onClick={fetchManagedUsers}
                  className="mt-2 text-[10px] font-bold text-amber-600 hover:text-amber-800 underline uppercase tracking-widest"
                >
                  Try Reconnect
                </button>
              </div>
              <button onClick={() => setSysDataError(null)} className="text-amber-400 hover:text-amber-600">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Sidebar - Clean Minimalism */}
      <aside className="w-64 bg-white border-r border-border flex-col hidden md:flex shrink-0">
        <div className="p-6 border-b border-border flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-[14px] text-text-main leading-tight uppercase tracking-tight">IT Support</h1>
            <p className="text-[10px] text-text-sec uppercase font-bold tracking-widest opacity-60">System</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 mt-2">
          <button
            onClick={() => setView("submit")}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold text-[13px]",
              view === "submit" ? "bg-primary text-white shadow-sm" : "text-text-sec hover:bg-bg hover:text-text-main"
            )}
            id="nav-submit"
          >
            <Plus className="w-4 h-4" />
            Submit Request
          </button>

          <button
            onClick={() => setView("dashboard")}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold text-[13px]",
              view === "dashboard" ? "bg-primary text-white shadow-sm" : "text-text-sec hover:bg-bg hover:text-text-main"
            )}
            id="nav-history"
          >
            <ClipboardList className="w-4 h-4" />
            {hasElevatedAccess(user.role) ? (user.role.toLowerCase().includes("manager") ? "My Project Tickets" : "Admin Dashboard") : "My Requests"}
          </button>
          
          {user && hasElevatedAccess(user.role) && (
            <>
              <div className="pt-4 pb-2">
                <span className="px-3 text-[10px] uppercase font-bold text-slate-400 tracking-widest">Enterprise</span>
              </div>
              <button 
                onClick={() => setView("admin-tools")}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold text-[13px]",
                  view === "admin-tools" ? "bg-primary text-white shadow-sm" : "text-text-sec hover:bg-bg hover:text-text-main"
                )}
              >
                <Settings className="w-4 h-4" />
                Admin Tools
              </button>
            </>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-border bg-bg/50">
          <div className="flex items-center gap-3 p-2 rounded-[4px] bg-white border border-border shadow-sm">
            <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200">
              <User className="w-3.5 h-3.5 text-text-sec" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-text-main truncate uppercase tracking-tight">{user?.name || "Anonymous"}</p>
              <p className="text-[10px] text-text-sec truncate lowercase">{user?.role || "User"}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-1 hover:bg-red-50 rounded-[4px] text-text-sec hover:text-red-500 transition-colors border border-transparent hover:border-red-100"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header (Visible on Mobile) */}
        <header className="md:hidden p-4 bg-white border-b border-border sticky top-0 z-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-[4px] bg-primary flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-[14px] text-text-main uppercase tracking-tight">IT Support</span>
          </div>
          <button 
            onClick={handleLogout}
            className="text-[9px] font-bold uppercase px-3 py-1 bg-red-50 border border-red-100 rounded-full text-red-500"
          >
            Logout
          </button>
        </header>

        <div className="max-w-6xl mx-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            {reviewTicket ? (
              <motion.div
                key="review-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <TicketReviewView 
                  ticket={reviewTicket}
                  currentUser={user}
                  onUpdate={handleUpdateTicket}
                  onBack={() => {
                    setReviewTicket(null);
                    // Clear query param without refresh
                    const url = new URL(window.location.href);
                    url.searchParams.delete("ticketId");
                    window.history.replaceState({}, "", url);
                  }}
                />
              </motion.div>
            ) : view === "submit" ? (
              <motion.div
                key="form-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <TicketForm 
                  onSubmit={handleCreateTicket} 
                  isSubmitting={isLoading} 
                  currentUser={user}
                  managedUsers={managedUsers}
                  projectManagers={projectManagers}
                />
              </motion.div>
            ) : view === "dashboard" ? (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <AdminDashboard 
                  tickets={tickets}
                  currentUser={user!}
                  onUpdateStatus={handleUpdateStatus}
                  onUpdatePriority={handleUpdatePriority}
                  onReviewTicket={setReviewTicket}
                  projectManagers={projectManagers}
                />
              </motion.div>
            ) : (
              <motion.div
                key="admin-tools"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <AdminTools />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Floating Toggle for Mobile */}
        <div className="md:hidden fixed bottom-6 right-6 flex flex-col gap-3 items-end">
          <button
            onClick={() => setView(view === "submit" ? "dashboard" : "submit")}
            className="w-14 h-14 rounded-full bg-primary text-white shadow-lg shadow-blue-300 flex items-center justify-center transition-transform active:scale-95"
          >
            {view === "submit" ? <ClipboardList className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
          </button>
        </div>
      </main>
    </div>
  );
}

