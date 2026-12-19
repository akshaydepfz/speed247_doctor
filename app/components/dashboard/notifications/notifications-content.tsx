"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  Inbox,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  dismissDoctorNotification,
  fetchDoctorNotifications,
  markDoctorNotificationsRead,
} from "@/lib/api/doctor-notifications";
import { mapApiNotifications } from "@/lib/dashboard/doctor-notification-mapper";
import {
  filterNotifications,
  getCategoryMeta,
  NOTIFICATION_GROUP_LABELS,
  PANEL_NOTIFICATIONS,
  resolveNotificationAction,
  type NotificationFilter,
  type NotificationGroup,
  type PanelNotification,
} from "@/lib/dashboard/mock-notifications-data";
import { useDashboardUi } from "../dashboard-ui-context";

const FILTER_TABS: { id: NotificationFilter; label: string; count?: boolean }[] =
  [
    { id: "all", label: "All", count: true },
    { id: "unread", label: "Unread", count: true },
    { id: "appointments", label: "Appointments" },
    { id: "patients", label: "Patients" },
    { id: "payments", label: "Payments" },
    { id: "system", label: "System" },
  ];

const GROUP_ORDER: NotificationGroup[] = ["today", "yesterday", "earlier"];

export function NotificationsContent() {
  const { globalSearch } = useDashboardUi();
  const [notifications, setNotifications] = useState<PanelNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<NotificationFilter>("all");
  const [dateFilter, setDateFilter] = useState<"all" | NotificationGroup>("all");
  const [localSearch, setLocalSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PanelNotification | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorNotifications();
    if (result.kind === "success") {
      const items = mapApiNotifications(result.data.notifications);
      setNotifications(items);
      setSelectedId((current) => current || items[0]?.id || "");
      setLoading(false);
      return;
    }
    if (result.code === "not_configured") {
      setNotifications(PANEL_NOTIFICATIONS);
      setSelectedId(PANEL_NOTIFICATIONS[0]?.id ?? "");
      setLoading(false);
      return;
    }
    setNotifications([]);
    setLoadError(result.message);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const searchTerm = [globalSearch, localSearch].filter(Boolean).join(" ");

  const filtered = useMemo(
    () =>
      filterNotifications(notifications, {
        categoryFilter,
        dateFilter,
        searchTerm,
      }),
    [categoryFilter, dateFilter, notifications, searchTerm],
  );

  const unreadCount = notifications.filter((n) => n.unread).length;

  const selected =
    notifications.find((n) => n.id === selectedId) ??
    filtered[0] ??
    null;

  useEffect(() => {
    if (filtered.length === 0) return;
    if (!filtered.some((n) => n.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function selectNotification(id: string) {
    setSelectedId(id);
    const target = notifications.find((item) => item.id === id);
    if (!target?.unread) return;
    setNotifications((items) =>
      items.map((item) =>
        item.id === id ? { ...item, unread: false } : item,
      ),
    );
    void markDoctorNotificationsRead({ ids: [id] });
  }

  async function toggleRead(id: string) {
    const target = notifications.find((item) => item.id === id);
    if (!target) return;

    if (target.unread) {
      setNotifications((items) =>
        items.map((item) =>
          item.id === id ? { ...item, unread: false } : item,
        ),
      );
      const result = await markDoctorNotificationsRead({ ids: [id] });
      if (result.kind !== "success") {
        setNotifications((items) =>
          items.map((item) =>
            item.id === id ? { ...item, unread: true } : item,
          ),
        );
        setToast(result.message);
      }
      return;
    }

    setNotifications((items) =>
      items.map((item) => (item.id === id ? { ...item, unread: true } : item)),
    );
  }

  async function markAllRead() {
    setNotifications((items) => items.map((item) => ({ ...item, unread: false })));
    const result = await markDoctorNotificationsRead({ all: true });
    if (result.kind === "success") {
      setToast("All notifications marked as read");
      return;
    }
    void loadNotifications();
    setToast(result.message);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setNotifications((items) => items.filter((n) => n.id !== id));
    setDeleteTarget(null);
    setToast("Notification deleted");
    const result = await dismissDoctorNotification(id);
    if (result.kind !== "success") {
      void loadNotifications();
      setToast(result.message);
    }
  }

  function resetFilters() {
    setCategoryFilter("all");
    setDateFilter("all");
    setLocalSearch("");
  }

  return (
    <>
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <NotificationsHeader
          unreadCount={unreadCount}
          onOpenSettings={() => setSettingsOpen(true)}
          onMarkAllRead={markAllRead}
          markAllDisabled={unreadCount === 0}
        />

        <FilterToolbar
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          dateFilter={dateFilter}
          onDateChange={setDateFilter}
          localSearch={localSearch}
          onSearchChange={setLocalSearch}
          totalCount={notifications.length}
          unreadCount={unreadCount}
        />

        {loadError ? (
          <div className="rounded-md border border-outline bg-surface-container p-gutter-md text-body-sm text-on-surface-variant">
            Could not load notifications: {loadError}{" "}
            <button
              type="button"
              onClick={() => void loadNotifications()}
              className="font-medium text-primary hover:underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
            <p className="text-body-sm text-on-surface-variant">
              Loading notifications…
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          <section
            aria-label="Notification Feed"
            className="flex min-w-0 flex-col gap-gutter-lg lg:col-span-7 xl:col-span-8"
          >
            {!loading && filtered.length === 0 ? (
              <EmptyState onReset={resetFilters} />
            ) : null}
            {!loading && filtered.length > 0 ? (
              <div className="flex flex-col gap-gutter-lg">
                {GROUP_ORDER.map((group) => {
                  const items = filtered.filter((n) => n.group === group);
                  if (items.length === 0) return null;
                  return (
                    <NotificationGroupBlock
                      key={group}
                      label={NOTIFICATION_GROUP_LABELS[group]}
                      count={items.length}
                      items={items}
                      selectedId={selectedId}
                      onSelect={selectNotification}
                      onToggleRead={toggleRead}
                      onDelete={setDeleteTarget}
                    />
                  );
                })}
              </div>
            ) : null}
          </section>

          <aside
            aria-label="Notification Details"
            className="min-w-0 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4"
          >
            <NotificationDetailPanel
              notification={selected}
              onToggleRead={() => selected && toggleRead(selected.id)}
              onDelete={() => selected && setDeleteTarget(selected)}
            />
          </aside>
        </div>
      </main>

      {settingsOpen ? (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          onSave={() => {
            setSettingsOpen(false);
            setToast("Notification preferences saved");
          }}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteModal
          title={deleteTarget.title}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      ) : null}

      {toast ? <Toast message={toast} /> : null}
    </>
  );
}

function NotificationsHeader({
  unreadCount,
  onOpenSettings,
  onMarkAllRead,
  markAllDisabled,
}: {
  unreadCount: number;
  onOpenSettings: () => void;
  onMarkAllRead: () => void;
  markAllDisabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h1 className="text-headline-lg font-semibold text-on-surface">
            Notifications
          </h1>
          {unreadCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 text-label-sm font-semibold text-on-secondary-container tabular-nums">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary-mint" />
              {unreadCount} unread
            </span>
          ) : null}
        </div>
        <p className="text-body-md text-on-surface-variant">
          Stay updated on your clinic appointments, patients, and account
          activity.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-gutter-xs rounded border border-outline bg-surface-container px-3 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
        >
          <SlidersHorizontal className="h-4 w-4 text-on-surface-variant" />
          Notification Settings
        </button>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={markAllDisabled}
          className="inline-flex items-center gap-gutter-xs rounded bg-primary px-3.5 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4" />
          Mark All as Read
        </button>
      </div>
    </div>
  );
}

function FilterToolbar({
  categoryFilter,
  onCategoryChange,
  dateFilter,
  onDateChange,
  localSearch,
  onSearchChange,
  totalCount,
  unreadCount,
}: {
  categoryFilter: NotificationFilter;
  onCategoryChange: (value: NotificationFilter) => void;
  dateFilter: "all" | NotificationGroup;
  onDateChange: (value: "all" | NotificationGroup) => void;
  localSearch: string;
  onSearchChange: (value: string) => void;
  totalCount: number;
  unreadCount: number;
}) {
  return (
    <section
      aria-label="Notification Filters"
      className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-sm md:p-gutter-md lg:flex-row lg:items-center lg:justify-between"
    >
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Filter notifications by category"
      >
        {FILTER_TABS.map((tab) => {
          const active = categoryFilter === tab.id;
          const count =
            tab.id === "all"
              ? totalCount
              : tab.id === "unread"
                ? unreadCount
                : null;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(tab.id)}
              className={`rounded px-3 py-1.5 text-label-lg font-medium transition-colors ${
                active
                  ? "bg-secondary-container text-on-secondary-container"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              {tab.label}
              {count != null ? (
                <span className="ml-1 text-label-sm tabular-nums">{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col items-stretch gap-gutter-sm sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notifications, IDs..."
            aria-label="Search notifications"
            className="w-full rounded border border-outline bg-surface-container-low py-1.5 pr-3 pl-9 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by date range"
          value={dateFilter}
          onChange={(e) =>
            onDateChange(e.target.value as typeof dateFilter)
          }
          className="rounded border border-outline bg-surface-container px-3 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none"
        >
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="earlier">Earlier</option>
        </select>
      </div>
    </section>
  );
}

function NotificationGroupBlock({
  label,
  count,
  items,
  selectedId,
  onSelect,
  onToggleRead,
  onDelete,
}: {
  label: string;
  count: number;
  items: PanelNotification[];
  selectedId: string;
  onSelect: (id: string) => void;
  onToggleRead: (id: string) => void;
  onDelete: (item: PanelNotification) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
          {label}
        </h2>
        <span className="text-label-sm text-on-surface-variant tabular-nums">
          {count}
        </span>
      </div>
      <div className="divide-y divide-outline overflow-hidden rounded-md border border-outline bg-surface-container">
        {items.map((item) => (
          <NotificationRow
            key={item.id}
            item={item}
            selected={item.id === selectedId}
            onSelect={() => onSelect(item.id)}
            onToggleRead={() => onToggleRead(item.id)}
            onDelete={() => onDelete(item)}
          />
        ))}
      </div>
    </div>
  );
}

function NotificationRow({
  item,
  selected,
  onSelect,
  onToggleRead,
  onDelete,
}: {
  item: PanelNotification;
  selected: boolean;
  onSelect: () => void;
  onToggleRead: () => void;
  onDelete: () => void;
}) {
  const meta = getCategoryMeta(item);
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex w-full items-start gap-gutter-md p-gutter-md text-left transition-colors ${
        selected
          ? "bg-secondary-container/40"
          : item.unread
            ? "bg-surface-container-low/70 hover:bg-surface-container-low"
            : "bg-surface-container hover:bg-surface-container-low"
      }`}
    >
      {item.unread ? (
        <span
          className="absolute top-0 bottom-0 left-0 w-1 bg-secondary"
          aria-hidden
        />
      ) : null}
      <div
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${meta.iconClass}`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-label-lg font-medium text-on-surface">
              {item.title}
            </span>
            {item.unread ? (
              <span className="rounded-full bg-secondary-container px-2 py-0.5 text-label-sm font-semibold text-on-secondary-container">
                New
              </span>
            ) : null}
          </div>
          <span className="shrink-0 text-label-sm whitespace-nowrap text-on-surface-variant tabular-nums">
            {item.timeAgo}
          </span>
        </div>
        <p className="line-clamp-2 text-body-sm text-on-surface-variant">
          {item.summary}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded px-2 py-0.5 text-label-sm font-semibold ${meta.badgeClass}`}
            >
              {item.eventType}
            </span>
            {item.appointmentId ? (
              <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant">
                #{item.appointmentId}
              </span>
            ) : null}
          </div>
          <RowActions
            item={item}
            onToggleRead={onToggleRead}
            onDelete={onDelete}
          />
        </div>
      </div>
    </button>
  );
}

function RowActions({
  item,
  onToggleRead,
  onDelete,
}: {
  item: PanelNotification;
  onToggleRead: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        title={item.unread ? "Mark as Read" : "Mark as Unread"}
        onClick={(e) => {
          e.stopPropagation();
          onToggleRead();
        }}
        className="inline-flex items-center gap-1 rounded border border-transparent px-2 py-1 text-label-sm font-medium text-on-surface-variant hover:border-outline hover:bg-surface-container hover:text-on-surface"
      >
        <Check className="h-3.5 w-3.5" />
        <span>{item.unread ? "Mark Read" : "Mark Unread"}</span>
      </button>
      <button
        type="button"
        aria-label="Delete notification"
        title="Delete"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="inline-flex h-7 w-7 items-center justify-center rounded text-on-surface-variant hover:bg-error-container hover:text-error"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function NotificationDetailPanel({
  notification,
  onToggleRead,
  onDelete,
}: {
  notification: PanelNotification | null;
  onToggleRead: () => void;
  onDelete: () => void;
}) {
  if (!notification) {
    return (
      <DetailEmptyState />
    );
  }

  const meta = getCategoryMeta(notification);
  const actionHref = resolveNotificationAction(notification);

  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface-container">
      <div className="flex items-center justify-between gap-gutter-sm border-b border-outline bg-surface-container-low/50 px-gutter-lg py-gutter-md">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex items-center rounded px-2 py-0.5 text-label-sm font-semibold ${meta.badgeClass}`}
          >
            {notification.eventType}
          </span>
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-mono-sm text-on-surface-variant">
            {notification.id}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-label-sm font-semibold ${
            notification.unread
              ? "bg-secondary-container text-on-secondary-container"
              : "bg-surface-container-high text-on-surface"
          }`}
        >
          {notification.unread ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-secondary-mint" />
              Unread
            </>
          ) : (
            "Read"
          )}
        </span>
      </div>

      <div className="flex flex-col gap-gutter-md p-gutter-lg">
        <div className="min-w-0">
          <h2 className="truncate text-title-md font-semibold text-on-surface">
            {notification.title}
          </h2>
          <span className="text-body-sm text-on-surface-variant tabular-nums">
            {notification.createdAt}
          </span>
        </div>
        <p className="text-body-md leading-relaxed text-on-surface">
          {notification.message}
        </p>
        <DetailMetaCard notification={notification} />
      </div>

      <div className="flex flex-col gap-gutter-sm px-gutter-lg pb-gutter-lg">
        <Link
          href={actionHref}
          className="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
        >
          <span>{notification.actionLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            onClick={onToggleRead}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
          >
            {notification.unread ? (
              <Check className="h-4 w-4 text-on-surface-variant" />
            ) : (
              <Mail className="h-4 w-4 text-on-surface-variant" />
            )}
            <span>{notification.unread ? "Mark as Read" : "Mark Unread"}</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-2 text-label-lg font-medium text-error hover:bg-error-container"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailEmptyState() {
  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface-container">
      <div className="flex flex-col items-center gap-gutter-sm p-gutter-lg text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-surface-container-low text-on-surface-variant">
          <Inbox className="h-4 w-4" />
        </div>
        <span className="text-label-lg font-medium text-on-surface">
          No notification selected
        </span>
        <span className="text-body-sm text-on-surface-variant">
          Select any notification from the feed to inspect full clinic details.
        </span>
      </div>
    </div>
  );
}

function DetailMetaCard({ notification }: { notification: PanelNotification }) {
  return (
    <div className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container-low p-gutter-md">
      <MetaRow label="Clinic Location" value={notification.clinicLocation} />
      {notification.patientName && notification.patientId ? (
        <MetaLinkRow
          label="Related Patient"
          href={`/patients/${encodeURIComponent(notification.patientId)}`}
          value={`${notification.patientName} (${notification.patientId})`}
        />
      ) : null}
      {notification.appointmentId ? (
        <MetaLinkRow
          label="Appointment ID"
          href={`/appointments/${encodeURIComponent(notification.appointmentId)}`}
          value={`#${notification.bookingId ?? notification.appointmentId}`}
          mono
        />
      ) : null}
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm">
      <span className="text-label-sm text-on-surface-variant">{label}</span>
      <span className="text-right text-label-lg font-medium text-on-surface">
        {value}
      </span>
    </div>
  );
}

function MetaLinkRow({
  label,
  href,
  value,
  mono = false,
}: {
  label: string;
  href: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <>
      <div className="border-t border-outline" />
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="text-label-sm text-on-surface-variant">{label}</span>
        <Link
          href={href}
          className={`text-right text-label-lg font-medium text-primary hover:underline ${mono ? "font-[family-name:var(--font-jetbrains-mono)] text-mono-sm" : ""}`}
        >
          {value}
        </Link>
      </div>
    </>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm rounded-md border border-outline bg-surface-container p-gutter-xl text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-outline bg-surface-container-low text-on-surface-variant">
        <BellOff className="h-5 w-5" />
      </div>
      <h2 className="text-title-md font-semibold text-on-surface">
        No notifications found
      </h2>
      <p className="max-w-md text-body-md text-on-surface-variant">
        You are all caught up. Try adjusting your filters or search query to view
        earlier clinic activity.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-gutter-xs inline-flex items-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-1.5 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset Filters
      </button>
    </div>
  );
}

function SettingsModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: () => void;
}) {
  const [prefs, setPrefs] = useState({
    appointments: true,
    checkins: true,
    payments: true,
    system: true,
  });

  const rows = [
    {
      key: "appointments" as const,
      title: "New & Rescheduled Appointments",
      description:
        "Immediate panel alerts when patients book, reschedule, or cancel clinic visits.",
    },
    {
      key: "checkins" as const,
      title: "Reception Patient Check-ins",
      description:
        "Notify when a scheduled patient checks in at the clinic front desk.",
    },
    {
      key: "payments" as const,
      title: "Payment & Settlement Updates",
      description:
        "Alerts for completed clinic consultation payments and payout batches.",
    },
    {
      key: "system" as const,
      title: "System & Compliance Notices",
      description:
        "Audit summaries, schedule exports, and clinic policy updates.",
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-outline bg-surface-container shadow-sm">
        <SettingsModalHeader onClose={onClose} />
        <div className="flex flex-col gap-gutter-md p-gutter-lg">
          {rows.map((row, index) => (
            <div key={row.key} className="flex flex-col gap-gutter-md">
              {index > 0 ? <div className="border-t border-outline" /> : null}
              <label className="flex cursor-pointer items-start justify-between gap-gutter-md">
                <div className="flex flex-col">
                  <span className="text-label-lg font-medium text-on-surface">
                    {row.title}
                  </span>
                  <span className="text-body-sm text-on-surface-variant">
                    {row.description}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[row.key]}
                  onChange={(e) =>
                    setPrefs((current) => ({
                      ...current,
                      [row.key]: e.target.checked,
                    }))
                  }
                  className="mt-0.5 rounded border-outline-strong text-primary focus:ring-primary"
                />
              </label>
            </div>
          ))}
        </div>
        <SettingsModalFooter onClose={onClose} onSave={onSave} />
      </div>
    </div>
  );
}

function SettingsModalHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
      <div>
        <h2
          id="settings-modal-title"
          className="text-title-md font-semibold text-on-surface"
        >
          Notification Preferences
        </h2>
        <span className="text-body-sm text-on-surface-variant">
          Configure clinic-visit alerts for Dr. Sarah Jenkins
        </span>
      </div>
      <button
        type="button"
        aria-label="Close settings"
        onClick={onClose}
        className="flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function SettingsModalFooter({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
      <button
        type="button"
        onClick={onClose}
        className="rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSave}
        className="rounded bg-primary px-3.5 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal"
      >
        Save Preferences
      </button>
    </div>
  );
}

function DeleteModal({
  title,
  onCancel,
  onConfirm,
}: {
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="flex w-full max-w-md flex-col gap-gutter-md rounded-lg border border-outline bg-surface-container p-gutter-lg shadow-sm">
        <div className="flex items-start gap-gutter-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error-container text-error">
            <Trash2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2
              id="delete-modal-title"
              className="text-title-md font-semibold text-on-surface"
            >
              Delete notification?
            </h2>
            <p className="text-body-md text-on-surface-variant">
              This will permanently remove &quot;
              <span className="font-medium text-on-surface">{title}</span>
              &quot; from your notification feed.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-outline bg-surface-container px-3.5 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-error px-3.5 py-2 text-label-lg font-medium text-on-error hover:bg-error/90"
          >
            Delete Notification
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-md bg-dark-teal px-4 py-2.5 text-label-lg font-medium text-on-primary shadow-sm">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-highlight-mint" />
      <span>{message}</span>
    </div>
  );
}