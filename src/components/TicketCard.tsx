import { ITicket } from "../types";
import { cn, formatDate } from "@/src/lib/utils";
import { motion } from "motion/react";
import { FileText, Image as ImageIcon, Briefcase, MapPin, Layers, User } from "lucide-react";

interface TicketCardProps {
  key?: string;
  ticket: ITicket;
  onUpdateStatus: (id: string, status: ITicket["status"]) => void;
  onUpdatePriority: (id: string, priority: ITicket["priority"]) => void;
  onReview?: () => void;
  isListView?: boolean;
}

export default function TicketCard({ ticket, onUpdateStatus, onUpdatePriority, onReview, isListView }: TicketCardProps) {
  const getPriorityColor = (priority: ITicket["priority"]) => {
    switch (priority) {
      case "High": return "bg-[#fde7e9] text-[#a4262c]";
      case "Medium": return "bg-[#fff4ce] text-[#8a6500]";
      case "Low": return "bg-[#dff6dd] text-[#107c10]";
    }
  };

  const getStatusColor = (status: ITicket["status"]) => {
    switch (status) {
      case "Pending Manager Approval": return "bg-amber-100 text-amber-700 border-amber-200";
      case "Pending IT Technical Review": return "bg-blue-100 text-blue-700 border-blue-200";
      case "Pending Procurement": return "bg-purple-100 text-purple-700 border-purple-200";
      case "In-Progress": return "bg-indigo-100 text-indigo-700 border-indigo-200";
      case "Completed": return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "Rejected by Manager": return "bg-red-100 text-red-700 border-red-200";
      case "Rejected by IT": return "bg-rose-100 text-rose-700 border-rose-200";
      case "Cancelled": return "bg-slate-100 text-slate-500 border-slate-200";
      default: return "bg-slate-100 text-slate-600";
    }
  };

  if (isListView) {
    return (
      <motion.div
        layout
        className="p-3 bg-white border border-border rounded-lg shadow-sm hover:shadow transition-all group flex items-center gap-4 cursor-pointer"
        onClick={onReview}
        id={`ticket-list-item-${ticket.id}`}
      >
        <div className="flex flex-col items-center gap-1 w-20 shrink-0">
          <span className={cn("text-[8px] uppercase font-bold px-2 py-0.5 rounded-full w-full text-center truncate", getPriorityColor(ticket.priority))}>
            {ticket.priority}
          </span>
          <span className="text-[9px] text-text-sec font-mono font-bold tracking-tighter">#{ticket.id?.slice(-6) || "000000"}</span>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-[13px] text-text-main truncate group-hover:text-primary transition-colors">
            {ticket.title || "Untitled Request"}
          </h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-[10px] text-text-sec font-bold truncate flex items-center gap-1">
              <User className="w-3 h-3" /> {ticket.requesterName || "Unknown"}
            </span>
            <span className="text-[10px] text-text-sec flex items-center gap-1 shrink-0">
              <MapPin className="w-3 h-3" /> {ticket.projectCC?.split(' ')[0] || "N/A"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex flex-col items-end gap-1">
            <span className="text-[9px] text-text-sec font-bold">{formatDate(ticket.createdAt)}</span>
            <span className={cn("text-[9px] font-bold px-2 py-0.5 rounded-full truncate max-w-[120px] text-center", getStatusColor(ticket.status))}>
              {ticket.status}
            </span>
          </div>
          
          <button 
            onClick={(e) => { e.stopPropagation(); onReview?.(); }}
            className="px-3 py-1 bg-primary text-white text-[10px] font-bold rounded hover:bg-primary-hover shadow-sm transition-all"
          >
            REVIEW
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      className="p-4 bg-white border border-border rounded-lg shadow-sm hover:shadow transition-all group flex flex-col h-full"
      id={`ticket-card-${ticket.id}`}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex gap-1.5 flex-wrap">
          <span className={cn("text-[9px] uppercase font-bold px-2 py-0.5 rounded-full border-none", getPriorityColor(ticket.priority))}>
            {ticket.priority}
          </span>
          <span className={cn("text-[9px] uppercase font-bold px-2 py-0.5 rounded-full border-none", getStatusColor(ticket.status))}>
            {ticket.status}
          </span>
          <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {ticket.type || "Support"}
          </span>
        </div>
        <span className="text-[10px] text-text-sec font-mono font-bold">#{ticket.id?.slice(-6) || "000000"}</span>
      </div>

      <div className="space-y-1 mb-3">
        <h3 className="font-bold text-[14px] text-text-main leading-snug group-hover:text-primary transition-colors">
          {ticket.title || "Untitled Request"}
        </h3>
        <div className="flex items-center gap-2 text-[10px] text-text-sec font-semibold">
          <MapPin className="w-3 h-3" />
          {ticket.projectCC || "N/A"}
        </div>
      </div>

      <p className="text-[11px] text-text-sec line-clamp-2 mb-4 leading-relaxed">
        {ticket.description || "No description provided."}
      </p>

      {/* Requisition Items List */}
      {ticket.items && ticket.items.length > 0 && (
        <div className="mb-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[9px] font-bold text-primary uppercase mb-1">
            <Layers className="w-3 h-3" /> Requested Items
          </div>
          <div className="bg-bg rounded-md p-2 space-y-1 border border-border/50">
            {ticket.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-[10px]">
                <span className="text-text-main font-semibold truncate max-w-[120px]">{item.name}</span>
                <span className="bg-white border border-border px-1 px-0.5 rounded font-bold text-[9px]">x{item.quantity}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attachment Preview */}
      {ticket.attachmentUrl && (
        <div className="mb-4 h-32 rounded-lg overflow-hidden border border-border aspect-video bg-bg relative group/file">
          {ticket.attachmentType === "pdf" ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 gap-2">
              <FileText className="w-8 h-8 text-red-500" />
              <span className="text-[10px] font-bold text-text-sec px-2 text-center truncate w-full">{ticket.attachmentName}</span>
            </div>
          ) : (
            <img src={ticket.attachmentUrl} alt="Attachment" className="w-full h-full object-cover" />
          )}
          <a 
            href={ticket.attachmentUrl} 
            download={ticket.attachmentName}
            className="absolute inset-0 bg-black/40 opacity-0 group-hover/file:opacity-100 transition-opacity flex items-center justify-center"
          >
            <span className="text-white text-[10px] font-bold bg-primary px-3 py-1.5 rounded-full">DOWNLOAD {ticket.attachmentType?.toUpperCase()}</span>
          </a>
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-text-main">{ticket.requesterName || "Unknown"}</span>
            <span className="text-[9px] text-text-sec uppercase font-bold tracking-tighter">{ticket.employeeId || "N/A"} • {formatDate(ticket.createdAt)}</span>
          </div>
          
          <button 
            onClick={onReview}
            className="px-4 py-2 bg-slate-50 border border-slate-200 text-primary text-[10px] font-bold rounded-lg hover:bg-primary/5 hover:border-primary/30 transition-all uppercase"
          >
            Review Workflow
          </button>
        </div>
        
        <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400">
          <span className="flex items-center gap-1"><Briefcase className="w-2.5 h-2.5" /> {ticket.projectCC?.split(' ')[0] || 'N/A'}</span>
          <span className="w-1 h-1 rounded-full bg-slate-200"></span>
          <span>{ticket.division || 'General'}</span>
        </div>
      </div>
    </motion.div>
  );
}

