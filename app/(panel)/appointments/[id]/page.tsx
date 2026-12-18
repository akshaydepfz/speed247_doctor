import { AppointmentDetailsContent } from "@/app/components/dashboard/appointments/appointment-details-content";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AppointmentDetailsPage({ params }: PageProps) {
  const { id } = await params;
  const aptId = decodeURIComponent(id);
  return <AppointmentDetailsContent key={aptId} aptId={aptId} />;
}