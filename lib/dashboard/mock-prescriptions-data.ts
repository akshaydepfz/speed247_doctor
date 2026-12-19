export type PrescriptionStatus = "Issued" | "Draft";

export type PrescriptionMedicine = {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  qty: string;
  timing: string;
  notes: string;
};

export type PanelPrescription = {
  recordId: string;
  id: string;
  patientKey: string;
  patientId: string;
  patientName: string;
  appointmentId: string;
  appointmentLabel: string;
  date: string;
  dateLabel: string;
  daysAgo: number;
  status: PrescriptionStatus;
  diagnosis: string;
  instructions: string;
  followup: string;
  medicines: PrescriptionMedicine[];
};

export type PrescriptionSortKey = "id" | "date";
export type SortDirection = "asc" | "desc";

export type PrescriptionFormSubmit = {
  recordId?: string;
  patientKey: string;
  patientName: string;
  appointmentId: string;
  date: string;
  diagnosis: string;
  instructions: string;
  followup: string;
  medicines: PrescriptionMedicine[];
};

type MockPrescriptionSeed = Omit<
  PanelPrescription,
  "recordId" | "patientKey" | "appointmentLabel"
>;

const PANEL_PRESCRIPTION_SEEDS: MockPrescriptionSeed[] = [
  {
    id: "RX-4418",
    patientId: "PT-2190",
    patientName: "Claire Bennett",
    appointmentId: "APT-8855",
    date: "2026-12-18",
    dateLabel: "Dec 18, 2026",
    daysAgo: 0,
    status: "Draft",
    diagnosis: "Postpartum Hypertension Follow-up",
    instructions: "Monitor home blood pressure twice daily.",
    followup: "Clinic review in 2 weeks.",
    medicines: [
      {
        name: "Nifedipine ER",
        dosage: "30 mg",
        frequency: "Once daily",
        duration: "14 days",
        qty: "14",
        timing: "After food",
        notes: "Swallow whole",
      },
    ],
  },
  {
    id: "RX-4415",
    patientId: "PT-1984",
    patientName: "Elena Rostova",
    appointmentId: "APT-8810",
    date: "2026-12-18",
    dateLabel: "Dec 18, 2026",
    daysAgo: 0,
    status: "Issued",
    diagnosis: "Sinus Tachycardia",
    instructions: "Avoid excess caffeine; stay hydrated.",
    followup: "Holter review in clinic next Tuesday.",
    medicines: [
      {
        name: "Metoprolol Succinate ER",
        dosage: "25 mg",
        frequency: "Once daily",
        duration: "30 days",
        qty: "30",
        timing: "After food",
        notes: "Take in the morning",
      },
    ],
  },
  {
    id: "RX-4410",
    patientId: "PT-2041",
    patientName: "Marcus Vance",
    appointmentId: "APT-8842",
    date: "2026-12-15",
    dateLabel: "Dec 15, 2026",
    daysAgo: 3,
    status: "Issued",
    diagnosis: "Essential Hypertension & Mild Hyperlipidemia",
    instructions: "Low-sodium diet and 30 min daily walking.",
    followup: "Repeat metabolic panel in 3 months.",
    medicines: [
      {
        name: "Lisinopril",
        dosage: "10 mg",
        frequency: "Once daily",
        duration: "30 days",
        qty: "30",
        timing: "Before food",
        notes: "Morning dose",
      },
      {
        name: "Atorvastatin",
        dosage: "20 mg",
        frequency: "Once daily",
        duration: "30 days",
        qty: "30",
        timing: "After food",
        notes: "Take at bedtime",
      },
    ],
  },
  {
    id: "RX-4398",
    patientId: "PT-2103",
    patientName: "David Chen",
    appointmentId: "APT-8701",
    date: "2026-12-03",
    dateLabel: "Dec 03, 2026",
    daysAgo: 15,
    status: "Issued",
    diagnosis: "Hyperlipidemia · Type 2 Diabetes",
    instructions: "Continue high-fiber diet.",
    followup: "Quarterly lipid check in March 2027.",
    medicines: [
      {
        name: "Rosuvastatin",
        dosage: "10 mg",
        frequency: "Once daily",
        duration: "90 days",
        qty: "90",
        timing: "Anytime",
        notes: "",
      },
      {
        name: "Metformin",
        dosage: "500 mg",
        frequency: "Twice daily",
        duration: "90 days",
        qty: "180",
        timing: "With food",
        notes: "Take with meals",
      },
    ],
  },
  {
    id: "RX-4375",
    patientId: "PT-1620",
    patientName: "Robert Thorne",
    appointmentId: "APT-8320",
    date: "2026-11-28",
    dateLabel: "Nov 28, 2026",
    daysAgo: 20,
    status: "Draft",
    diagnosis: "Atrial Fibrillation Rate Control",
    instructions: "Report any unusual bruising immediately.",
    followup: "6-week clinic INR/renal check.",
    medicines: [
      {
        name: "Apixaban",
        dosage: "5 mg",
        frequency: "Twice daily",
        duration: "30 days",
        qty: "60",
        timing: "Anytime",
        notes: "Do not miss doses",
      },
    ],
  },
  {
    id: "RX-4350",
    patientId: "PT-1489",
    patientName: "Arthur Pendelton",
    appointmentId: "APT-7102",
    date: "2026-11-12",
    dateLabel: "Nov 12, 2026",
    daysAgo: 36,
    status: "Issued",
    diagnosis: "Stable Angina",
    instructions: "Carry sublingual nitroglycerin at all times.",
    followup: "6-month cardiology clinic visit.",
    medicines: [
      {
        name: "Clopidogrel",
        dosage: "75 mg",
        frequency: "Once daily",
        duration: "90 days",
        qty: "90",
        timing: "After food",
        notes: "",
      },
      {
        name: "Isosorbide Mononitrate",
        dosage: "30 mg",
        frequency: "Once daily",
        duration: "90 days",
        qty: "90",
        timing: "Before food",
        notes: "Morning",
      },
    ],
  },
];

export const PANEL_PRESCRIPTIONS: PanelPrescription[] =
  PANEL_PRESCRIPTION_SEEDS.map((rx) => ({
    ...rx,
    recordId: `mock-${rx.id}`,
    patientKey: `mock:${rx.patientId}`,
    appointmentLabel: rx.appointmentId,
  }));

export const PRESCRIPTION_KPI_BASE = {
  total: 312,
  thisMonth: 48,
  monthLabel: "Dec 2026",
  today: 6,
};

export type PrescriptionFilters = {
  searchTerm: string;
  dateRange: "all" | "today" | "7d" | "30d";
  status: "all" | PrescriptionStatus;
  sortKey: PrescriptionSortKey;
  sortDir: SortDirection;
};

export function filterPrescriptions(
  items: PanelPrescription[],
  filters: PrescriptionFilters,
): PanelPrescription[] {
  const q = filters.searchTerm.trim().toLowerCase();

  let list = items.filter((rx) => {
    if (
      q &&
      !rx.patientName.toLowerCase().includes(q) &&
      !rx.id.toLowerCase().includes(q) &&
      !rx.patientId.toLowerCase().includes(q) &&
      !rx.patientKey.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filters.status !== "all" && rx.status !== filters.status) return false;
    if (filters.dateRange === "today" && rx.daysAgo !== 0) return false;
    if (filters.dateRange === "7d" && rx.daysAgo > 7) return false;
    if (filters.dateRange === "30d" && rx.daysAgo > 30) return false;
    return true;
  });

  list = [...list].sort((a, b) => {
    const cmp =
      filters.sortKey === "id"
        ? a.id.localeCompare(b.id)
        : a.date.localeCompare(b.date);
    return filters.sortDir === "asc" ? cmp : -cmp;
  });

  return list;
}

export function getPrescriptionById(
  id: string,
  items: PanelPrescription[],
): PanelPrescription | undefined {
  return items.find((rx) => rx.id === id);
}

export function countDraftPrescriptions(items: PanelPrescription[]): number {
  return items.filter((rx) => rx.status === "Draft").length;
}

export function createEmptyMedicine(): PrescriptionMedicine {
  return {
    name: "",
    dosage: "",
    frequency: "",
    duration: "",
    qty: "",
    timing: "",
    notes: "",
  };
}

export function generatePrescriptionId(items: PanelPrescription[]): string {
  const max = items.reduce((acc, rx) => {
    const num = Number.parseInt(rx.id.replace("RX-", ""), 10);
    return Number.isFinite(num) ? Math.max(acc, num) : acc;
  }, 4400);
  return `RX-${max + 1}`;
}

export function formatPrescriptionDateLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

export function medicinesSummary(rx: PanelPrescription): string {
  const count = rx.medicines.length;
  return `${count} ${count === 1 ? "medicine" : "medicines"}`;
}