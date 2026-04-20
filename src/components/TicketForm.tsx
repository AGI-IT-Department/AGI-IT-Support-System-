import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, Image as ImageIcon, X, Monitor, HelpCircle, 
  FileText as FileTextIcon, LayoutList, Plus, 
  Search, Trash2, FileCheck, UploadCloud, ChevronDown, Check,
  Settings as SettingsIcon
} from "lucide-react";
import { cn } from "../lib/utils";
import { IManagedUser, RequestType, ITicket, IRequisitionItem, IProjectManager } from "../types";
import { PROJECTS, CATEGORIZED_ITEMS, PROJECT_MANAGERS } from "../constants";

import SignaturePad from "./SignaturePad";
import EmptyState from "./EmptyState";

interface TicketFormProps {
  onSubmit: (data: Partial<ITicket>) => void;
  isSubmitting?: boolean;
  currentUser: IManagedUser | null;
  managedUsers: IManagedUser[];
  projectManagers: IProjectManager[];
}

// Searchable Select Component
const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label 
}: { 
  options: string[], 
  value: string, 
  onChange: (val: string) => void,
  placeholder: string,
  label: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()));
  const showAdd = search && !options.some(o => o.toLowerCase() === search.toLowerCase());

  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block tracking-wider">{label}</label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-white border border-border rounded-[4px] text-[13px] flex items-center justify-between cursor-pointer hover:border-primary/50 transition-all"
      >
        <span className={cn(value ? "text-text-main" : "text-slate-400 font-medium italic")}>
          {value || placeholder}
        </span>
        <ChevronDown className={cn("w-4 h-4 text-text-sec transition-transform", isOpen && "rotate-180")} />
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-xl overflow-hidden"
          >
            <div className="p-2 border-b border-slate-100 bg-slate-50/50">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-sec" />
                <input 
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 text-[12px] outline-none bg-white border border-border rounded-md focus:border-primary"
                  placeholder="Search..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onClick={e => e.stopPropagation()}
                />
              </div>
            </div>
            <div className="max-h-[200px] overflow-y-auto p-1 custom-scrollbar">
              {filtered.map(opt => (
                <div 
                  key={opt}
                  onClick={() => { onChange(opt); setIsOpen(false); setSearch(""); }}
                  className="px-3 py-2 text-[12px] hover:bg-slate-50 rounded-md cursor-pointer flex items-center justify-between group"
                >
                  <span className="font-medium">{opt}</span>
                  {value === opt && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
              ))}
              {showAdd && (
                <div 
                  onClick={() => { onChange(search); setIsOpen(false); setSearch(""); }}
                  className="px-3 py-2 text-[12px] text-primary hover:bg-primary/5 rounded-md cursor-pointer flex items-center gap-2 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add "{search}"</span>
                </div>
              )}
              {filtered.length === 0 && !showAdd && (
                <div className="px-3 py-4 text-[11px] text-text-sec text-center font-medium italic">
                  No results found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function TicketForm({ onSubmit, isSubmitting, currentUser, managedUsers, projectManagers }: TicketFormProps) {
  const [step, setStep] = useState<"type" | "details">("type");
  const [type, setType] = useState<RequestType>("Technical Support");
  
  // Requisition Logic
  const [items, setItems] = useState<IRequisitionItem[]>([]);
  const [showItemForm, setShowItemForm] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState<IRequisitionItem["category"]>("Hardware");

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectCC, setProjectCC] = useState("");
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  // Job & Employee Info
  const [jobTitle, setJobTitle] = useState("");
  const [employeeId, setEmployeeId] = useState("");

  // Workflow
  const [employeeSignature, setEmployeeSignature] = useState<string | undefined>();

  // Attachment
  const [attachment, setAttachment] = useState<{ url: string; type: "image" | "pdf"; name: string } | null>(null);

  // Initialize from user profile and re-resolve when manager data arrives
  React.useEffect(() => {
    if (currentUser) {
      setEmployeeId(currentUser.id || "");
      setJobTitle(currentUser.jobTitle || currentUser.role || "");
      if (currentUser.projectOrDept) {
        handleProjectChange(currentUser.projectOrDept);
      }
    }
  }, [currentUser, projectManagers]);

  // Handle Project Change - Auto resolve manager from sheet records
  const handleProjectChange = (project: string) => {
    setProjectCC(project);
    const searchProj = (project || "").toLowerCase().trim();
    
    // 1. Try to find in the explicit Project_Managers list (primary)
    const explicitMgr = (projectManagers || []).find(m => 
      (m.project || "").toLowerCase().trim() === searchProj
    );
    
    if (explicitMgr) {
      setManagerName(explicitMgr.managerName);
      setManagerEmail(explicitMgr.managerEmail);
      return;
    }

    // 2. Fallback: Search in managed users with keyword check
    const dynamicMgr = (managedUsers || []).find(u => 
      (u.role || "").toLowerCase().includes("manager") && 
      (u.projectOrDept || "").toLowerCase().trim() === searchProj
    );

    if (dynamicMgr) {
      setManagerName(dynamicMgr.name);
      setManagerEmail(dynamicMgr.email);
    } else {
      // 3. Last fallback: Static constants
      const staticMgr = PROJECT_MANAGERS[project];
      if (staticMgr) {
        setManagerName(staticMgr.name);
        setManagerEmail(staticMgr.email);
      } else {
        setManagerName("");
        setManagerEmail("");
      }
    }
  };

  const addItem = () => {
    if (!newItemName) return;
    const item: IRequisitionItem = {
      id: Math.random().toString(36).substring(7),
      name: newItemName,
      category: newItemCategory,
      quantity: 1
    };
    setItems([...items, item]);
    setNewItemName("");
    setShowItemForm(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const type: "image" | "pdf" = file.type.includes("pdf") ? "pdf" : "image";
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachment({
          url: reader.result as string,
          type: type,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Explicit Validation Feedback
    if (!employeeSignature) {
      alert("Please provide your signature in the box below before submitting.");
      return;
    }
    
    if (type === "IT Requisition" && items.length === 0) {
      alert("Please add at least one item (Hardware, Software, etc.) to your requisition list before submitting.");
      return;
    }

    if (!title || !description || !projectCC) {
      alert("Please ensure all required fields (Project, Title, Description) are filled.");
      return;
    }

    const ticketId = `REQ-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    
    try {
      await onSubmit({
        id: ticketId,
        type,
        title,
        description,
        projectCC,
        managerName,
        managerEmail,
        jobTitle,
        employeeId,
        items,
        attachmentUrl: attachment?.url,
        attachmentType: attachment?.type,
        attachmentName: attachment?.name,
        status: "Pending Manager Approval",
        priority: "Medium",
        signatures: {
          employee: employeeSignature
        },
        history: [{
          id: Math.random().toString(36).substring(7),
          status: "Pending Manager Approval",
          user: currentUser?.name || "Employee",
          timestamp: new Date().toISOString(),
          comment: "Request initiated and signed by employee."
        }]
      });

      // Auto-open Email to Manager
      const appUrl = window.location.origin;
      const approvalLink = `${appUrl}?ticketId=${ticketId}`;
      
      const mailSubject = `Approval Required: ${title} (${ticketId})`;
      const mailBody = `Hello ${managerName},%0D%0A%0D%0AA new IT request has been submitted by ${currentUser?.name}.%0D%0A%0D%0ADetails:%0D%0A- Request ID: ${ticketId}%0D%0A- Title: ${title}%0D%0A- Project: ${projectCC}%0D%0A%0D%0APlease review, sign, and approve/reject the request at the link below:%0D%0A${approvalLink}%0D%0A%0D%0AThis is an automated notification from the IT Requisition System.`;
      
      // Delay mailto slightly to ensure the fetch call finishes
      setTimeout(() => {
        window.location.href = `mailto:${managerEmail}?subject=${encodeURIComponent(mailSubject)}&body=${mailBody}`;
      }, 500);

      // Reset form
      setStep("type");
      setItems([]);
      setAttachment(null);
      setTitle("");
      setDescription("");
      setEmployeeSignature(undefined);

      alert("Request Registered! Opening your email client to notify your manager.");
    } catch (err) {
      console.error("Submission failed:", err);
      alert("App Error: Could not complete submission. Please check your connection.");
    }
  };

  if (step === "type") {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2 py-4">
          <h1 className="text-2xl font-bold text-text-main tracking-tight">Engineering IT Support Portal</h1>
          <p className="text-text-sec text-sm max-w-lg mx-auto leading-relaxed">
            Submit IT requisitions (Hardware/Software) or technical support tickets directly to the central IT division.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {[
            { id: "IT Requisition", icon: Monitor, color: "bg-blue-500", desc: "PCs, Laptops, Accessories & Software Licenses" },
            { id: "Technical Support", icon: HelpCircle, color: "bg-slate-700", desc: "Maintenance, Network Issues & Glitches" }
          ].map((item) => (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              key={item.id}
              onClick={() => { setType(item.id as RequestType); setStep("details"); }}
              className="p-10 bg-white border border-border rounded-xl text-left hover:border-primary shadow-sm hover:shadow-md transition-all group"
            >
              <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center mb-8", item.color)}>
                <item.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-xl text-text-main leading-none mb-3">{item.id}</h3>
              <p className="text-xs text-text-sec leading-relaxed">{item.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  // Derive project list from dynamic project managers or fallback to static list
  const availableProjects = (projectManagers || []).length > 0 
    ? Array.from(new Set((projectManagers || []).map(m => m.project)))
    : PROJECTS;

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="mb-6 flex items-center justify-between">
        <button onClick={() => setStep("type")} className="text-sm font-bold text-text-sec hover:text-primary flex items-center gap-2 transition-colors">
          <ChevronDown className="w-4 h-4 rotate-90" />
          Back to Selection
        </button>
        <div className="flex gap-2">
          <span className={cn("px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border", 
            type === "IT Requisition" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-slate-50 border-slate-200 text-slate-600"
          )}>
            {type}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="p-8 space-y-8">
          {/* Section 1: Requester Details */}
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-2 border-b border-border/50">
              <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center">
                <FileTextIcon className="w-3.5 h-3.5 text-text-sec" />
              </div>
              <h2 className="text-[12px] font-bold uppercase tracking-widest text-text-main">Employee Profile</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block">Employee ID</label>
                <input 
                  readOnly={!!currentUser}
                  required 
                  value={employeeId} 
                  onChange={e => setEmployeeId(e.target.value)} 
                  className={cn(
                    "w-full px-3 py-2 border border-border rounded-[4px] text-[13px] outline-none transition-all",
                    currentUser ? "bg-slate-50 text-slate-500 cursor-not-allowed" : "bg-white hover:border-primary/50 focus:border-primary"
                  )} 
                  placeholder="Ex: T-10293" 
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block">Full Job Title</label>
                <input 
                  readOnly={!!currentUser}
                  required 
                  value={jobTitle} 
                  onChange={e => setJobTitle(e.target.value)} 
                  className={cn(
                    "w-full px-3 py-2 border border-border rounded-[4px] text-[13px] outline-none transition-all",
                    currentUser ? "bg-slate-50 text-slate-500 cursor-not-allowed" : "bg-white hover:border-primary/50 focus:border-primary"
                  )} 
                  placeholder="Ex: Senior Structural Engineer" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
              <SearchableSelect 
                label="Request Origin (Project / Cost Center)"
                options={availableProjects}
                value={projectCC}
                onChange={handleProjectChange}
                placeholder="Search or add project..."
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block">Approval Manager</label>
                <div className="px-3 py-2 bg-slate-50 border border-border rounded-[4px] text-[13px] text-slate-500 font-semibold italic min-h-[38px] flex items-center justify-between">
                  <span>{managerName || "Select project to resolve manager"}</span>
                  {!managerName && (
                    <span className="text-[8px] px-1 bg-amber-100 text-amber-700 rounded uppercase">Awaiting Selection</span>
                  )}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block tracking-wider">Manager Email (For Notifications)</label>
                <div className="px-3 py-2 bg-slate-50 border border-border rounded-[4px] text-[13px] text-slate-500 font-semibold italic min-h-[38px] flex items-center">
                  {managerEmail || "it_notifications@falghanim.com"}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Items List (If Requisition) */}
          {type === "IT Requisition" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-blue-50 flex items-center justify-center">
                    <LayoutList className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <h2 className="text-[12px] font-bold uppercase tracking-widest text-text-main">Requested Items</h2>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowItemForm(true)}
                  className="px-3 py-1 bg-primary text-white text-[10px] font-bold uppercase tracking-wider rounded-[4px] hover:bg-primary-hover shadow-sm flex items-center gap-2"
                >
                  <Plus className="w-3 h-3" />
                  Add New Item
                </button>
              </div>

              <AnimatePresence>
                {showItemForm && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 bg-slate-50 border border-dashed border-border rounded-lg space-y-4 mb-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block">Item Type</label>
                          <select 
                            value={newItemCategory}
                            onChange={(e) => {
                              setNewItemCategory(e.target.value as any);
                              setNewItemName("");
                            }}
                            className="w-full px-3 py-2 bg-white border border-border rounded-[4px] text-[13px] outline-none"
                          >
                            <option value="Hardware">Hardware</option>
                            <option value="Software">Software</option>
                            <option value="GSM">GSM</option>
                            <option value="Accessory">Accessory</option>
                          </select>
                        </div>
                        <SearchableSelect 
                          label="Item Selection"
                          options={CATEGORIZED_ITEMS[newItemCategory] || []}
                          value={newItemName}
                          onChange={setNewItemName}
                          placeholder={`Select ${newItemCategory}...`}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowItemForm(false)} className="px-4 py-2 text-[11px] font-bold text-text-sec uppercase hover:bg-slate-100 rounded-[4px]">Cancel</button>
                        <button 
                          type="button" 
                          onClick={addItem}
                          disabled={!newItemName}
                          className="px-4 py-2 bg-primary text-white text-[11px] font-bold uppercase rounded-[4px] disabled:opacity-50"
                        >
                          Confirm Entry
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-2">
                {items.length === 0 ? (
                  <EmptyState 
                    icon={LayoutList}
                    className="py-12"
                    title="No items added"
                    description="Your requisition list is currently empty. Add hardware or software items to continue."
                    action={
                      <button 
                         type="button"
                         onClick={() => setShowItemForm(true)}
                         className="px-6 py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-lg shadow-lg shadow-primary/20 hover:scale-105 transition-all"
                      >
                        Add your first item
                      </button>
                    }
                  />
                ) : (
                  items.map((item, idx) => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={item.id} 
                      className="flex items-center justify-between p-3 bg-white border border-border rounded-lg group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-[10px] font-black text-text-sec border border-border group-hover:border-primary/30 group-hover:bg-primary/5 transition-all">
                          {idx + 1}
                        </div>
                        <div>
                          <p className="text-[13px] font-bold text-text-main leading-tight">{item.name}</p>
                          <span className="text-[9px] font-bold uppercase tracking-widest text-primary px-1.5 py-0.5 bg-primary/5 rounded border border-primary/20">
                            {item.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center bg-slate-50 rounded-md border border-border p-1">
                          <button 
                            type="button"
                            onClick={() => {
                              const newItems = [...items];
                              if (newItems[idx].quantity > 1) newItems[idx].quantity--;
                              setItems(newItems);
                            }}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white rounded transition-colors"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                          <span className="w-8 text-center text-[12px] font-bold">{item.quantity}</span>
                          <button 
                            type="button"
                            onClick={() => {
                              const newItems = [...items];
                              newItems[idx].quantity++;
                              setItems(newItems);
                            }}
                            className="w-6 h-6 flex items-center justify-center hover:bg-white rounded transition-colors"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                        <button 
                          type="button"
                          onClick={() => setItems(items.filter(i => i.id !== item.id))} 
                          className="w-8 h-8 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Section 3: Request Core Details */}
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-2 border-b border-border/50">
              <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center">
                <SettingsIcon className="w-3.5 h-3.5 text-text-sec" />
              </div>
              <h2 className="text-[12px] font-bold uppercase tracking-widest text-text-main">Ticket Description</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block">Quick Summary (Title)</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-2.5 bg-white border border-border rounded-[4px] text-[13px] outline-none hover:border-primary/50 focus:border-primary transition-all font-medium" placeholder="Ex: Need new monitor for estimation lab" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-text-sec mb-1 block tracking-wider">Detailed Description / Justification</label>
                <textarea required value={description} onChange={e => setDescription(e.target.value)} className="w-full px-4 py-3 bg-white border border-border rounded-[4px] text-[13px] outline-none hover:border-primary/50 focus:border-primary transition-all min-h-[140px] resize-none leading-relaxed" placeholder="Please provide specific details or business justification for this request..." />
              </div>
            </div>

            {/* Section 4: Validation & Signature */}
            <div className="space-y-5">
              <div className="flex items-center gap-3 pb-2 border-b border-border/50">
                <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center">
                  <FileCheck className="w-3.5 h-3.5 text-text-sec" />
                </div>
                <h2 className="text-[12px] font-bold uppercase tracking-widest text-text-main">Employee Acknowledgment</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SignaturePad 
                  label="Employee Signature"
                  value={employeeSignature}
                  onSave={setEmployeeSignature}
                  onClear={() => setEmployeeSignature(undefined)}
                />
                
                <div className="bg-slate-50 p-4 rounded-xl border border-border flex flex-col justify-center">
                  <p className="text-[11px] text-text-sec leading-relaxed italic mb-1">
                    "By signing above, I confirm that the requested items are for business use and that all information provided is accurate."
                  </p>
                  <p className="text-[10px] font-bold text-primary uppercase">
                    Dated: {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Attachment - Now Optional below signature */}
              <div className="space-y-2 pt-2">
                <label className="text-[10px] font-bold uppercase text-text-sec block tracking-wider">Supporting Documents (Optional)</label>
                {!attachment ? (
                  <label className="flex items-center gap-4 p-3 border-2 border-dashed border-slate-200 rounded-lg bg-white hover:bg-slate-50 hover:border-primary/30 transition-all cursor-pointer group">
                    <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-primary transition-colors" />
                    <div>
                      <p className="text-[11px] font-bold text-text-sec uppercase tracking-wider">Click to upload files</p>
                      <p className="text-[9px] text-slate-400 italic">Max 5MB (Image/PDF)</p>
                    </div>
                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handleFileChange} />
                  </label>
                ) : (
                  <div className="flex items-center justify-between p-3 bg-blue-50/50 border border-blue-100 rounded-lg">
                    <div className="flex items-center gap-3 text-left">
                      <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center">
                        {attachment.type === "image" ? <ImageIcon className="w-4 h-4 text-blue-500" /> : <FileCheck className="w-4 h-4 text-blue-500" />}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-text-main max-w-[120px] truncate">{attachment.name}</p>
                        <span className="text-[8px] font-black uppercase tracking-tighter text-blue-400">{attachment.type}</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => setAttachment(null)} className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50/80 border-t border-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-text-sec text-[11px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Signing will open your email client for manager notification
          </div>
          <button 
            type="submit" 
            disabled={isSubmitting}
            className={cn(
              "px-8 py-3 bg-primary text-white text-[13px] font-black uppercase tracking-widest rounded-[4px] shadow-lg shadow-primary/25 hover:bg-primary-hover active:scale-95 transition-all flex items-center gap-3",
              isSubmitting && "opacity-75 cursor-not-allowed"
            )}
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Submit {type === "IT Requisition" ? "Requisition" : "Ticket"}
                <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
