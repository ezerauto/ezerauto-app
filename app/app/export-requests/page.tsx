"use client";

import { useEffect, useMemo, useState } from "react";

import {
  CONTACT_METHODS,
  DESTINATION_OPTIONS,
  MUST_HAVE_OPTIONS,
  REQUEST_STATUS,
  REQUEST_TYPES,
  TITLE_STATUS_OPTIONS,
} from "@/lib/exportRequests/constants";
import type { RequestStatusValue, RequestTypeValue } from "@/lib/exportRequests/constants";
import type { SanitizedExportRequest } from "@/lib/exportRequests/serializers";

const statusColorClasses: Record<RequestStatusValue, string> = {
  NEW: "bg-sky-500/20 text-sky-200",
  CONTACTED: "bg-indigo-500/20 text-indigo-200",
  QUOTE_SENT: "bg-amber-500/20 text-amber-100",
  IN_PROGRESS: "bg-emerald-500/20 text-emerald-100",
  CLOSED: "bg-zinc-500/30 text-zinc-100",
};

type Filters = {
  status: RequestStatusValue | "ALL";
  requestType: RequestTypeValue | "ALL";
  assignedMode: "ALL" | "UNASSIGNED" | "SPECIFIC";
  assignedSearch: string;
};

const defaultFilters: Filters = {
  status: "ALL",
  requestType: "ALL",
  assignedMode: "ALL",
  assignedSearch: "",
};

function formatDate(value: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return formatter.format(new Date(value));
}

function labelForContact(value: string) {
  return CONTACT_METHODS.find((option) => option.value === value)?.label ?? value;
}

function labelForDestination(value: string) {
  return DESTINATION_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function labelForTitleStatus(value: string) {
  return TITLE_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

const actionButtons: Array<{ label: string; status: RequestStatusValue }> = [
  { label: "Mark contacted", status: "CONTACTED" },
  { label: "Send quote", status: "QUOTE_SENT" },
  { label: "Start logistics", status: "IN_PROGRESS" },
  { label: "Close", status: "CLOSED" },
];

export default function ExportRequestsPage() {
  const [requests, setRequests] = useState<SanitizedExportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [assignDraft, setAssignDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectedRequest = requests.find((item) => item.id === selectedId) ?? null;

  const assignedParam = useMemo(() => {
    if (filters.assignedMode === "UNASSIGNED") {
      return "unassigned";
    }
    if (filters.assignedMode === "SPECIFIC" && filters.assignedSearch.trim()) {
      return filters.assignedSearch.trim();
    }
    return undefined;
  }, [filters.assignedMode, filters.assignedSearch]);

  const fetchRequests = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.status !== "ALL") {
        params.set("status", filters.status);
      }
      if (filters.requestType !== "ALL") {
        params.set("request_type", filters.requestType);
      }
      if (assignedParam) {
        params.set("assigned_to", assignedParam);
      }

      const query = params.toString();
      const response = await fetch(`/api/export-requests${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Unable to load export requests");
      }

      const payload = await response.json();
      setRequests(payload.data ?? []);
    } catch (fetchError) {
      setError((fetchError as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.requestType, assignedParam]);

  useEffect(() => {
    if (selectedRequest) {
      setNotesDraft(selectedRequest.internal_notes ?? "");
      setAssignDraft(selectedRequest.assigned_to ?? "");
    } else {
      setNotesDraft("");
      setAssignDraft("");
    }
  }, [selectedRequest]);

  const upsertRequest = (updated: SanitizedExportRequest) => {
    setRequests((prev) =>
      prev.map((request) => (request.id === updated.id ? updated : request)),
    );
  };

  const handleStatusChange = async (status: RequestStatusValue) => {
    if (!selectedRequest) return;
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/export-requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Unable to update status");
      }
      const payload = await response.json();
      upsertRequest(payload.request);
      setSelectedId(payload.request.id);
    } catch (updateError) {
      setError((updateError as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedRequest) return;
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/export-requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigned_to: assignDraft }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Unable to update assignment");
      }
      const payload = await response.json();
      upsertRequest(payload.request);
      setSelectedId(payload.request.id);
    } catch (assignError) {
      setError((assignError as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedRequest) return;
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/export-requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ internal_notes: notesDraft }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Unable to update notes");
      }
      const payload = await response.json();
      upsertRequest(payload.request);
      setSelectedId(payload.request.id);
    } catch (notesError) {
      setError((notesError as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.4em] text-white/50">Staff view</p>
            <h1 className="text-3xl font-semibold text-white">Export requests</h1>
            <p className="text-sm text-white/70">Filters: status, request type, assigned</p>
          </div>
          <button
            type="button"
            onClick={fetchRequests}
            className="inline-flex items-center justify-center rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 transition hover:border-white/50"
          >
            Refresh
          </button>
        </div>

        <div className="grid gap-4 rounded-3xl border border-white/10 bg-black/30 p-4 md:grid-cols-4">
          <label className="text-sm text-white/80">
            Status
            <select
              value={filters.status}
              onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value as Filters["status"] }))}
              className="mt-2 w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white"
            >
              <option value="ALL">All</option>
              {REQUEST_STATUS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-white/80">
            Request type
            <select
              value={filters.requestType}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, requestType: event.target.value as Filters["requestType"] }))
              }
              className="mt-2 w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white"
            >
              <option value="ALL">All</option>
              {REQUEST_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-white/80">
            Assigned filter
            <select
              value={filters.assignedMode}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, assignedMode: event.target.value as Filters["assignedMode"] }))
              }
              className="mt-2 w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white"
            >
              <option value="ALL">All</option>
              <option value="UNASSIGNED">Unassigned</option>
              <option value="SPECIFIC">Specific ID</option>
            </select>
          </label>
          <label className="text-sm text-white/80">
            Assigned to (when specific)
            <input
              type="text"
              value={filters.assignedSearch}
              onChange={(event) => setFilters((prev) => ({ ...prev, assignedSearch: event.target.value }))}
              disabled={filters.assignedMode !== "SPECIFIC"}
              placeholder="UUID or email"
              className="mt-2 w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white disabled:opacity-50"
            />
          </label>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-3xl border border-white/10 bg-black/40">
            <div className="flex items-center justify-between border-b border-white/5 px-6 py-4 text-sm text-white/60">
              <span>{isLoading ? "Loading requests..." : `${requests.length} request(s)`}</span>
            </div>
            <div className="divide-y divide-white/5">
              {requests.map((request) => (
                <button
                  key={request.id}
                  type="button"
                  onClick={() => setSelectedId(request.id)}
                  className={`flex w-full flex-col gap-2 px-6 py-4 text-left transition hover:bg-white/5 ${
                    selectedId === request.id ? "bg-white/10" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 text-sm text-white/70">
                    <span className="text-base font-semibold text-white">{request.name}</span>
                    <span className="text-xs uppercase tracking-[0.3em] text-white/40">
                      {REQUEST_TYPES.find((option) => option.value === request.request_type)?.label}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColorClasses[request.status]}`}>
                      {REQUEST_STATUS.find((option) => option.value === request.status)?.label}
                    </span>
                  </div>
                  <div className="grid gap-2 text-xs text-white/60 sm:grid-cols-3">
                    <span>WhatsApp: {request.whatsapp}</span>
                    <span>City: {request.honduras_city}</span>
                    <span>Destination: {labelForDestination(request.destination_preference)}</span>
                  </div>
                </button>
              ))}

              {!requests.length && !isLoading ? (
                <p className="px-6 py-8 text-sm text-white/60">No requests match the current filters.</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-black/50 p-6">
            {selectedRequest ? (
              <div className="space-y-6">
                <div>
                  <p className="text-sm uppercase tracking-[0.4em] text-white/50">Request</p>
                  <h2 className="text-2xl font-semibold text-white">{selectedRequest.name}</h2>
                  <p className="text-xs text-white/60">{formatDate(selectedRequest.created_at)}</p>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-white/60">
                  <span className={`rounded-full px-3 py-1 ${statusColorClasses[selectedRequest.status]}`}>
                    {REQUEST_STATUS.find((option) => option.value === selectedRequest.status)?.label}
                  </span>
                  <span className="rounded-full border border-white/15 px-3 py-1">
                    {REQUEST_TYPES.find((option) => option.value === selectedRequest.request_type)?.label}
                  </span>
                  {selectedRequest.assigned_to ? (
                    <span className="rounded-full border border-white/15 px-3 py-1">
                      Assigned: {selectedRequest.assigned_to}
                    </span>
                  ) : (
                    <span className="rounded-full border border-white/15 px-3 py-1 text-amber-200">
                      Unassigned
                    </span>
                  )}
                </div>

                <div className="space-y-2 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                  <p className="font-semibold text-white">Customer</p>
                  <p>WhatsApp: {selectedRequest.whatsapp}</p>
                  {selectedRequest.email ? <p>Email: {selectedRequest.email}</p> : null}
                  <p>City in Honduras: {selectedRequest.honduras_city}</p>
                  <p>Delivery: {labelForDestination(selectedRequest.destination_preference)}</p>
                  <p>Preferred contact: {labelForContact(selectedRequest.contact_method)}</p>
                </div>

                {selectedRequest.request_type === "SOURCE_VEHICLE" ? (
                  <div className="space-y-2 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                    <p className="font-semibold text-white">Sourcing details</p>
                    <p>Vehicle type: {selectedRequest.vehicle_type}</p>
                    <p>Makes: {(selectedRequest.preferred_makes ?? []).join(", ") || "—"}</p>
                    <p>Models: {(selectedRequest.preferred_models ?? []).join(", ") || "—"}</p>
                    <p>
                      Year range: {selectedRequest.year_min ?? "?"} - {selectedRequest.year_max ?? "?"}
                    </p>
                    <p>
                      Budget: ${selectedRequest.budget_min?.toLocaleString() ?? "?"} - $
                      {selectedRequest.budget_max?.toLocaleString() ?? "?"}
                    </p>
                    {selectedRequest.must_haves?.length ? (
                      <div>
                        Must-haves:
                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          {selectedRequest.must_haves.map((value) => (
                            <span key={value} className="rounded-full border border-white/20 px-3 py-1">
                              {MUST_HAVE_OPTIONS.find((option) => option.value === value)?.label ?? value}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {selectedRequest.examples_links?.length ? (
                      <div>
                        Examples:
                        <ul className="list-disc pl-5 text-xs">
                          {selectedRequest.examples_links.map((link) => (
                            <li key={link}>
                              <a href={link} target="_blank" rel="noreferrer" className="text-emerald-300 underline">
                                {link}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-2 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                    <p className="font-semibold text-white">Shipping details</p>
                    <p>
                      {selectedRequest.vehicle_year} {selectedRequest.vehicle_make} {selectedRequest.vehicle_model}
                    </p>
                    <p>VIN: {selectedRequest.vin}</p>
                    <p>Location: {selectedRequest.current_location}</p>
                    <p>At: {selectedRequest.location_type}</p>
                    <p>Ownership: {labelForTitleStatus(selectedRequest.title_status ?? "")}</p>
                    <p>Drivable: {selectedRequest.drivable ? "Yes" : "No"}</p>
                    <p>Pickup needed: {selectedRequest.pickup_needed ? "Yes" : "No"}</p>
                  </div>
                )}

                {selectedRequest.photos_urls?.length ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-white">Photos</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {selectedRequest.photos_urls.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-white/20 px-3 py-1 text-emerald-200"
                        >
                          View file
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                {selectedRequest.document_urls?.length ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-white">Documents</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {selectedRequest.document_urls.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-white/20 px-3 py-1 text-emerald-200"
                        >
                          View doc
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                {selectedRequest.notes ? (
                  <div className="space-y-2 text-sm text-white/80">
                    <p className="font-semibold text-white">Client notes</p>
                    <p className="rounded-2xl border border-white/10 bg-black/30 p-3">
                      {selectedRequest.notes}
                    </p>
                  </div>
                ) : null}

                <div className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                  <p className="font-semibold text-white">Internal notes</p>
                  <textarea
                    rows={4}
                    value={notesDraft}
                    onChange={(event) => setNotesDraft(event.target.value)}
                    className="w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSaveNotes}
                    className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-black disabled:opacity-50"
                  >
                    Save notes
                  </button>
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                  <p className="font-semibold text-white">Assignment</p>
                  <input
                    type="text"
                    value={assignDraft}
                    onChange={(event) => setAssignDraft(event.target.value)}
                    placeholder="Staff ID"
                    className="w-full rounded-2xl border border-white/15 bg-black/60 px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleAssign}
                    className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-black disabled:opacity-50"
                  >
                    Assign
                  </button>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-semibold text-white">Status shortcuts</p>
                  <div className="flex flex-wrap gap-3">
                    {actionButtons.map((action) => (
                      <button
                        key={action.status}
                        type="button"
                        onClick={() => handleStatusChange(action.status)}
                        disabled={isSaving}
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                          selectedRequest.status === action.status
                            ? "bg-emerald-400 text-black"
                            : "border border-white/20 text-white/80 hover:border-white/60"
                        } disabled:opacity-40`}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-white/60">Select a request to see details.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
