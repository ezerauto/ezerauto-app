"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";

import {
  CONTACT_METHODS,
  DESTINATION_OPTIONS,
  FAQ_ITEMS,
  LOCATION_TYPES,
  MUST_HAVE_OPTIONS,
  REQUEST_TYPES,
  SOURCE_TIMELINES,
  TIMELINE_STEPS,
  TITLE_STATUS_OPTIONS,
  TRANSMISSIONS,
  VEHICLE_TYPES,
} from "@/lib/exportRequests/constants";
import type {
  ContactMethodValue,
  DestinationValue,
  MustHaveValue,
  RequestTypeValue,
  VehicleTypeValue,
} from "@/lib/exportRequests/constants";

const parseList = (value: string) =>
  value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

type CommonFormState = {
  full_name: string;
  whatsapp: string;
  email: string;
  honduras_city: string;
  destination_preference: DestinationValue;
  contact_method: ContactMethodValue;
  notes: string;
  consent: boolean;
};

type SourceFormState = {
  vehicle_type: VehicleTypeValue;
  preferred_makes: string;
  preferred_models: string;
  year_min: string;
  year_max: string;
  budget_min: string;
  budget_max: string;
  must_haves: MustHaveValue[];
  transmission: (typeof TRANSMISSIONS)[number]["value"];
  color: string;
  nice_to_have: string;
  examples_links: string;
  timeline: (typeof SOURCE_TIMELINES)[number]["value"];
  example_files: File[];
};

type ShipFormState = {
  vin: string;
  vehicle_year: string;
  vehicle_make: string;
  vehicle_model: string;
  current_location: string;
  location_type: (typeof LOCATION_TYPES)[number]["value"];
  title_status: (typeof TITLE_STATUS_OPTIONS)[number]["value"];
  drivable: boolean;
  pickup_needed: boolean;
  document_files: File[];
  vehicle_files: File[];
};

const createDefaultCommon = (): CommonFormState => ({
  full_name: "",
  whatsapp: "",
  email: "",
  honduras_city: "",
  destination_preference: DESTINATION_OPTIONS[0].value,
  contact_method: CONTACT_METHODS[0].value,
  notes: "",
  consent: false,
});

const createDefaultSource = (): SourceFormState => ({
  vehicle_type: VEHICLE_TYPES[0],
  preferred_makes: "",
  preferred_models: "",
  year_min: "2018",
  year_max: "2023",
  budget_min: "18000",
  budget_max: "40000",
  must_haves: [],
  transmission: TRANSMISSIONS[0].value,
  color: "",
  nice_to_have: "",
  examples_links: "",
  timeline: SOURCE_TIMELINES[0].value,
  example_files: [],
});

const createDefaultShip = (): ShipFormState => ({
  vin: "",
  vehicle_year: "",
  vehicle_make: "",
  vehicle_model: "",
  current_location: "",
  location_type: LOCATION_TYPES[0].value,
  title_status: TITLE_STATUS_OPTIONS[0].value,
  drivable: true,
  pickup_needed: true,
  document_files: [],
  vehicle_files: [],
});

type AttachmentKind = "reference" | "vehicle" | "document";

const uploadAttachment = async (
  requestId: string,
  token: string,
  file: File,
  kind: AttachmentKind,
) => {
  const form = new FormData();
  form.append("file", file);
  form.append("token", token);
  form.append("kind", kind);

  const response = await fetch(`/api/export-requests/${requestId}/attachments`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Unable to upload file");
  }
};

function FilePill({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/80">
      {name}
      <button
        type="button"
        onClick={onRemove}
        className="text-white/60 transition hover:text-white"
        aria-label={`Remove ${name}`}
      >
        ×
      </button>
    </span>
  );
}

export default function HondurasExportExperience() {
  const [requestType, setRequestType] = useState<RequestTypeValue>("SOURCE_VEHICLE");
  const [commonForm, setCommonForm] = useState<CommonFormState>(() => createDefaultCommon());
  const [sourceForm, setSourceForm] = useState<SourceFormState>(() => createDefaultSource());
  const [shipForm, setShipForm] = useState<ShipFormState>(() => createDefaultShip());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);

  const handleScrollToForm = (type: RequestTypeValue) => {
    setRequestType(type);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleCommonChange = (field: keyof CommonFormState, value: string | boolean) => {
    setCommonForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSourceChange = (field: keyof SourceFormState, value: unknown) => {
    setSourceForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleShipChange = (field: keyof ShipFormState, value: unknown) => {
    setShipForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const selectedCopy = useMemo(
    () => REQUEST_TYPES.find((option) => option.value === requestType) ?? REQUEST_TYPES[0],
    [requestType],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setUploadProgress(null);

    if (!commonForm.consent) {
      setErrorMessage("Please acknowledge the pricing consent before submitting.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        request_type: requestType,
        full_name: commonForm.full_name.trim(),
        whatsapp: commonForm.whatsapp.trim(),
        honduras_city: commonForm.honduras_city.trim(),
        destination_preference: commonForm.destination_preference,
        contact_method: commonForm.contact_method,
        notes: commonForm.notes.trim(),
        consent: commonForm.consent,
      };

      const trimmedEmail = commonForm.email.trim();
      if (trimmedEmail) {
        payload.email = trimmedEmail;
      }

      if (requestType === "SOURCE_VEHICLE") {
        const makes = parseList(sourceForm.preferred_makes);
        const models = parseList(sourceForm.preferred_models);

        if (!makes.length || !models.length) {
          throw new Error("Add at least one make and model.");
        }

        payload.vehicle_type = sourceForm.vehicle_type;
        payload.preferred_makes = makes;
        payload.preferred_models = models;
        payload.year_min = sourceForm.year_min;
        payload.year_max = sourceForm.year_max;
        payload.budget_min = sourceForm.budget_min;
        payload.budget_max = sourceForm.budget_max;
        payload.must_haves = sourceForm.must_haves;
        payload.transmission = sourceForm.transmission;
        if (sourceForm.color.trim()) {
          payload.color = sourceForm.color.trim();
        }

        if (sourceForm.nice_to_have.trim()) {
          payload.nice_to_have = sourceForm.nice_to_have.trim();
        }

        payload.examples_links = parseList(sourceForm.examples_links);
        payload.timeline = sourceForm.timeline;
      } else {
        payload.vin = shipForm.vin.trim();
        payload.vehicle_year = shipForm.vehicle_year;
        payload.vehicle_make = shipForm.vehicle_make.trim();
        payload.vehicle_model = shipForm.vehicle_model.trim();
        payload.current_location = shipForm.current_location.trim();
        payload.location_type = shipForm.location_type;
        payload.title_status = shipForm.title_status;
        payload.drivable = shipForm.drivable;
        payload.pickup_needed = shipForm.pickup_needed;
      }

      const response = await fetch("/api/export-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "Unable to submit request");
      }

      const result = await response.json();
      const requestId: string = result.request.id;
      const token: string = result.upload_token;

      const attachmentGroups: Array<{ kind: AttachmentKind; files: File[]; label: string }> = [];

      if (requestType === "SOURCE_VEHICLE" && sourceForm.example_files.length) {
        attachmentGroups.push({
          kind: "reference",
          files: sourceForm.example_files,
          label: "Reference photos",
        });
      }

      if (requestType === "SHIP_OWN_VEHICLE") {
        if (shipForm.document_files.length) {
          attachmentGroups.push({
            kind: "document",
            files: shipForm.document_files,
            label: "Title documents",
          });
        }

        if (shipForm.vehicle_files.length) {
          attachmentGroups.push({
            kind: "vehicle",
            files: shipForm.vehicle_files,
            label: "Vehicle photos",
          });
        }
      }

      for (const group of attachmentGroups) {
        for (const file of group.files) {
          setUploadProgress(`${group.label}: ${file.name}`);
          await uploadAttachment(requestId, token, file, group.kind);
        }
      }

      setSuccessMessage(result.message);
      setUploadProgress(null);
      setCommonForm(createDefaultCommon());
      setSourceForm(createDefaultSource());
      setShipForm(createDefaultShip());
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelection = (
    files: FileList | null,
    type: "source" | "document" | "vehicle",
  ) => {
    const incoming = files ? Array.from(files) : [];

    if (!incoming.length) {
      return;
    }

    if (type === "source") {
      handleSourceChange("example_files", [...sourceForm.example_files, ...incoming]);
    } else if (type === "document") {
      handleShipChange("document_files", [...shipForm.document_files, ...incoming]);
    } else {
      handleShipChange("vehicle_files", [...shipForm.vehicle_files, ...incoming]);
    }
  };

  const removeFile = (type: "source" | "document" | "vehicle", index: number) => {
    if (type === "source") {
      handleSourceChange(
        "example_files",
        sourceForm.example_files.filter((_, i) => i !== index),
      );
    } else if (type === "document") {
      handleShipChange(
        "document_files",
        shipForm.document_files.filter((_, i) => i !== index),
      );
    } else {
      handleShipChange(
        "vehicle_files",
        shipForm.vehicle_files.filter((_, i) => i !== index),
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <section className="px-6 py-20">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row lg:items-end">
          <div className="flex-1 space-y-6">
            <p className="text-sm uppercase tracking-[0.4em] text-emerald-300/80">
              Honduras Vehicle Sourcing & Shipping
            </p>
            <h1 className="text-4xl font-semibold leading-tight text-white md:text-5xl">
              Get your vehicle to Honduras — the right way.
            </h1>
            <p className="text-lg text-white/70 md:text-xl">
              We help buyers source vehicles from the U.S. or ship vehicles they already own. Transparent
              process. Real timelines. Real tracking.
            </p>
          </div>
          <div className="grid flex-1 gap-4 md:grid-cols-2">
            {REQUEST_TYPES.map((option) => (
              <div
                key={option.value}
                className={`rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl transition ${
                  requestType === option.value ? "border-emerald-300/80 bg-white/10" : "hover:border-white/30"
                }`}
              >
                <div className="flex flex-col gap-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.4em] text-white/50">{option.label}</p>
                    <p className="mt-3 text-base text-white/80">{option.description}</p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-black transition hover:bg-emerald-300"
                    onClick={() => handleScrollToForm(option.value)}
                  >
                    {option.value === "SOURCE_VEHICLE" ? "Start Vehicle Request" : "Start Shipping Request"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/5 bg-black/40 px-6 py-16">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-2xl font-semibold text-white">How it works</h2>
            <p className="text-sm text-white/70">No bait-and-switch. We confirm total cost before you commit.</p>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {REQUEST_TYPES.map((option) => (
              <div key={`flow-${option.value}`} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-lg font-semibold text-white">{option.label}</p>
                  <span className="text-xs uppercase tracking-[0.3em] text-white/50">5 STEPS</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-5">
                  {TIMELINE_STEPS[option.value].map((step, index) => (
                    <div key={`${option.value}-${step}`} className="flex flex-col items-start gap-2 rounded-2xl bg-black/40 p-4 text-sm text-white/80">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/20 text-sm font-semibold text-emerald-200">
                        {index + 1}
                      </span>
                      <p>{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section ref={formRef} className="px-6 py-16">
        <div className="mx-auto max-w-5xl rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-white/50">Intake form</p>
              <h2 className="mt-3 text-3xl font-semibold text-white">{selectedCopy.label}</h2>
              <p className="mt-2 text-sm text-white/70">{selectedCopy.description}</p>
            </div>
            <div className="flex gap-3">
              {REQUEST_TYPES.map((option) => (
                <button
                  key={`toggle-${option.value}`}
                  type="button"
                  onClick={() => setRequestType(option.value)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    requestType === option.value
                      ? "bg-emerald-400 text-black"
                      : "border border-white/15 text-white/70 hover:border-white/40"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <form className="mt-8 space-y-10" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm">
                Full name
                <input
                  type="text"
                  required
                  value={commonForm.full_name}
                  onChange={(event) => handleCommonChange("full_name", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                  placeholder="Your name"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm">
                WhatsApp number
                <input
                  type="text"
                  required
                  value={commonForm.whatsapp}
                  onChange={(event) => handleCommonChange("whatsapp", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                  placeholder="+504 ..."
                />
              </label>
              <label className="flex flex-col gap-2 text-sm">
                Email (optional)
                <input
                  type="email"
                  value={commonForm.email}
                  onChange={(event) => handleCommonChange("email", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                  placeholder="you@example.com"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm">
                City in Honduras
                <input
                  type="text"
                  required
                  value={commonForm.honduras_city}
                  onChange={(event) => handleCommonChange("honduras_city", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                  placeholder="San Pedro Sula, La Ceiba..."
                />
              </label>
            </div>

            {requestType === "SOURCE_VEHICLE" ? (
              <div className="space-y-6 rounded-3xl border border-white/10 bg-black/40 p-6">
                <p className="text-base font-semibold text-white">What should we source?</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm">
                    Vehicle type
                    <select
                      value={sourceForm.vehicle_type}
                      onChange={(event) => handleSourceChange("vehicle_type", event.target.value as VehicleTypeValue)}
                      className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    >
                      {VEHICLE_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Timeline
                    <select
                      value={sourceForm.timeline}
                      onChange={(event) => handleSourceChange("timeline", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    >
                      {SOURCE_TIMELINES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Make(s)
                    <input
                      type="text"
                      required
                      value={sourceForm.preferred_makes}
                      onChange={(event) => handleSourceChange("preferred_makes", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      placeholder="Toyota, Honda, Ford"
                    />
                    <span className="text-xs text-white/50">Comma separated</span>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Model(s)
                    <input
                      type="text"
                      required
                      value={sourceForm.preferred_models}
                      onChange={(event) => handleSourceChange("preferred_models", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      placeholder="4Runner, Tacoma, Trailhawk"
                    />
                    <span className="text-xs text-white/50">Comma separated</span>
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-2 text-sm">
                      Year range (min)
                      <input
                        type="number"
                        required
                        value={sourceForm.year_min}
                        min={1990}
                        max={2035}
                        onChange={(event) => handleSourceChange("year_min", event.target.value)}
                        className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-2 text-sm">
                      Year range (max)
                      <input
                        type="number"
                        required
                        value={sourceForm.year_max}
                        min={1990}
                        max={2035}
                        onChange={(event) => handleSourceChange("year_max", event.target.value)}
                        className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-2 text-sm">
                      Budget min (USD)
                      <input
                        type="number"
                        required
                        value={sourceForm.budget_min}
                        min={5000}
                        onChange={(event) => handleSourceChange("budget_min", event.target.value)}
                        className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-2 text-sm">
                      Budget max (USD)
                      <input
                        type="number"
                        required
                        value={sourceForm.budget_max}
                        min={5000}
                        onChange={(event) => handleSourceChange("budget_max", event.target.value)}
                        className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      />
                    </label>
                  </div>
                  <label className="flex flex-col gap-2 text-sm">
                    Transmission
                    <select
                      value={sourceForm.transmission}
                      onChange={(event) => handleSourceChange("transmission", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    >
                      {TRANSMISSIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Color preference (optional)
                    <input
                      type="text"
                      value={sourceForm.color}
                      onChange={(event) => handleSourceChange("color", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <p className="text-sm font-medium text-white">Must-haves</p>
                    <div className="mt-3 grid gap-2">
                      {MUST_HAVE_OPTIONS.map((option) => (
                        <label key={option.value} className="flex items-center gap-2 text-sm text-white/80">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-white/20 bg-black/40"
                            checked={sourceForm.must_haves.includes(option.value)}
                            onChange={() => {
                              const exists = sourceForm.must_haves.includes(option.value);
                              handleSourceChange(
                                "must_haves",
                                exists
                                  ? sourceForm.must_haves.filter((item) => item !== option.value)
                                  : [...sourceForm.must_haves, option.value],
                              );
                            }}
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <label className="flex flex-col gap-2 text-sm">
                    Nice-to-have (optional)
                    <textarea
                      rows={4}
                      value={sourceForm.nice_to_have}
                      onChange={(event) => handleSourceChange("nice_to_have", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      placeholder="Lift kit, panoramic roof, hybrid, etc."
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-2 text-sm">
                  Send examples (links)
                  <textarea
                    rows={3}
                    value={sourceForm.examples_links}
                    onChange={(event) => handleSourceChange("examples_links", event.target.value)}
                    className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    placeholder="Paste Facebook Marketplace or auction links"
                  />
                  <span className="text-xs text-white/50">You can also upload reference images below.</span>
                </label>
                <div>
                  <label className="text-sm font-medium text-white">Upload reference images</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(event) => handleFileSelection(event.target.files, "source")}
                    className="mt-2 block w-full text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-emerald-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black hover:file:bg-emerald-300"
                  />
                  {sourceForm.example_files.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {sourceForm.example_files.map((file, index) => (
                        <FilePill
                          key={`${file.name}-${index}`}
                          name={file.name}
                          onRemove={() => removeFile("source", index)}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="space-y-6 rounded-3xl border border-white/10 bg-black/40 p-6">
                <p className="text-base font-semibold text-white">Tell us about your vehicle</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm">
                    VIN
                    <input
                      type="text"
                      required
                      value={shipForm.vin}
                      onChange={(event) => handleShipChange("vin", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Year
                    <input
                      type="number"
                      required
                      value={shipForm.vehicle_year}
                      min={1990}
                      max={2035}
                      onChange={(event) => handleShipChange("vehicle_year", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Make
                    <input
                      type="text"
                      required
                      value={shipForm.vehicle_make}
                      onChange={(event) => handleShipChange("vehicle_make", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Model
                    <input
                      type="text"
                      required
                      value={shipForm.vehicle_model}
                      onChange={(event) => handleShipChange("vehicle_model", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Current vehicle location (City + State)
                    <input
                      type="text"
                      required
                      value={shipForm.current_location}
                      onChange={(event) => handleShipChange("current_location", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                      placeholder="Houston, TX"
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Where is it right now?
                    <select
                      value={shipForm.location_type}
                      onChange={(event) => handleShipChange("location_type", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    >
                      {LOCATION_TYPES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-2 text-sm">
                    Ownership status
                    <select
                      value={shipForm.title_status}
                      onChange={(event) => handleShipChange("title_status", event.target.value)}
                      className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                    >
                      {TITLE_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex items-center gap-2 text-sm text-white/80">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-white/20 bg-black/40"
                        checked={shipForm.drivable}
                        onChange={(event) => handleShipChange("drivable", event.target.checked)}
                      />
                      Drivable
                    </label>
                    <label className="flex items-center gap-2 text-sm text-white/80">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-white/20 bg-black/40"
                        checked={shipForm.pickup_needed}
                        onChange={(event) => handleShipChange("pickup_needed", event.target.checked)}
                      />
                      Pickup needed
                    </label>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium text-white">Upload title / documents</label>
                    <input
                      type="file"
                      multiple
                      onChange={(event) => handleFileSelection(event.target.files, "document")}
                      className="mt-2 block w-full text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-emerald-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black hover:file:bg-emerald-300"
                    />
                    {shipForm.document_files.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {shipForm.document_files.map((file, index) => (
                          <FilePill
                            key={`${file.name}-${index}`}
                            name={file.name}
                            onRemove={() => removeFile("document", index)}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-white">Upload vehicle photos</label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(event) => handleFileSelection(event.target.files, "vehicle")}
                      className="mt-2 block w-full text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-emerald-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black hover:file:bg-emerald-300"
                    />
                    {shipForm.vehicle_files.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {shipForm.vehicle_files.map((file, index) => (
                          <FilePill
                            key={`${file.name}-${index}`}
                            name={file.name}
                            onRemove={() => removeFile("vehicle", index)}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm">
                Delivery destination preference
                <select
                  value={commonForm.destination_preference}
                  onChange={(event) => handleCommonChange("destination_preference", event.target.value as DestinationValue)}
                  className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                >
                  {DESTINATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm">
                Preferred contact method
                <select
                  value={commonForm.contact_method}
                  onChange={(event) => handleCommonChange("contact_method", event.target.value as ContactMethodValue)}
                  className="rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                >
                  {CONTACT_METHODS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-2 text-sm">
              {requestType === "SHIP_OWN_VEHICLE" ? "Special notes" : "Notes"} (optional)
              <textarea
                rows={4}
                value={commonForm.notes}
                onChange={(event) => handleCommonChange("notes", event.target.value)}
                className="rounded-2xl border border-white/10 bg-black/50 px-4 py-3 text-base text-white focus:border-emerald-300 focus:outline-none"
                placeholder={
                  requestType === "SHIP_OWN_VEHICLE"
                    ? "Modifications, oversized tires, accessories..."
                    : "Budget stretch, trim notes, color priorities..."
                }
              />
            </label>

            <label className="flex items-start gap-3 text-sm text-white/80">
              <input
                type="checkbox"
                checked={commonForm.consent}
                onChange={(event) => handleCommonChange("consent", event.target.checked)}
                className="mt-1 h-5 w-5 rounded border-white/20 bg-black/40"
                required
              />
              <span>
                I understand pricing depends on vehicle + logistics and I’ll be contacted to confirm details.
              </span>
            </label>

            {errorMessage ? (
              <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {errorMessage}
              </div>
            ) : null}
            {successMessage ? (
              <div className="rounded-2xl border border-emerald-400/50 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
                {successMessage}
              </div>
            ) : null}
            {uploadProgress ? (
              <div className="text-sm text-white/70">{uploadProgress}</div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center rounded-full bg-emerald-400 px-8 py-3 text-base font-semibold text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-emerald-400/60"
              >
                {isSubmitting ? "Submitting..." : requestType === "SOURCE_VEHICLE" ? "Start vehicle request" : "Start shipping request"}
              </button>
              <p className="text-xs text-white/60">
                We respond within 1 business day via WhatsApp.
              </p>
            </div>
          </form>
        </div>
      </section>

      <section className="border-t border-white/5 bg-black/60 px-6 py-16">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/20 to-blue-500/10 p-6">
            <p className="text-sm uppercase tracking-[0.4em] text-white/60">How pricing works</p>
            <h3 className="mt-3 text-2xl font-semibold text-white">Transparent, line-by-line quotes</h3>
            <ul className="mt-6 space-y-3 text-white/80">
              <li>• Sourcing: vehicle price + inspections + export logistics</li>
              <li>• Shipping-only: pickup/location + export prep + transport/shipping</li>
              <li>• We confirm total costs before you commit</li>
              <li>• Deposits only after you approve the plan</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <p className="text-sm uppercase tracking-[0.4em] text-white/60">FAQ</p>
            <div className="mt-4 space-y-4">
              {FAQ_ITEMS.map((item) => (
                <details key={item.question} className="rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white/80">
                  <summary className="cursor-pointer text-base text-white">
                    {item.question}
                  </summary>
                  <p className="mt-2 leading-relaxed text-white/70">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
