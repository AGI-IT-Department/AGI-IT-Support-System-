export const PROJECTS: string[] = [
  "EMAAR",
  "KCS",
  "Estimation",
  "DP World Project",
  "Business Development",
  "Facility Management (FM)",
  "R1089-RTA Cycle Track",
  "R1090-RTA Developer",
  "Regional Warehouse",
  "ORC",
  "MEP",
  "PPP",
  "Camp",
  "Workshop",
  "HO (Head Office)",
  "HR",
  "Marketing",
  "Tanama Holding",
  "AI DUBAI",
  "JVC Project",
  "FM-Project"
];

export const CATEGORIZED_ITEMS: Record<string, string[]> = {
  "Hardware": [
    "Desktop",
    "Laptop",
    "Monitor",
    "Wireless KB & M (Keyboard & Mouse)",
    "Docking Station",
    "MOUNTUP Dual Monitor Stand",
    "Bag",
    "Workstation",
    "Sharp Printer/Copier",
    "IP Phone",
    "Shared Printer"
  ],
  "Software": [
    "MS365",
    "Autocad (GstarCAD)",
    "Primavera P6",
    "Etabs",
    "Safe v25",
    "SAP 2000",
    "PDF-Exchange Pro",
    "AEC Collection",
    "PlanSwift",
    "Candy",
    "Foxit PDF editor",
    "BlueBeam Core",
    "Kutools for Excel",
    "Advance File Renamer",
    "Passware Kit",
    "Enscape",
    "Adobe Photoshop",
    "Build Smart",
    "Adobe Reader",
    "CAD Software",
    "Acrobat Pro",
    "Sketchup",
    "Winrar",
    "Pdf Reader",
    "Power BI Premium",
    "Microstation",
    "Revit",
    "PDF Gear",
    "Creative Cloud",
    "Rib Candy",
    "Rib Built",
    "Civil 3D",
    "One Drive",
    "Antivirus",
    "AUTODESK (general)",
    "Bald smart"
  ],
  "GSM": [
    "110 local Call SIM",
    "325 Flexi Minutes",
    "SIM Card CUA Plan",
    "Local call sim (Unlimited)",
    "Local call sim"
  ]
};

export const PROJECT_MANAGERS: Record<string, { name: string; email: string }> = {
  "EMAAR": { name: "Ahmed Sedky", email: "Ahmed.sedky@falghanim.com" },
  "KCS": { name: "osima ahmed", email: "osima.ahmed@falghanim.com" },
  "HO (Head Office)": { name: "Sarah Management", email: "sarah.mgr@falghanim.com" },
  "HR": { name: "David Personnel", email: "david.hr@falghanim.com" },
  "Estimation": { name: "Alex Estimator", email: "alex.est@falghanim.com" }
};

export const WORKFLOW_STATUSES = [
  "Pending Manager Approval",
  "Pending IT Technical Review",
  "Pending Procurement",
  "In-Progress",
  "Completed",
  "Rejected by Manager",
  "Rejected by IT",
  "Cancelled"
] as const;
