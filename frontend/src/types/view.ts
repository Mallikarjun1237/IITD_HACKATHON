export type ViewId = "overview" | "scanner" | "sidecar" | "downgrade" | "roi";

export interface NavEntry {
  id: ViewId;
  shortLabel: string;
  label: string;
  code: string;
  hint: string;
}

export const WORKSPACE_VIEWS: NavEntry[] = [
  {
    id: "overview",
    shortLabel: "Overview",
    label: "Proposal & Tour",
    code: "HUB",
    hint: "Idea, impact & live map",
  },
  {
    id: "scanner",
    shortLabel: "Scanner",
    label: "TLS & CBOM Probe",
    code: "01",
    hint: "Live probe + Mosca risk",
  },
  {
    id: "sidecar",
    shortLabel: "Sidecar",
    label: "Sidecar Traffic Lab",
    code: "02",
    hint: "MTU packet simulator",
  },
  {
    id: "downgrade",
    shortLabel: "MITM",
    label: "MITM Defense",
    code: "03",
    hint: "YAML policy & audit log",
  },
  {
    id: "roi",
    shortLabel: "ROI Calc",
    label: "2029 ROI Modeler",
    code: "04",
    hint: "Cost & RBI deadline",
  },
];
