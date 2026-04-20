import React, { useState } from "react";
import { IManagedUser, ITicket, TicketPriority, TicketStatus, IProjectManager } from "../types";
import TicketCard from "./TicketCard";
import EmptyState from "./EmptyState";
import { Search, Filter, LayoutGrid, List as ListIcon, Calendar, Briefcase, X, ShieldAlert, Inbox } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { PROJECTS } from "../constants";

interface AdminDashboardProps {
  tickets: ITicket[];
  currentUser: IManagedUser;
  onUpdateStatus: (id: string, status: TicketStatus) => void;
  onUpdatePriority: (id: string, priority: TicketPriority) => void;
  onReviewTicket: (ticket: ITicket) => void;
  projectManagers: IProjectManager[];
}

export default function AdminDashboard({ tickets, currentUser, onUpdateStatus, onUpdatePriority, onReviewTicket, projectManagers }: AdminDashboardProps) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<TicketStatus | "All">("All");
  const [filterProject, setFilterProject] = useState<string>("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [viewType, setViewType] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  const role = (currentUser.role || "").toLowerCase();
  const isGlobalAdmin = role.includes("admin") || role.includes("it") || role.includes("sys");
  const isProcurement = role.includes("procure") || role.includes("purchas");
  const isManager = role.includes("manager");

  // Derive project list dynamically
  const availableProjects = Array.from(new Set((projectManagers || []).map(m => m.project))).sort();

  const filteredTickets = tickets
    .filter(t => {
      // Role-Based Filtering
      if (isGlobalAdmin) return true;
      
      if (isManager) {
        // Managers see tickets for their project
        return t.projectCC === currentUser.projectOrDept;
      }
      
      if (isProcurement) {
        // Procurement starts seeing tickets once they are ready for purchase
        return t.status === "Pending Procurement" || t.status === "In-Progress" || t.status === "Completed";
      }
      
      // Employees see only their own
      return t.requesterEmail === currentUser.email;
    })
    .filter(t => filterStatus === "All" || t.status === filterStatus)
    .filter(t => {
      if (filterProject === "All") return true;
      return t.projectCC === filterProject;
    })
    .filter(t => {
      if (!dateFrom) return true;
      return new Date(t.createdAt) >= new Date(dateFrom);
    })
    .filter(t => {
      if (!dateTo) return true;
      const tDate = new Date(t.createdAt);
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59);
      return tDate <= toDate;
    })
    .filter(t => 
      (t.title?.toLowerCase() || "").includes(search.toLowerCase()) || 
      (t.requesterName?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (t.id?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (t.employeeId?.toLowerCase() || "").includes(search.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const resetFilters = () => {
    setSearch("");
    setFilterStatus("All");
    setFilterProject("All");
    setDateFrom("");
    setDateTo("");
  };

  const activeFilterCount = [
    filterProject !== "All",
    dateFrom !== "",
    dateTo !== ""
  ].filter(Boolean).length;

  return (
    <div className="space-y-4" id="admin-dashboard-root">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-white border border-border rounded-lg shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-text-main uppercase tracking-tight">
                {isManager ? "Project Portal" : "Admin Dashboard"}
              </h2>
              <span className="text-[9px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded uppercase">{currentUser.role}</span>
            </div>
            <p className="text-[10px] text-text-sec uppercase font-bold tracking-widest opacity-60">
              {isManager ? `Monitoring: ${currentUser.projectOrDept}` : "Enterprise IT Asset Management"}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-sec" />
              <input
                type="text"
                placeholder="Search ID, Name or Title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 bg-bg border border-border rounded-[4px] text-[12px] focus:border-primary outline-none transition-all w-full md:w-64 font-semibold"
              />
            </div>
            
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                "p-2 border rounded-[4px] transition-all relative",
                showFilters || activeFilterCount > 0 
                  ? "bg-primary/5 border-primary/30 text-primary" 
                  : "bg-white border-border text-text-sec hover:border-slate-300"
              )}
            >
              <Filter className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white text-[9px] flex items-center justify-center rounded-full font-bold shadow-sm">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="flex bg-bg border border-border rounded-[4px] p-0.5">
              <button 
                onClick={() => setViewType("grid")}
                className={cn("p-1.5 rounded-[2px] transition-all", viewType === "grid" ? "bg-white shadow-sm text-primary" : "text-text-sec hover:text-text-main")}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewType("list")}
                className={cn("p-1.5 rounded-[2px] transition-all", viewType === "list" ? "bg-white shadow-sm text-primary" : "text-text-sec hover:text-text-main")}
              >
                <ListIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Filters Bar */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 bg-white border border-border rounded-lg shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4"
            >
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-text-sec tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-3 h-3" /> Project / Site
                </label>
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="w-full bg-bg border border-border rounded-[4px] px-2.5 py-1.5 text-[12px] outline-none focus:border-primary font-semibold"
                >
                  <option value="All">All Projects</option>
                  {availableProjects.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-text-sec tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" /> Date From
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full bg-bg border border-border rounded-[4px] px-2.5 py-1.5 text-[12px] outline-none focus:border-primary font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-text-sec tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" /> Date To
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full bg-bg border border-border rounded-[4px] px-2.5 py-1.5 text-[12px] outline-none focus:border-primary font-semibold"
                />
              </div>

              <div className="flex items-end pb-0.5">
                <button
                  onClick={resetFilters}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-slate-50 border border-slate-200 text-text-sec hover:bg-slate-100 rounded-[4px] text-[11px] font-bold transition-all uppercase tracking-wide"
                >
                  <X className="w-3.5 h-3.5" /> Clear All
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide py-2">
        {(["All", "Pending Manager Approval", "Pending IT Technical Review", "Pending Procurement", "In-Progress", "Completed", "Rejected by Manager", "Rejected by IT"] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status as any)}
            className={cn(
              "px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all border shrink-0",
              filterStatus === status
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white text-text-sec border-border hover:border-slate-300"
            )}
          >
            {status} ({status === "All" ? tickets.length : tickets.filter(t => t.status === status).length})
          </button>
        ))}
      </div>

      <div className={cn(
        "grid gap-4",
        viewType === "grid" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
      )}>
        <AnimatePresence mode="popLayout">
          {filteredTickets.map((ticket) => (
            <div key={ticket.id} className={cn(viewType === "list" && "w-full")}>
              <TicketCard
                ticket={ticket}
                onUpdateStatus={onUpdateStatus}
                onUpdatePriority={onUpdatePriority}
                onReview={() => onReviewTicket(ticket)}
                isListView={viewType === "list"}
              />
            </div>
          ))}
        </AnimatePresence>
      </div>

      {filteredTickets.length === 0 && (
        <EmptyState 
          icon={search || filterStatus !== "All" || filterProject !== "All" ? Filter : Inbox}
          title={search || filterStatus !== "All" || filterProject !== "All" ? "No matches found" : "No tickets yet"}
          description={search || filterStatus !== "All" || filterProject !== "All" 
            ? "We couldn't find any tickets matching your current search or filter criteria."
            : "There are currently no active tickets in this queue. New requests will appear here as they are submitted."
          }
          action={
            (search || filterStatus !== "All" || filterProject !== "All") && (
              <button 
                onClick={resetFilters}
                className="px-6 py-2 bg-slate-100 text-[10px] font-bold uppercase tracking-widest text-text-sec hover:bg-slate-200 rounded-lg transition-all"
              >
                Reset all filters
              </button>
            )
          }
        />
      )}
    </div>
  );
}

