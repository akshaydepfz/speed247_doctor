import { PatientProfileContent } from "@/app/components/dashboard/patients/patient-profile-content";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PatientProfilePage({ params }: PageProps) {
  const { id } = await params;
  const patientId = decodeURIComponent(id);
  return <PatientProfileContent key={patientId} patientId={patientId} />;
}