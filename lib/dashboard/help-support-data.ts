export const HELP_CONTACT = {
  email: "help@speed24/7.com",
  phoneDisplay: "+91 80 4567 8900",
  phoneTel: "+918045678900",
  whatsAppDisplay: "+91 98 7654 3210",
  whatsAppTel: "919876543210",
  hours: "Mon – Sat, 8:00 AM – 8:00 PM IST",
  responseTime: "Typical reply within 4 business hours",
} as const;

export const HELP_QUICK_TOPICS = [
  {
    id: "appointments",
    title: "Appointments & schedule",
    description: "Confirm visits, clinic hours, and calendar views.",
    href: "/appointments",
  },
  {
    id: "patients",
    title: "Patient records",
    description: "Finding patients booked at your clinic.",
    href: "/patients",
  },
  {
    id: "earnings",
    title: "Earnings & payments",
    description: "Consultation fees, pending payments, and exports.",
    href: "/earnings",
  },
  {
    id: "profile",
    title: "Clinic profile",
    description: "Update credentials and public clinic details.",
    href: "/profile",
  },
] as const;

export const HELP_FAQS = [
  {
    id: "confirm-appointment",
    question: "How do I confirm a new patient booking?",
    answer:
      "Open Appointments, select the pending visit, and use Confirm Appointment. The patient is notified automatically in the Speed 24/7 app.",
  },
  {
    id: "patient-list",
    question: "Why is a patient missing from my Patients list?",
    answer:
      "The Patients tab lists people who have booked with you. After their first appointment is created, they appear with visit history from your clinic.",
  },
  {
    id: "earnings-pending",
    question: "What does a pending payment mean?",
    answer:
      "Pending means the consultation fee is not settled yet—usually because the appointment is still awaiting confirmation or completion. Completed visits move to paid in Earnings.",
  },
  {
    id: "notifications",
    question: "Can I turn off notification types?",
    answer:
      "Yes. Go to Settings → Notifications to choose which alerts you receive by in-app, email, or SMS.",
  },
  {
    id: "profile-visible",
    question: "How do patients find my clinic?",
    answer:
      "When your registration is active and your profile is visible, patients discover you in the Speed 24/7 app and book in-clinic slots based on your schedule.",
  },
  {
    id: "account-access",
    question: "I cannot sign in to the doctor portal.",
    answer:
      "Use the same mobile number registered during onboarding. If the issue continues, email help@speed24/7.com with your registered phone and clinic name.",
  },
] as const;

export const HELP_SUBJECT_OPTIONS = [
  "Appointment workflow",
  "Patient data & privacy",
  "Earnings or settlements",
  "Profile & verification",
  "Technical issue",
  "Other",
] as const;