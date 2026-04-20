import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  CheckCircle, XCircle, FileText, User, 
  Clock, Shield, AlertCircle, Send, 
  ChevronRight, ArrowLeft, History,
  Edit3
} from "lucide-react";
import { ITicket, TicketStatus, IManagedUser, IRequisitionItem } from "../types";
import { cn } from "@/src/lib/utils";
import SignaturePad from "./SignaturePad";

interface TicketReviewViewProps {
  ticket: ITicket;
  currentUser: IManagedUser | null;
  onUpdate: (updatedTicket: ITicket) => void;
  onBack: () => void;
}

export default function TicketReviewView({ ticket, currentUser, onUpdate, onBack }: TicketReviewViewProps) {
  const [activeTab, setActiveTab] = useState<"details" | "history">("details");
  const [comment, setComment] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editedItems, setEditedItems] = useState<IRequisitionItem[]>([...ticket.items]);
  const [signature, setSignature] = useState<string | undefined>();
  const [actionLoading, setActionLoading] = useState(false);

  const canApprove = () => {
    if (!currentUser) return false;
    const role = currentUser.role.toLowerCase();
    
    // PM Approval phase
    if (ticket.status === "Pending Manager Approval") {
      return role.includes("manager") || role === "admin" || currentUser.email === ticket.managerEmail;
    }
    
    // IT Review phase
    if (ticket.status === "Pending IT Technical Review") {
      return role === "it" || role === "admin";
    }

    return false;
  };

  const handleAction = async (action: "approve" | "reject") => {
    if (!signature && action === "approve") {
      alert("Signature is required to approve this request.");
      return;
    }

    setActionLoading(true);
    
    let newStatus: TicketStatus = ticket.status;
    let nextStepEmail = "";
    let nextStepPerson = "";
    let emailSubject = "";
    let emailBody = "";

    if (ticket.status === "Pending Manager Approval") {
      if (action === "approve") {
        newStatus = "Pending IT Technical Review";
        nextStepEmail = "it_support@company.com"; // Placeholder - usually a fixed IT dept email
        nextStepPerson = "IT Department";
        emailSubject = `Manager Approved: ${ticket.title} (${ticket.id})`;
        emailBody = `Manager ${currentUser?.name} has approved the request. %0D%0A%0D%0AIt is now pending IT Technical Review.%0D%0A%0D%0ALink: ${window.location.origin}?ticketId=${ticket.id}`;
      } else {
        newStatus = "Rejected by Manager";
        nextStepEmail = ticket.requesterEmail;
        nextStepPerson = ticket.requesterName;
        emailSubject = `REJECTED: ${ticket.title} (${ticket.id})`;
        emailBody = `Manager ${currentUser?.name} has rejected your IT request.%0D%0A%0D%0AReason: ${comment || "No specific reason provided."}`;
      }
    } else if (ticket.status === "Pending IT Technical Review") {
      if (action === "approve") {
        newStatus = "Pending Procurement";
        nextStepEmail = "procurement@company.com";
        nextStepPerson = "Procurement Division";
        emailSubject = `IT Verified: ${ticket.title} (${ticket.id})`;
        emailBody = `The IT Department has verified the specifications for ${ticket.requesterName}'s request and approved it for procurement.%0D%0A%0D%0ALink: ${window.location.origin}?ticketId=${ticket.id}`;
      } else {
        newStatus = "Rejected by IT";
        nextStepEmail = ticket.requesterEmail;
        nextStepPerson = ticket.requesterName;
        emailSubject = `IT REJECTION: ${ticket.title} (${ticket.id})`;
        emailBody = `The IT Department has rejected your request.%0D%0A%0D%0AReason: ${comment || "No specific reason provided."}`;
      }
    }

    const updatedTicket: ITicket = {
      ...ticket,
      status: newStatus,
      items: editedItems,
      updatedAt: new Date().toISOString(),
      signatures: {
        ...ticket.signatures,
        manager: ticket.status === "Pending Manager Approval" && action === "approve" ? signature : ticket.signatures.manager,
        itApprover: ticket.status === "Pending IT Technical Review" && action === "approve" ? signature : ticket.signatures.itApprover,
      },
      history: [
        ...ticket.history,
        {
          id: Math.random().toString(36).substring(7),
          status: newStatus,
          user: currentUser?.name || "System",
          timestamp: new Date().toISOString(),
          comment: comment || (action === "approve" ? "Approved" : "Rejected")
        }
      ]
    };

    onUpdate(updatedTicket);

    // Trigger Email
    if (nextStepEmail) {
      window.location.href = `mailto:${nextStepEmail}?subject=${encodeURIComponent(emailSubject)}&body=${emailBody}`;
    }

    setActionLoading(false);
  };

  const updateItemSpecs = (id: string, specs: string) => {
    setEditedItems(editedItems.map(item => item.id === id ? { ...item, itSpecs: specs } : item));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-text-sec hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to list
        </button>
        <div className="flex items-center gap-3">
          <span className={cn(
            "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
            ticket.status.includes("Pending") ? "bg-amber-50 border-amber-200 text-amber-600" :
            ticket.status.includes("Rejected") ? "bg-rose-50 border-rose-200 text-rose-600" :
            "bg-emerald-50 border-emerald-200 text-emerald-600"
          )}>
            {ticket.status}
          </span>
          <span className="text-[10px] font-bold text-text-sec uppercase">{ticket.id}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <h1 className="text-lg font-bold text-text-main">{ticket.title}</h1>
              </div>
              <div className="flex gap-2">
                {activeTab === "details" ? (
                  <button onClick={() => setActiveTab("history")} className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-bold text-text-sec hover:bg-white rounded-md transition-all">
                    <History className="w-3.5 h-3.5" />
                    Audit Logs
                  </button>
                ) : (
                  <button onClick={() => setActiveTab("details")} className="flex items-center gap-2 px-3 py-1.5 text-[11px] font-bold text-text-sec hover:bg-white rounded-md transition-all">
                    <FileText className="w-3.5 h-3.5" />
                    Details
                  </button>
                )}
              </div>
            </div>

            <div className="p-8">
              {activeTab === "history" ? (
                <div className="space-y-6">
                  {ticket.history.map((log, idx) => (
                    <div key={log.id} className="relative pl-6 border-l-2 border-slate-100 last:border-0 pb-6">
                      <div className="absolute top-0 -left-[9px] w-4 h-4 rounded-full bg-white border-2 border-primary" />
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-text-main uppercase tracking-tight">{log.status}</span>
                          <span className="text-[10px] text-text-sec">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="text-[10px] font-bold text-primary uppercase">{log.user}</p>
                        {log.comment && <p className="text-[12px] text-text-sec italic bg-slate-50 p-2 rounded mt-2">"{log.comment}"</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    <div className="space-y-1">
                      <p className="text-[9px] font-bold uppercase text-text-sec tracking-widest">Requester</p>
                      <p className="text-[13px] font-bold text-text-main">{ticket.requesterName}</p>
                      <p className="text-[11px] text-text-sec">{ticket.jobTitle}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-bold uppercase text-text-sec tracking-widest">Project / CC</p>
                      <p className="text-[13px] font-bold text-text-main">{ticket.projectCC}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-bold uppercase text-text-sec tracking-widest">Approval Manager</p>
                      <p className="text-[13px] font-bold text-text-main">{ticket.managerName}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[9px] font-bold uppercase text-text-sec tracking-widest">Description</p>
                    <p className="text-[13px] text-text-main leading-relaxed whitespace-pre-wrap p-4 bg-slate-50 border border-border rounded-lg">
                      {ticket.description}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <p className="text-[10px] font-bold uppercase text-text-sec tracking-widest">Line Items</p>
                      {ticket.status === "Pending IT Technical Review" && !isEditing && currentUser?.role === "it" && (
                        <button 
                          onClick={() => setIsEditing(true)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary text-[10px] font-bold rounded hover:bg-primary/20 transition-all uppercase"
                        >
                          <Edit3 className="w-3 h-3" />
                          Add IT Specs
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-3">
                      {editedItems.map((item) => (
                        <div key={item.id} className="p-4 bg-white border border-border rounded-xl shadow-sm space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded flex items-center justify-center bg-slate-100 text-[10px] font-bold text-text-sec">{item.quantity}x</span>
                              <p className="text-[13px] font-bold text-text-main">{item.name}</p>
                            </div>
                            <span className="px-2 py-0.5 bg-slate-100 text-[9px] font-bold uppercase rounded border border-slate-200">{item.category}</span>
                          </div>
                          
                          {(isEditing || item.itSpecs) && (
                            <div className="pt-2 border-t border-slate-100">
                              <label className="text-[9px] font-black uppercase text-text-sec tracking-widest mb-1 block">IT/Technical Specifications</label>
                              {isEditing ? (
                                <textarea 
                                  className="w-full p-2 text-[12px] border border-border rounded outline-none focus:border-primary bg-slate-50"
                                  placeholder="Specify model, RAM, Storage, etc..."
                                  value={item.itSpecs || ""}
                                  onChange={(e) => updateItemSpecs(item.id, e.target.value)}
                                />
                              ) : (
                                <p className="text-[12px] text-primary font-medium bg-blue-50/50 p-2 rounded italic border border-blue-100">
                                  {item.itSpecs || "No technical specs provided yet."}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Actions & Signatures */}
        <div className="space-y-6">
          {/* Signatures Panel */}
          <div className="bg-white rounded-xl border border-border shadow-sm p-6 space-y-6">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-main flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Authorization Status
            </h2>

            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[9px] font-bold uppercase text-text-sec">Employee Signature</p>
                {ticket.signatures.employee ? (
                  <div className="p-2 border border-border rounded-lg grayscale opacity-50 bg-slate-50">
                    <img src={ticket.signatures.employee} alt="Employee Signature" className="h-16 mx-auto object-contain" />
                    <p className="text-center text-[8px] font-bold text-text-sec mt-1">{ticket.requesterName}</p>
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-border rounded-lg text-center text-[10px] text-text-sec italic font-medium">Missing signature</div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[9px] font-bold uppercase text-text-sec">Manager Approval</p>
                {ticket.signatures.manager ? (
                  <div className="p-2 border border-border rounded-lg bg-emerald-50/30">
                    <img src={ticket.signatures.manager} alt="Manager Signature" className="h-16 mx-auto object-contain" />
                    <p className="text-center text-[8px] font-bold text-emerald-600 mt-1">APPROVED BY {ticket.managerName}</p>
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-border rounded-lg text-center text-[10px] text-text-sec italic font-medium">Awaiting Manager Signature</div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[9px] font-bold uppercase text-text-sec">IT Verification</p>
                {ticket.signatures.itApprover ? (
                  <div className="p-2 border border-border rounded-lg bg-blue-50/30 border-blue-200">
                    <img src={ticket.signatures.itApprover} alt="IT Signature" className="h-16 mx-auto object-contain" />
                    <p className="text-center text-[8px] font-bold text-primary mt-1">IT VERIFIED</p>
                  </div>
                ) : (
                  <div className="p-4 border border-dashed border-border rounded-lg text-center text-[10px] text-text-sec italic font-medium">Awaiting IT Verification</div>
                )}
              </div>
            </div>
          </div>

          {/* Action Box */}
          {canApprove() && (
            <div className="bg-white rounded-xl border-2 border-primary/20 shadow-xl shadow-primary/5 p-6 space-y-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-3">
                <AlertCircle className="w-5 h-5 text-primary/20" />
              </div>
              
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-text-main">Your Approval Action</h2>
              
              <div className="space-y-4">
                <SignaturePad 
                  label="Place Your Signature"
                  value={signature}
                  onSave={setSignature}
                  onClear={() => setSignature(undefined)}
                />

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-text-sec block tracking-wider">Comments / Reason</label>
                  <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full p-3 text-[12px] bg-slate-50 border border-border rounded-lg outline-none focus:border-primary resize-none h-24"
                    placeholder="Provide justification or rejection reason..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border">
                  <button 
                    disabled={actionLoading}
                    onClick={() => handleAction("reject")}
                    className="flex items-center justify-center gap-2 py-3 bg-white border border-rose-200 text-rose-500 text-[11px] font-bold uppercase tracking-wider rounded-lg hover:bg-rose-50 transition-all font-black"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                  <button 
                    disabled={actionLoading || !signature}
                    onClick={() => handleAction("approve")}
                    className={cn(
                      "flex items-center justify-center gap-2 py-3 bg-primary text-white text-[11px] font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-primary/20 hover:bg-primary-hover transition-all font-black",
                      (!signature || actionLoading) && "opacity-50 grayscale"
                    )}
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
