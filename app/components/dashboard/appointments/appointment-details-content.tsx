"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Hash,
  Image as ImageIcon,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  confirmDoctorAppointment,
  fetchDoctorAppointmentDetail,
  updateDoctorAppointmentStatus,
  type DoctorAppointmentTimelineStepApi,
} from "@/lib/api/doctor-appointments";
import {
  getAppointmentDetail,
  type AppointmentDetail,
} from "@/lib/dashboard/appointment-details-data";
import {
  mapDetailToAppointmentDetail,
  workflowStatusToApiStatus,
} from "@/lib/dashboard/doctor-appointment-mapper";
import { buildTimelineFromAppointmentDetail } from "@/lib/dashboard/appointment-timeline";
import {
  mapApiStatusToWorkflow,
  timelineForWorkflow,
  WORKFLOW_STATUS_DESCRIPTIONS,
  type AppointmentWorkflowStatus,
} from "@/lib/dashboard/appointment-workflow";
import { AppointmentCompletionDialog } from "./appointment-completion-dialog";
import { WorkflowStatusBadge } from "./workflow-status-badge";

type StatusAction =
  | { type: "primary"; label: string; next: AppointmentWorkflowStatus }
  | { type: "danger"; label: string; next: AppointmentWorkflowStatus }
  | { type: "secondary"; label: string; next: AppointmentWorkflowStatus };

function getStatusActions(status: AppointmentWorkflowStatus): StatusAction[] {
  switch (status) {
    case "Pending":
      return [
        { type: "primary", label: "Confirm Appointment", next: "Confirmed" },
        { type: "danger", label: "Cancel Appointment", next: "Cancelled" },
      ];
    case "Confirmed":
      return [
        { type: "primary", label: "Mark as Checked In", next: "Checked In" },
        { type: "secondary", label: "Mark No Show", next: "No Show" },
        { type: "danger", label: "Cancel", next: "Cancelled" },
      ];
    case "Checked In":
      return [
        { type: "primary", label: "Start Consultation", next: "In Progress" },
        { type: "secondary", label: "Mark as No Show", next: "No Show" },
      ];
    case "In Progress":
      return [
        { type: "primary", label: "Mark as Completed", next: "Completed" },
      ];
    default:
      return [];
  }
}

export function AppointmentDetailsContent({ aptId }: { aptId: string }) {
  const [detail, setDetail] = useState<AppointmentDetail | null>(null);
  const [workflowStatus, setWorkflowStatus] =
    useState<AppointmentWorkflowStatus | null>(null);
  const [timeline, setTimeline] = useState<DoctorAppointmentTimelineStepApi[]>(
    [],
  );
  const [appointmentUuid, setAppointmentUuid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [pendingStatus, setPendingStatus] =
    useState<AppointmentWorkflowStatus | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      const result = await fetchDoctorAppointmentDetail(aptId);
      if (cancelled) return;
      if (result.kind === "success") {
        const workflow = mapApiStatusToWorkflow(result.data.status);
        setDetail(mapDetailToAppointmentDetail(result.data));
        setWorkflowStatus(workflow);
        setTimeline(buildTimelineFromAppointmentDetail(result.data));
        setAppointmentUuid(result.data.id);
        setLoading(false);
        return;
      }
      if (result.code === "not_configured") {
        const mock = getAppointmentDetail(aptId);
        if (mock) {
          setDetail(mock);
          setWorkflowStatus(mock.workflowStatus);
          setTimeline(
            timelineForWorkflow(mock.workflowStatus).map((step) => ({
              id: step.id,
              title: step.title,
              time: step.time,
              complete: step.complete,
            })),
          );
          setAppointmentUuid(null);
        }
        setLoading(false);
        return;
      }
      setLoadError(result.message);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [aptId]);

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <p className="text-body-md text-on-surface-variant">
          Loading appointment…
        </p>
      </main>
    );
  }

  if (!detail || !workflowStatus) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <Link
          href="/appointments"
          className="inline-flex items-center gap-1.5 text-label-lg font-medium text-on-surface-variant hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to Appointments
        </Link>
        <div className="rounded-md border border-outline bg-surface-container p-gutter-xl text-center">
          <h1 className="text-headline-md font-semibold text-on-surface">
            Appointment not found
          </h1>
          <p className="mt-2 text-body-md text-on-surface-variant">
            {loadError ?? (
              <>
                No record matches <span className="font-mono">{aptId}</span>.
              </>
            )}
          </p>
        </div>
      </main>
    );
  }

  const actions = getStatusActions(workflowStatus);

  function applyDetailFromApi(
    data: Parameters<typeof mapDetailToAppointmentDetail>[0],
    label: string,
  ) {
    const workflow = mapApiStatusToWorkflow(data.status);
    setDetail(mapDetailToAppointmentDetail(data));
    setWorkflowStatus(workflow);
    setTimeline(buildTimelineFromAppointmentDetail(data));
    setPendingStatus(null);
    setToastMessage(`Appointment status updated to ${label}.`);
  }

  async function confirmStatusUpdate() {
    if (!pendingStatus || pendingStatus === "Completed") return;
    if (!appointmentUuid) {
      setWorkflowStatus(pendingStatus);
      setDetail((current) =>
        current ? { ...current, workflowStatus: pendingStatus } : current,
      );
      setTimeline(timelineForWorkflow(pendingStatus).map((step) => ({
        id: step.id,
        title: step.title,
        time: step.time,
        complete: step.complete,
      })));
      setPendingStatus(null);
      setToastMessage(`Appointment status updated to ${pendingStatus}.`);
      return;
    }

    const apiStatus = workflowStatusToApiStatus(pendingStatus);
    if (!apiStatus) {
      setPendingStatus(null);
      return;
    }

    setStatusUpdating(true);
    const result =
      workflowStatus === "Pending" && pendingStatus === "Confirmed"
        ? await confirmDoctorAppointment(appointmentUuid)
        : await updateDoctorAppointmentStatus(appointmentUuid, apiStatus);
    setStatusUpdating(false);

    if (result.kind !== "success") {
      setToastMessage(result.message);
      setPendingStatus(null);
      return;
    }

    applyDetailFromApi(result.data, pendingStatus);
  }

  async function submitCompletion(payload: {
    doctorCompletionNotes: string;
    prescriptionDocumentUrls: string[];
  }) {
    if (!appointmentUuid) {
      setWorkflowStatus("Completed");
      setDetail((current) =>
        current
          ? {
              ...current,
              workflowStatus: "Completed",
              doctorCompletionNotes: payload.doctorCompletionNotes,
            }
          : current,
      );
      setTimeline(timelineForWorkflow("Completed").map((step) => ({
        id: step.id,
        title: step.title,
        time: step.time,
        complete: step.complete,
      })));
      setPendingStatus(null);
      setToastMessage("Appointment marked as Completed.");
      return;
    }

    setStatusUpdating(true);
    const result = await updateDoctorAppointmentStatus(
      appointmentUuid,
      "completed",
      payload,
    );
    setStatusUpdating(false);

    if (result.kind !== "success") {
      setToastMessage(result.message);
      return;
    }

    applyDetailFromApi(result.data, "Completed");
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        {toastMessage ? (
          <div
            role="status"
            className="flex items-center justify-between gap-gutter-md rounded-md border border-success bg-success-container p-gutter-md text-on-success-container"
          >
            <div className="flex items-center gap-gutter-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
              <span className="text-label-lg font-medium">{toastMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="hover:opacity-75"
              onClick={() => setToastMessage(null)}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : null}

        <section className="flex flex-col gap-gutter-sm">
          <Link
            href="/appointments"
            className="inline-flex items-center gap-1.5 text-label-lg font-medium text-on-surface-variant transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to Appointments
          </Link>

          <div className="flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="text-headline-lg font-semibold text-on-surface">
                  Appointment Details
                </h1>
                <WorkflowStatusBadge status={workflowStatus} />
              </div>
              <p className="text-body-md text-on-surface-variant">
                View patient information and manage this clinic appointment.
              </p>
            </div>
            <span className="rounded border border-outline bg-surface-container px-3 py-1.5 font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface tabular-nums">
              {detail.aptId}
            </span>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-gutter-lg lg:col-span-8">
            <OverviewSection detail={detail} workflowStatus={workflowStatus} />
            <PatientSection detail={detail} />
            <ReasonSection detail={detail} />
            <MedicalSection detail={detail} />
            <DocumentsSection detail={detail} />
            <VisitSummarySection detail={detail} workflowStatus={workflowStatus} />
            <TimelineSection timeline={timeline} />
          </div>

          <div className="flex flex-col gap-gutter-lg lg:sticky lg:top-[88px] lg:col-span-4">
            <section className="flex flex-col gap-gutter-md rounded-md border border-outline-strong bg-surface-container p-gutter-md">
              <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
                <h2 className="text-title-md font-semibold text-on-surface">
                  Appointment Status
                </h2>
                <WorkflowStatusBadge status={workflowStatus} />
              </header>
              <div className="rounded border border-outline bg-surface-container-low p-gutter-sm">
                <div className="text-label-sm font-semibold text-on-surface-variant">
                  Current Clinic Workflow State
                </div>
                <p className="mt-0.5 text-body-sm text-on-surface">
                  {WORKFLOW_STATUS_DESCRIPTIONS[workflowStatus]}
                </p>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {actions.length === 0 ? (
                  <div className="rounded border border-outline bg-surface-container-low p-gutter-sm text-center text-body-sm text-on-surface-variant">
                    No further status transitions available.
                  </div>
                ) : (
                  actions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => setPendingStatus(action.next)}
                      className={
                        action.type === "primary"
                          ? "w-full rounded bg-primary px-4 py-2.5 text-label-lg font-medium text-on-primary transition-colors hover:bg-dark-teal"
                          : action.type === "danger"
                            ? "w-full rounded border border-outline bg-surface-container px-4 py-2 text-label-sm font-medium text-error transition-colors hover:bg-error-container"
                            : "w-full rounded border border-outline bg-surface-container-low px-3 py-2 text-label-sm font-medium text-on-surface transition-colors hover:bg-surface-container"
                      }
                    >
                      {action.label}
                    </button>
                  ))
                )}
              </div>
            </section>

            <SidebarSummary detail={detail} />
            <PaymentSidebar detail={detail} />
            <QuickPatient detail={detail} />
          </div>
        </div>
      </main>

      {pendingStatus === "Completed" ? (
        <AppointmentCompletionDialog
          submitting={statusUpdating}
          onClose={() => setPendingStatus(null)}
          onSubmit={submitCompletion}
        />
      ) : null}

      {pendingStatus && pendingStatus !== "Completed" ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md">
          <div
            role="dialog"
            aria-modal
            aria-labelledby="confirm-modal-title"
            className="flex w-full max-w-md flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg shadow-lg"
          >
            <div className="flex items-start gap-gutter-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                <AlertCircle className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3
                  id="confirm-modal-title"
                  className="text-headline-md font-semibold text-on-surface"
                >
                  Confirm Status Update
                </h3>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  Update this clinic appointment from &quot;{workflowStatus}&quot;
                  to &quot;{pendingStatus}&quot;?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm border-t border-outline pt-gutter-sm">
              <button
                type="button"
                className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
                onClick={() => setPendingStatus(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
                disabled={statusUpdating}
                onClick={() => void confirmStatusUpdate()}
              >
                {statusUpdating ? "Updating…" : "Confirm Update"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function OverviewSection({
  detail,
  workflowStatus,
}: {
  detail: ReturnType<typeof getAppointmentDetail> & object;
  workflowStatus: AppointmentWorkflowStatus;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Appointment Overview
        </h2>
      </header>
      <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        {[
          {
            icon: Calendar,
            label: "Appointment Date",
            value: detail.appointmentDateLong,
          },
          {
            icon: Clock,
            label: "Appointment Time",
            value: detail.appointmentTime,
          },
          {
            icon: Hash,
            label: "Appointment ID",
            value: detail.aptId,
            mono: true,
          },
          {
            icon: Building2,
            label: "Consultation Type",
            value: detail.consultationTypeLabel,
            iconClass: "text-secondary",
          },
          {
            icon: Activity,
            label: "Appointment Status",
            value: workflowStatus,
            valueClass: "text-secondary",
          },
          {
            icon: Wallet,
            label: "Consultation Fee & Payment",
            value: `${detail.feeAmount} · ${detail.paymentStatus}`,
            tabular: true,
          },
        ].map((row) => (
          <div key={row.label} className="flex items-start gap-gutter-sm">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-outline bg-surface-container-low text-primary">
              <row.icon
                className={`h-4 w-4 ${row.iconClass ?? "text-primary"}`}
                aria-hidden
              />
            </span>
            <div>
              <dt className="text-label-sm font-semibold text-on-surface-variant">
                {row.label}
              </dt>
              <dd
                className={`text-label-lg font-medium text-on-surface ${row.mono ? "font-[family-name:var(--font-jetbrains-mono)] text-mono-sm" : ""} ${row.valueClass ?? ""} ${row.tabular ? "tabular-nums" : ""}`}
              >
                {row.value}
              </dd>
            </div>
          </div>
        ))}
        <div className="flex items-start gap-gutter-sm sm:col-span-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-outline bg-surface-container-low text-on-surface-variant">
            <CalendarPlus className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <dt className="text-label-sm font-semibold text-on-surface-variant">
              Booking Created Date
            </dt>
            <dd className="text-body-md text-on-surface tabular-nums">
              {detail.bookingCreated}
            </dd>
          </div>
        </div>
      </dl>
    </section>
  );
}

function PatientSection({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="flex flex-col gap-gutter-sm border-b border-outline pb-gutter-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-gutter-md">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-headline-md font-semibold text-on-primary-container">
            {detail.initials}
          </span>
          <div>
            <h2 className="text-headline-md font-semibold text-on-surface">
              Patient Information
            </h2>
            <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
              <span className="text-label-lg font-medium text-on-surface">
                {detail.patientName}
              </span>
              <span>·</span>
              <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm tabular-nums">
                {detail.patientId}
              </span>
            </div>
          </div>
        </div>
        <Link
          href={`/patients/${detail.patientId}`}
          className="self-start rounded border border-outline bg-surface-container px-3 py-1.5 text-label-sm font-semibold text-primary transition-colors hover:bg-surface-container-low sm:self-auto"
        >
          View Patient Profile
        </Link>
      </header>
      <dl className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 md:grid-cols-3">
        {[
          ["Age", detail.age],
          ["Gender", detail.gender],
          ["Phone Number", detail.phone],
          ["Email Address", detail.email],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-label-sm font-semibold text-on-surface-variant">
              {label}
            </dt>
            <dd className="mt-0.5 text-body-md text-on-surface tabular-nums">
              {value}
            </dd>
          </div>
        ))}
        <div className="sm:col-span-2 md:col-span-3">
          <dt className="text-label-sm font-semibold text-on-surface-variant">
            Address
          </dt>
          <dd className="mt-0.5 text-body-md text-on-surface">{detail.address}</dd>
        </div>
      </dl>
    </section>
  );
}

function ReasonSection({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Reason for Appointment
        </h2>
      </header>
      <div className="flex flex-col gap-gutter-md">
        <div>
          <h3 className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Reason for Visit
          </h3>
          <p className="text-body-md text-on-surface">{detail.reasonForVisit}</p>
        </div>
        <div>
          <h3 className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Symptoms & Description
          </h3>
          <p className="text-body-md text-on-surface">{detail.symptoms}</p>
        </div>
        <div className="border-t border-outline pt-gutter-sm">
          <h3 className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Additional Booking Information
          </h3>
          <p className="text-body-sm text-on-surface-variant">
            {detail.bookingNotes}
          </p>
        </div>
      </div>
    </section>
  );
}

function MedicalSection({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  const cards = [
    ["Existing Medical Conditions", detail.conditions, ""],
    ["Known Allergies", detail.allergies, "text-error font-medium"],
    ["Current Medications", detail.medications, ""],
    ["Previous Appointments", detail.previousAppointment, "tabular-nums"],
  ] as const;

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Medical Information
        </h2>
        <span className="inline-flex items-center gap-1 text-label-sm font-semibold text-secondary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Authorized
        </span>
      </header>
      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        {cards.map(([title, body, bodyClass]) => (
          <div
            key={title}
            className="rounded border border-outline bg-surface-container-low p-gutter-md"
          >
            <h3 className="mb-1 text-label-sm font-semibold text-on-surface-variant">
              {title}
            </h3>
            <p className={`text-body-md text-on-surface ${bodyClass}`}>{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function VisitSummarySection({
  detail,
  workflowStatus,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
  workflowStatus: AppointmentWorkflowStatus;
}) {
  if (workflowStatus !== "Completed") return null;

  const notes = detail.doctorCompletionNotes.trim();
  const prescriptions = detail.prescriptionDocuments;
  if (!notes && prescriptions.length === 0) return null;

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline-strong bg-secondary-container/30 p-gutter-lg">
      <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Visit summary for patient
        </h2>
        <CheckCircle2 className="h-5 w-5 text-secondary" aria-hidden />
      </header>
      {notes ? (
        <div className="rounded border border-outline bg-surface-container p-gutter-md">
          <h3 className="mb-1 text-label-sm font-semibold text-on-surface-variant">
            Doctor notes
          </h3>
          <p className="whitespace-pre-wrap text-body-md text-on-surface">{notes}</p>
        </div>
      ) : null}
      {prescriptions.length > 0 ? (
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="text-label-sm font-semibold text-on-surface-variant">
            Prescriptions
          </h3>
          <ul className="divide-y divide-outline rounded border border-outline bg-surface-container">
            {prescriptions.map((doc) => (
              <li
                key={doc.id}
                className="flex flex-col justify-between gap-gutter-sm px-3 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-gutter-sm">
                  <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0">
                    <div className="truncate text-label-lg font-medium text-on-surface">
                      {doc.name}
                    </div>
                    <div className="text-body-sm text-on-surface-variant">
                      {doc.meta}
                    </div>
                  </div>
                </div>
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-semibold text-primary hover:bg-surface-container-low"
                  >
                    Open
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function DocumentsSection({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Uploaded Medical Documents
        </h2>
        <span className="text-label-sm font-semibold text-on-surface-variant tabular-nums">
          {detail.documents.length} files
        </span>
      </header>
      {detail.documents.length === 0 ? (
        <p className="text-body-sm text-on-surface-variant">
          No medical documents were uploaded for this appointment.
        </p>
      ) : (
      <ul className="divide-y divide-outline">
        {detail.documents.map((doc) => (
          <li
            key={doc.id}
            className="flex flex-col justify-between gap-gutter-sm py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 items-center gap-gutter-sm">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded ${
                  doc.variant === "pdf"
                    ? "bg-primary-container text-on-primary-container"
                    : "bg-secondary-container text-on-secondary-container"
                }`}
              >
                {doc.variant === "pdf" ? (
                  <FileText className="h-4 w-4" aria-hidden />
                ) : (
                  <ImageIcon className="h-4 w-4" aria-hidden />
                )}
              </span>
              <div className="min-w-0">
                <div className="truncate text-label-lg font-medium text-on-surface">
                  {doc.name}
                </div>
                <div className="text-body-sm text-on-surface-variant tabular-nums">
                  {doc.meta}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-gutter-sm">
              {doc.url ? (
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-outline bg-surface-container px-2.5 py-1 text-label-sm font-semibold text-primary hover:bg-surface-container-low"
                >
                  Open
                </a>
              ) : (
                <span className="text-label-sm text-on-surface-variant">
                  Unavailable
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}

function TimelineSection({
  timeline,
}: {
  timeline: DoctorAppointmentTimelineStepApi[];
}) {
  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
      <header className="border-b border-outline pb-gutter-sm">
        <h2 className="text-headline-md font-semibold text-on-surface">
          Appointment Timeline
        </h2>
      </header>
      <ol className="relative ml-2.5 flex flex-col gap-gutter-md border-l border-outline">
        {timeline.map((step) => (
          <li key={step.id} className="relative pl-5">
            <span
              className={`absolute top-1 -left-2 h-4 w-4 rounded-full border-2 border-surface-container ${
                step.complete ? "bg-secondary-mint" : "bg-outline-strong"
              }`}
            />
            <div
              className={`text-label-lg font-medium ${
                step.complete ? "text-on-surface" : "text-on-surface-variant"
              }`}
            >
              {step.title}
            </div>
            <div className="text-body-sm text-on-surface-variant tabular-nums">
              {step.time}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function SidebarSummary({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
      <h2 className="text-title-md font-semibold text-on-surface">
        Schedule Summary
      </h2>
      {[
        ["Date", detail.appointmentDateShort],
        ["Time", detail.timeRange],
        ["Visit Type", detail.consultationTypeLabel],
      ].map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between text-body-sm"
        >
          <span className="text-on-surface-variant">{label}</span>
          <span
            className={`text-label-lg font-medium ${
              label === "Visit Type" ? "text-secondary" : "text-on-surface"
            } tabular-nums`}
          >
            {value}
          </span>
        </div>
      ))}
    </section>
  );
}

function PaymentSidebar({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
      <header className="flex items-center justify-between border-b border-outline pb-gutter-xs">
        <h2 className="text-title-md font-semibold text-on-surface">
          Payment Information
        </h2>
        <span className="inline-flex items-center rounded bg-success-container px-2 py-0.5 text-label-sm font-semibold text-on-success-container">
          {detail.paymentStatus}
        </span>
      </header>
      {(
        [
          { label: "Consultation Fee", value: detail.feeAmount, mono: true },
          { label: "Payment Method", value: detail.paymentMethod, mono: false },
          {
            label: "Transaction Ref",
            value: detail.transactionRef,
            mono: true,
          },
        ] as const
      ).map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between text-body-sm"
        >
          <span className="text-on-surface-variant">{row.label}</span>
          <span
            className={`text-on-surface ${row.mono ? "font-[family-name:var(--font-jetbrains-mono)] text-mono-sm tabular-nums" : "text-label-lg font-medium"}`}
          >
            {row.value}
          </span>
        </div>
      ))}
    </section>
  );
}

function QuickPatient({
  detail,
}: {
  detail: NonNullable<ReturnType<typeof getAppointmentDetail>>;
}) {
  return (
    <section className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-md">
      <h2 className="text-title-md font-semibold text-on-surface">
        Quick Patient Info
      </h2>
      <div className="flex items-center gap-gutter-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-label-sm font-medium text-on-primary-container">
          {detail.initials}
        </span>
        <div className="min-w-0">
          <div className="truncate text-label-lg font-medium text-on-surface">
            {detail.patientName}
          </div>
          <div className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant tabular-nums">
            {detail.patientId} · {detail.gender}, {detail.age.replace(" years", " yrs")}
          </div>
        </div>
      </div>
      <div className="border-t border-outline pt-gutter-xs text-body-sm text-on-surface-variant tabular-nums">
        {detail.phone}
      </div>
    </section>
  );
}