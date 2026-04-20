import React, { useState, useEffect } from "react";
import { IManagedUser, UserRole } from "../types";
import { UserPlus, Search, Mail, Briefcase, Trash2, Edit2, Shield, Settings, X, Save } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { PROJECTS } from "../constants";

export default function AdminTools() {
  const [users, setUsers] = useState<IManagedUser[]>([]);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<IManagedUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "manager" as UserRole,
    projectOrDept: PROJECTS[0]
  });

  const sheetsUrl = (() => {
    const url = (import.meta as any).env?.VITE_SHEETS_API_URL;
    if (!url || String(url) === "undefined" || String(url).trim() === "") return null;
    return url;
  })();

  const fetchUsers = async () => {
    if (!sheetsUrl) return;
    setError(null);
    try {
      const resp = await fetch(`${sheetsUrl}?action=getUsers`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data.status === "success") {
        const normalized = data.users.map((u: any) => ({
          id: u.ID || u.id || "",
          email: u.Email || u.email || "",
          name: u.Name || u.name || "",
          role: (u.Role || u.role || "employee").toLowerCase().trim() as any,
          projectOrDept: u.Project_Dept || u.projectOrDept || u.Project || ""
        }));
        setUsers(normalized);
        setError(null);
      }
    } catch (err: any) {
      console.warn("Stakeholder sync sync failed:", err.message);
      const isCors = err instanceof TypeError || (err.message && err.message.includes("fetch")) || (err.message && err.message.includes("CORS"));
      setError(isCors 
        ? "Access Restricted (CORS): Connection to external stakeholder database failed. Some management features may use offline data."
        : `Load Failed: ${err.message || "Network Error"}`
      );
    }
  };

  useEffect(() => {
    if (sheetsUrl) {
      fetchUsers();
    } else {
      try {
        const saved = localStorage.getItem("managed_users");
        if (saved && saved !== "undefined") {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setUsers(parsed);
        }
      } catch (e) {
        console.error("Local users load failed", e);
      }
    }
  }, []);

  const saveToBackend = async (user: IManagedUser, isDelete: boolean = false) => {
    if (!sheetsUrl) return;
    try {
      await fetch(sheetsUrl, {
        method: "POST",
        mode: "no-cors",
        body: JSON.stringify({
          action: isDelete ? "deleteUser" : "upsertUser",
          user
        })
      });
      // Small delay then refresh
      setTimeout(fetchUsers, 1000);
    } catch (err) {
      console.error("Failed to sync user", err);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: IManagedUser = editingUser 
      ? { ...editingUser, ...formData }
      : { id: `USR-${Math.floor(Math.random() * 90000)}`, ...formData, createdAt: new Date().toISOString() };
    
    if (sheetsUrl) {
      await saveToBackend(payload);
    } else {
      const updated = editingUser 
        ? users.map(u => u.id === editingUser.id ? payload : u)
        : [payload, ...users];
      setUsers(updated);
      localStorage.setItem("managed_users", JSON.stringify(updated));
    }
    closeModal();
  };

  const deleteUser = async (id: string) => {
    if (window.confirm && window.confirm("Are you sure you want to remove this user from system routing?")) {
      if (sheetsUrl) {
        await saveToBackend({ id } as any, true);
      } else {
        const updated = users.filter(u => u.id !== id);
        setUsers(updated);
        localStorage.setItem("managed_users", JSON.stringify(updated));
      }
    }
  };

  const openModal = (user: IManagedUser | null = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({ name: user.name, email: user.email, role: user.role, projectOrDept: user.projectOrDept });
    } else {
      setEditingUser(null);
      setFormData({ name: "", email: "", role: "manager", projectOrDept: PROJECTS[0] });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const filtered = (users || []).filter(u => 
    (u?.name || "").toLowerCase().includes(search.toLowerCase()) || 
    (u?.email || "").toLowerCase().includes(search.toLowerCase()) ||
    (u?.projectOrDept || "").toLowerCase().includes(search.toLowerCase())
  );

  const getRoleBadge = (roleStr: string) => {
    const role = (roleStr || "").toLowerCase();
    let style = "bg-slate-50 text-slate-600 border-slate-100";
    
    if (role.includes("admin")) style = "bg-red-50 text-red-600 border-red-100";
    else if (role.includes("it") || role.includes("sys") || role.includes("tech")) style = "bg-purple-50 text-purple-600 border-purple-100";
    else if (role.includes("procure") || role.includes("purchas")) style = "bg-amber-50 text-amber-600 border-amber-100";
    else if (role.includes("manager")) style = "bg-blue-50 text-blue-600 border-blue-100";

    return <span className={cn("text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border", style)}>{roleStr}</span>;
  };

  return (
    <div className="space-y-6" id="admin-tools-root">
      {/* Header Panel */}
      <div className="bg-white border border-border rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-text-main flex items-center gap-2 uppercase tracking-tight">
            <Settings className="w-4 h-4 text-primary" /> Admin Tools & User Management
          </h2>
          <p className="text-[11px] text-text-sec mt-1 uppercase font-bold tracking-widest opacity-60">Manage project stakeholders & department emails for automatic routing</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-sec" />
            <input 
              type="text" 
              placeholder="Search users or projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-bg border border-border rounded-lg text-xs focus:border-primary outline-none transition-all w-full md:w-64 font-semibold"
            />
          </div>
          <button 
            onClick={() => openModal()}
            className="bg-primary text-white px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add Stakeholder
          </button>
        </div>
      </div>

      {/* Grid structure based on Recipe 1: Technical Dashboard */}
      <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
        <div className="grid grid-cols-[1fr,1.2fr,1fr,1fr,80px] px-6 py-3 bg-bg border-b border-border">
          <span className="text-[10px] uppercase font-bold text-text-sec tracking-widest">Name / Contact</span>
          <span className="text-[10px] uppercase font-bold text-text-sec tracking-widest">Responsibility / Project</span>
          <span className="text-[10px] uppercase font-bold text-text-sec tracking-widest text-center">Role</span>
          <span className="text-[10px] uppercase font-bold text-text-sec tracking-widest">ID</span>
          <span className="text-[10px] uppercase font-bold text-text-sec tracking-widest text-right">Actions</span>
        </div>

        <div className="divide-y divide-border">
          <AnimatePresence>
            {error ? (
              <div className="py-20 text-center px-4">
                <Shield className="w-12 h-12 text-rose-100 mx-auto mb-3" />
                <p className="text-rose-600 text-sm font-bold tracking-tight uppercase">{error}</p>
                <button 
                  onClick={fetchUsers}
                  className="mt-4 px-6 py-2 bg-slate-100 text-[10px] font-bold uppercase tracking-widest text-text-sec hover:bg-slate-200 rounded-lg transition-all"
                >
                  Retry Connection
                </button>
              </div>
            ) : filtered.map((user) => (
              <motion.div 
                key={user.id} 
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-[1fr,1.2fr,1fr,1fr,80px] px-6 py-4 items-center hover:bg-slate-50/50 transition-colors group"
              >
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-text-main group-hover:text-primary transition-colors">{user.name}</span>
                  <span className="text-[10px] text-text-sec flex items-center gap-1"><Mail className="w-2.5 h-2.5" /> {user.email}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Briefcase className="w-3 h-3 text-slate-300" />
                  <span className="text-[11px] font-bold text-text-main truncate max-w-[200px]">{user.projectOrDept}</span>
                </div>

                <div className="flex justify-center">
                  {getRoleBadge(user.role)}
                </div>

                <span className="text-[11px] font-mono font-bold text-text-sec">{user.id}</span>

                <div className="flex items-center justify-end gap-1">
                  <button 
                    onClick={() => openModal(user)}
                    className="p-1.5 hover:bg-white border border-transparent hover:border-border rounded shadow-sm transition-all text-blue-500"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => deleteUser(user.id)}
                    className="p-1.5 hover:bg-red-50 border border-transparent hover:border-red-100 rounded shadow-sm transition-all text-red-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="py-20 text-center">
              <Shield className="w-12 h-12 text-bg mx-auto mb-3" />
              <p className="text-text-sec text-sm font-semibold tracking-tight">No managed stakeholders found.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal Form */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-xl shadow-2xl border border-border w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-border bg-bg/50 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-text-main uppercase tracking-tight">{editingUser ? "Edit Stakeholder" : "Add New Stakeholder"}</h3>
                  <p className="text-[10px] font-bold text-text-sec opacity-60 tracking-widest uppercase">System Notification & Approval Mapping</p>
                </div>
                <button onClick={closeModal} className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-border transition-all">
                  <X className="w-4 h-4 text-text-sec" />
                </button>
              </div>

              <form onSubmit={handleCreateOrUpdate} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-sec uppercase ml-1">Full Name</label>
                    <input 
                      required
                      type="text" 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full px-3 py-2.5 bg-bg border border-border rounded-lg text-xs font-semibold focus:border-primary outline-none"
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-text-sec uppercase ml-1">Email Address</label>
                    <input 
                      required
                      type="email" 
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full px-3 py-2.5 bg-bg border border-border rounded-lg text-xs font-semibold focus:border-primary outline-none"
                      placeholder="e.g. j.doe@company.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-text-sec uppercase ml-1">Assign System Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["manager", "it", "procurement"] as const).map(role => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setFormData({...formData, role})}
                        className={cn(
                          "py-2 rounded-lg text-[11px] font-bold border transition-all uppercase tracking-tight",
                          formData.role === role ? "bg-primary text-white border-primary" : "bg-bg text-text-sec border-border hover:border-primary/50"
                        )}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-text-sec uppercase ml-1">
                    {formData.role === "manager" ? "Project / Site Responsibility" : "Department"}
                  </label>
                  <select
                    value={formData.projectOrDept}
                    onChange={(e) => setFormData({...formData, projectOrDept: e.target.value})}
                    className="w-full px-3 py-2.5 bg-bg border border-border rounded-lg text-xs font-bold focus:border-primary outline-none"
                  >
                    {PROJECTS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={closeModal}
                    className="flex-1 py-3 text-xs font-bold uppercase text-text-sec border border-border rounded-lg hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-primary text-white rounded-lg text-xs font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 flex items-center justify-center gap-2 uppercase tracking-wide"
                  >
                    <Save className="w-4 h-4" /> {editingUser ? "Save Changes" : "Create Account"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
