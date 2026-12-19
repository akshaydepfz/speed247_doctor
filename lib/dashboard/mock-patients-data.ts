export type PatientStatus = "Active" | "Follow-up Due" | "Inactive";

export type PatientVitals = {
  date: string;
  bp: string;
  hr: string;
  spo2: string;
  bmi: string;
};

export type PatientVisit = {
  id: string;
  bookingId?: string;
  date: string;
  time: string;
  reason: string;
  status: string;
};

export type PatientPrescription = {
  name: string;
  sig: string;
  date: string;
};

export type PatientDocument = {
  title: string;
  date: string;
  size: string;
};

export type PatientNote = {
  date: string;
  author: string;
  text: string;
};

export type PanelPatient = {
  id: string;
  /** Short label shown in tables (e.g. PT-A1B2C3D4) when loaded from the API. */
  displayId?: string;
  name: string;
  initials: string;
  age: number;
  gender: "Male" | "Female";
  bloodGroup: string;
  phone: string;
  email: string;
  address: string;
  lastVisit: string;
  lastVisitLabel: string;
  daysAgo: number;
  totalVisits: number;
  status: PatientStatus;
  allergies: string;
  conditions: string;
  medications: string;
  vitals: PatientVitals;
  visits: PatientVisit[];
  prescriptions: PatientPrescription[];
  documents: PatientDocument[];
  notes: PatientNote[];
};

export const PANEL_PATIENTS: PanelPatient[] = [
  {
    id: "PT-2041",
    name: "Marcus Vance",
    initials: "MV",
    age: 42,
    gender: "Male",
    bloodGroup: "O+",
    phone: "+1 (555) 234-8910",
    email: "m.vance@email.com",
    address: "412 Newbury St, Boston, MA",
    lastVisit: "2026-12-15",
    lastVisitLabel: "Dec 15, 2026",
    daysAgo: 3,
    totalVisits: 6,
    status: "Active",
    allergies: "Penicillin (Mild rash)",
    conditions: "Essential Hypertension",
    medications: "Lisinopril 10mg once daily · Atorvastatin 20mg at bedtime",
    vitals: {
      date: "Dec 15, 2026",
      bp: "128/82",
      hr: "74 bpm",
      spo2: "98%",
      bmi: "24.6",
    },
    visits: [
      {
        id: "APT-8842",
        date: "Dec 15, 2026",
        time: "09:30 AM",
        reason: "Routine blood pressure & ECG review",
        status: "Completed",
      },
      {
        id: "APT-8119",
        date: "Sep 18, 2026",
        time: "11:00 AM",
        reason: "Medication titration follow-up",
        status: "Completed",
      },
    ],
    prescriptions: [
      {
        name: "Lisinopril 10mg Tablet",
        sig: "Take 1 tablet by mouth once daily",
        date: "Dec 15, 2026",
      },
      {
        name: "Atorvastatin 20mg Tablet",
        sig: "Take 1 tablet at bedtime",
        date: "Sep 18, 2026",
      },
    ],
    documents: [
      {
        title: "12-Lead Resting ECG Report.pdf",
        date: "Dec 15, 2026",
        size: "420 KB",
      },
      {
        title: "Comprehensive Metabolic Panel.pdf",
        date: "Sep 15, 2026",
        size: "310 KB",
      },
    ],
    notes: [
      {
        date: "Dec 15, 2026",
        author: "Dr. Sarah Jenkins",
        text: "BP well controlled on current Lisinopril dose. Continue home monitoring and return in 3 months.",
      },
    ],
  },
  {
    id: "PT-1984",
    name: "Elena Rostova",
    initials: "ER",
    age: 34,
    gender: "Female",
    bloodGroup: "A-",
    phone: "+1 (555) 892-3104",
    email: "elena.rostova@email.com",
    address: "88 Beacon St, Boston, MA",
    lastVisit: "2026-12-12",
    lastVisitLabel: "Dec 12, 2026",
    daysAgo: 6,
    totalVisits: 4,
    status: "Follow-up Due",
    allergies: "None reported",
    conditions: "Sinus Tachycardia (under evaluation)",
    medications: "Metoprolol Succinate 25mg daily",
    vitals: {
      date: "Dec 12, 2026",
      bp: "116/74",
      hr: "88 bpm",
      spo2: "99%",
      bmi: "21.8",
    },
    visits: [
      {
        id: "APT-8810",
        date: "Dec 12, 2026",
        time: "02:15 PM",
        reason: "Holter monitor placement & palpitations",
        status: "Completed",
      },
    ],
    prescriptions: [
      {
        name: "Metoprolol Succinate ER 25mg",
        sig: "Take 1 tablet daily in the morning",
        date: "Dec 12, 2026",
      },
    ],
    documents: [
      { title: "48-Hour Holter Summary.pdf", date: "Dec 14, 2026", size: "1.1 MB" },
    ],
    notes: [
      {
        date: "Dec 12, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Holter study results ready for in-clinic review next week.",
      },
    ],
  },
  {
    id: "PT-2103",
    name: "David Chen",
    initials: "DC",
    age: 58,
    gender: "Male",
    bloodGroup: "B+",
    phone: "+1 (555) 441-7720",
    email: "d.chen@email.com",
    address: "205 Cambridge St, Cambridge, MA",
    lastVisit: "2026-12-03",
    lastVisitLabel: "Dec 03, 2026",
    daysAgo: 15,
    totalVisits: 11,
    status: "Active",
    allergies: "Sulfa drugs",
    conditions: "Hyperlipidemia · Type 2 Diabetes",
    medications: "Rosuvastatin 10mg daily · Metformin 500mg BID",
    vitals: {
      date: "Dec 03, 2026",
      bp: "132/84",
      hr: "72 bpm",
      spo2: "97%",
      bmi: "26.4",
    },
    visits: [
      {
        id: "APT-8701",
        date: "Dec 03, 2026",
        time: "04:00 PM",
        reason: "Quarterly lipid panel review",
        status: "Completed",
      },
    ],
    prescriptions: [
      {
        name: "Rosuvastatin 10mg Tablet",
        sig: "Take 1 tablet daily",
        date: "Dec 03, 2026",
      },
    ],
    documents: [
      { title: "Fasting Lipid Profile.pdf", date: "Dec 01, 2026", size: "245 KB" },
    ],
    notes: [
      {
        date: "Dec 03, 2026",
        author: "Dr. Sarah Jenkins",
        text: "LDL improved to 84 mg/dL. Reinforce dietary fiber and daily walking.",
      },
    ],
  },
  {
    id: "PT-1752",
    name: "Sophia Alverez",
    initials: "SA",
    age: 27,
    gender: "Female",
    bloodGroup: "O-",
    phone: "+1 (555) 609-1182",
    email: "s.alverez@email.com",
    address: "19 Boylston St, Brookline, MA",
    lastVisit: "2026-11-22",
    lastVisitLabel: "Nov 22, 2026",
    daysAgo: 26,
    totalVisits: 2,
    status: "Active",
    allergies: "Latex (Contact dermatitis)",
    conditions: "Vasovagal Syncope",
    medications: "No daily prescription medications",
    vitals: {
      date: "Nov 22, 2026",
      bp: "108/68",
      hr: "68 bpm",
      spo2: "99%",
      bmi: "20.9",
    },
    visits: [
      {
        id: "APT-8512",
        date: "Nov 22, 2026",
        time: "01:30 PM",
        reason: "Orthostatic vitals & hydration guidance",
        status: "Completed",
      },
    ],
    prescriptions: [],
    documents: [
      {
        title: "Echocardiogram Normal Report.pdf",
        date: "Nov 22, 2026",
        size: "510 KB",
      },
    ],
    notes: [
      {
        date: "Nov 22, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Structural heart exam normal. Advised increased electrolyte intake.",
      },
    ],
  },
  {
    id: "PT-1620",
    name: "Robert Thorne",
    initials: "RT",
    age: 69,
    gender: "Male",
    bloodGroup: "A+",
    phone: "+1 (555) 318-9941",
    email: "r.thorne@email.com",
    address: "74 Commonwealth Ave, Boston, MA",
    lastVisit: "2026-11-08",
    lastVisitLabel: "Nov 08, 2026",
    daysAgo: 40,
    totalVisits: 14,
    status: "Follow-up Due",
    allergies: "Aspirin (GI intolerance)",
    conditions: "Atrial Fibrillation · Mild Aortic Stenosis",
    medications: "Apixaban 5mg BID · Diltiazem CD 120mg daily",
    vitals: {
      date: "Nov 08, 2026",
      bp: "126/78",
      hr: "76 bpm",
      spo2: "97%",
      bmi: "25.2",
    },
    visits: [
      {
        id: "APT-8320",
        date: "Nov 08, 2026",
        time: "09:00 AM",
        reason: "Anticoagulation & rate control check",
        status: "Completed",
      },
    ],
    prescriptions: [
      {
        name: "Apixaban 5mg Tablet",
        sig: "Take 1 tablet twice daily",
        date: "Nov 08, 2026",
      },
    ],
    documents: [
      { title: "Transthoracic Echo Q4.pdf", date: "Nov 05, 2026", size: "890 KB" },
    ],
    notes: [
      {
        date: "Nov 08, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Schedule 6-week clinic follow-up for repeat renal function and INR/CBC.",
      },
    ],
  },
  {
    id: "PT-2145",
    name: "Priya Nair",
    initials: "PN",
    age: 46,
    gender: "Female",
    bloodGroup: "B-",
    phone: "+1 (555) 774-2055",
    email: "priya.nair@email.com",
    address: "301 Harvard St, Cambridge, MA",
    lastVisit: "2026-10-14",
    lastVisitLabel: "Oct 14, 2026",
    daysAgo: 65,
    totalVisits: 5,
    status: "Active",
    allergies: "None reported",
    conditions: "Borderline Hypertension",
    medications: "Lifestyle modification only",
    vitals: {
      date: "Oct 14, 2026",
      bp: "124/80",
      hr: "70 bpm",
      spo2: "99%",
      bmi: "23.1",
    },
    visits: [
      {
        id: "APT-7991",
        date: "Oct 14, 2026",
        time: "03:45 PM",
        reason: "Annual preventive cardiac screening",
        status: "Completed",
      },
    ],
    prescriptions: [],
    documents: [
      { title: "Annual Preventive Labs.pdf", date: "Oct 14, 2026", size: "295 KB" },
    ],
    notes: [
      {
        date: "Oct 14, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Home BP log looks steady. Continue DASH diet.",
      },
    ],
  },
  {
    id: "PT-1489",
    name: "Arthur Pendelton",
    initials: "AP",
    age: 72,
    gender: "Male",
    bloodGroup: "AB+",
    phone: "+1 (555) 901-4432",
    email: "a.pendelton@email.com",
    address: "15 Chestnut St, Salem, MA",
    lastVisit: "2026-07-19",
    lastVisitLabel: "Jul 19, 2026",
    daysAgo: 152,
    totalVisits: 9,
    status: "Inactive",
    allergies: "Iodine contrast",
    conditions: "Stable Angina",
    medications: "Isosorbide Mononitrate 30mg daily · Clopidogrel 75mg daily",
    vitals: {
      date: "Jul 19, 2026",
      bp: "134/80",
      hr: "66 bpm",
      spo2: "96%",
      bmi: "27.1",
    },
    visits: [
      {
        id: "APT-7102",
        date: "Jul 19, 2026",
        time: "10:30 AM",
        reason: "6-month ischemic heart check",
        status: "Completed",
      },
    ],
    prescriptions: [
      {
        name: "Clopidogrel 75mg Tablet",
        sig: "Take 1 tablet daily",
        date: "Jul 19, 2026",
      },
    ],
    documents: [],
    notes: [
      {
        date: "Jul 19, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Stable without exertional chest pain. Due for 6-month recall.",
      },
    ],
  },
  {
    id: "PT-2190",
    name: "Claire Bennett",
    initials: "CB",
    age: 39,
    gender: "Female",
    bloodGroup: "O+",
    phone: "+1 (555) 512-6689",
    email: "c.bennett@email.com",
    address: "520 Tremont St, Boston, MA",
    lastVisit: "2026-12-16",
    lastVisitLabel: "Dec 16, 2026",
    daysAgo: 2,
    totalVisits: 3,
    status: "Active",
    allergies: "None reported",
    conditions: "Postpartum Hypertension (Resolved)",
    medications: "None",
    vitals: {
      date: "Dec 16, 2026",
      bp: "114/72",
      hr: "71 bpm",
      spo2: "99%",
      bmi: "22.4",
    },
    visits: [
      {
        id: "APT-8855",
        date: "Dec 16, 2026",
        time: "11:15 AM",
        reason: "Final postpartum BP clearance",
        status: "Completed",
      },
    ],
    prescriptions: [],
    documents: [
      { title: "BP Clearance Summary.pdf", date: "Dec 16, 2026", size: "190 KB" },
    ],
    notes: [
      {
        date: "Dec 16, 2026",
        author: "Dr. Sarah Jenkins",
        text: "Normotensive off medication. Routine annual follow-up recommended.",
      },
    ],
  },
];

export function getPatientById(patientId: string): PanelPatient | undefined {
  return PANEL_PATIENTS.find((patient) => patient.id === patientId);
}

function matchesAgeGroup(age: number, group: string): boolean {
  if (group === "all") return true;
  if (group === "18-30") return age >= 18 && age <= 30;
  if (group === "31-50") return age >= 31 && age <= 50;
  if (group === "51-65") return age >= 51 && age <= 65;
  if (group === "65+") return age >= 65;
  return true;
}

function matchesLastVisit(daysAgo: number, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "7d") return daysAgo <= 7;
  if (filter === "30d") return daysAgo <= 30;
  if (filter === "90d") return daysAgo <= 90;
  if (filter === "older") return daysAgo > 90;
  return true;
}

export type PatientSortKey = "name" | "lastVisit" | "visits";

export function filterPatients(
  patients: PanelPatient[],
  options: {
    searchTerm: string;
    gender: string;
    ageGroup: string;
    lastVisit: string;
    status: string;
  },
): PanelPatient[] {
  const q = options.searchTerm.trim().toLowerCase();
  return patients.filter((patient) => {
    if (options.gender !== "all" && patient.gender !== options.gender) {
      return false;
    }
    if (!matchesAgeGroup(patient.age, options.ageGroup)) return false;
    if (!matchesLastVisit(patient.daysAgo, options.lastVisit)) return false;
    if (options.status !== "all" && patient.status !== options.status) {
      return false;
    }
    if (q) {
      const haystack = `${patient.name} ${patient.phone} ${patient.id} ${patient.displayId ?? ""}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function sortPatients(
  patients: PanelPatient[],
  sortKey: PatientSortKey,
  descending: boolean,
): PanelPatient[] {
  const sorted = [...patients].sort((a, b) => {
    if (sortKey === "name") return a.name.localeCompare(b.name);
    if (sortKey === "lastVisit") return a.lastVisit.localeCompare(b.lastVisit);
    return a.totalVisits - b.totalVisits;
  });
  return descending ? sorted.reverse() : sorted;
}