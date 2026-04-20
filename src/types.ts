export type RequestType = "IT Requisition" | "Technical Support";
export type TicketCategory = "Hardware" | "Software" | "Network" | "GSM";
export type TicketPriority = "High" | "Medium" | "Low";
export type TicketStatus = 
  | "Pending Manager Approval" 
  | "Pending IT Technical Review" 
  | "Pending Procurement" 
  | "In-Progress" 
  | "Completed" 
  | "Rejected by Manager"
  | "Rejected by IT"
  | "Cancelled";

export interface ITicketHistory {
  id: string;
  status: TicketStatus;
  user: string;
  timestamp: string;
  comment?: string;
}

export interface IRequisitionItem {
  id: string;
  category: "Hardware" | "Software" | "GSM" | "Accessory";
  name: string; 
  quantity: number;
  specs?: string;
  itSpecs?: string; // Specifications added by IT
  estimatedCost?: number; // Added for procurement
}

export interface ITicket {
  id: string;
  createdAt: string;
  updatedAt: string;
  type: RequestType;
  title: string;
  category: TicketCategory;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  
  // Requester Info
  requesterName: string;
  requesterEmail: string;
  jobTitle: string;
  employeeId: string;
  projectCC: string; // Project / Cost Center
  division?: string;
  contactNumber?: string;
  managerName: string;
  managerEmail: string;

  // Multi-item Support
  items: IRequisitionItem[];

  // Workflow Signatures (Base64 strings)
  signatures: {
    employee?: string;
    manager?: string;
    itApprover?: string;
  };

  // Audit Log
  history: ITicketHistory[];

  // File Attachments
  attachmentUrl?: string;
  attachmentType?: "image" | "pdf";
  attachmentName?: string;
}

export type UserRole = "employee" | "manager" | "it" | "procurement" | "admin";

export interface IManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  projectOrDept: string;
  jobTitle?: string; // Added
  createdAt: string;
}

export interface IProjectManager {
  project: string;
  managerName: string;
  managerEmail: string;
}

export interface UserProfile {
  email: string;
  name: string;
  role: "employee" | "admin";
}
