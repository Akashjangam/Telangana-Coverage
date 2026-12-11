"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  createReporterAccountAction,
  updateReporterAccountAction,
} from "@/lib/admin/governance-actions";
import type { AdminReporterSummary } from "@/lib/admin/governance-queries";
import { cn } from "@/lib/utils/cn";
import type { District } from "@/types/database";

interface ReportersManagerProps {
  reporters: AdminReporterSummary[];
  districts: District[];
}

export function ReportersManager({
  reporters,
  districts,
}: ReportersManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReporterId, setEditingReporterId] = useState<string | null>(
    null
  );

  // Create form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [assignedDistrictId, setAssignedDistrictId] = useState("");

  // Inline edit state
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editDistrictId, setEditDistrictId] = useState("");
  const [editActive, setEditActive] = useState(true);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await createReporterAccountAction({
          fullName,
          email,
          password,
          assignedDistrictId,
          phone,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        setFullName("");
        setEmail("");
        setPassword("");
        setPhone("");
        setAssignedDistrictId("");
        setShowCreateModal(false);
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to provision reporter account."),
        });
      }
    });
  }

  function startEditing(item: AdminReporterSummary) {
    setEditingReporterId(item.profile.id);
    setEditName(item.profile.full_name);
    setEditPhone(item.profile.phone ?? "");
    setEditDistrictId(item.profile.assigned_district_id ?? "");
    setEditActive(item.profile.is_active);
    setBanner(null);
  }

  function handleSaveEdit(reporterId: string) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateReporterAccountAction({
          reporterId,
          fullName: editName,
          assignedDistrictId: editDistrictId,
          phone: editPhone,
          isActive: editActive,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        setEditingReporterId(null);
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to update reporter account."),
        });
      }
    });
  }

  function handleQuickToggleActive(item: AdminReporterSummary) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateReporterAccountAction({
          reporterId: item.profile.id,
          fullName: item.profile.full_name,
          assignedDistrictId: item.profile.assigned_district_id ?? "",
          phone: item.profile.phone ?? "",
          isActive: !item.profile.is_active,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to toggle reporter status."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-tc-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-tc-black">
            Reporters Management
          </h1>
          <p className="mt-1 text-sm text-tc-ink-muted">
            Provision invite-only reporter accounts, assign districts, and
            manage active permissions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateModal(true);
            setBanner(null);
          }}
          className="rounded-md bg-tc-red px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-tc-red-dark"
        >
          + Add / Provision Reporter
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded-lg border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-tc-success/40 bg-tc-success/10 text-tc-success"
              : "border-tc-red/40 bg-tc-red/10 text-tc-red"
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Reporters Table */}
      <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-white">
        {reporters.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-tc-border bg-tc-surface text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Assigned District</th>
                  <th className="px-4 py-3">Articles (Total / Published)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tc-border">
                {reporters.map((item) => {
                  const isEditing = editingReporterId === item.profile.id;
                  return (
                    <tr key={item.profile.id}>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full rounded border border-tc-border px-2 py-1 text-xs"
                              placeholder="Full name"
                            />
                            <input
                              type="tel"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="w-full rounded border border-tc-border px-2 py-1 text-xs"
                              placeholder="Phone"
                            />
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-tc-black">
                              {item.profile.full_name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {item.profile.email}
                              {item.profile.phone
                                ? ` • ${item.profile.phone}`
                                : ""}
                            </p>
                          </>
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs text-tc-ink-muted">
                        {isEditing ? (
                          <select
                            value={editDistrictId}
                            onChange={(e) => setEditDistrictId(e.target.value)}
                            className="rounded border border-tc-border bg-white px-2 py-1 text-xs"
                          >
                            <option value="">All / Statewide</option>
                            {districts.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name_en}
                              </option>
                            ))}
                          </select>
                        ) : (
                          item.districtName ?? "Statewide"
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs font-semibold text-tc-black">
                        {item.totalArticles} /{" "}
                        <span className="text-tc-success">
                          {item.publishedArticles} published
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        {isEditing ? (
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            <input
                              type="checkbox"
                              checked={editActive}
                              onChange={(e) => setEditActive(e.target.checked)}
                              className="h-4 w-4 accent-tc-red"
                            />
                            <span>{editActive ? "Active" : "Inactive"}</span>
                          </label>
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleQuickToggleActive(item)}
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-80",
                              item.profile.is_active
                                ? "bg-tc-success/15 text-tc-success"
                                : "bg-tc-red/15 text-tc-red"
                            )}
                          >
                            {item.profile.is_active ? "Active" : "Deactivated"}
                          </button>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSaveEdit(item.profile.id)}
                              className="rounded bg-tc-success px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingReporterId(null)}
                              className="rounded border border-tc-border px-2.5 py-1 text-xs font-semibold text-tc-black"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditing(item)}
                            className="rounded border border-tc-border px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-red hover:text-tc-red"
                          >
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-tc-ink-muted">
            No reporter accounts provisioned yet. Click{" "}
            <span className="font-semibold">+ Add / Provision Reporter</span> to
            create one.
          </div>
        )}
      </div>

      {/* Add / Provision Reporter Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Provision reporter account"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl bg-tc-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-tc-border pb-3">
              <h2 className="text-lg font-bold text-tc-black">
                Provision New Reporter
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded border border-tc-border px-2.5 py-1 text-xs font-semibold text-tc-black hover:border-tc-red"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-tc-black">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Goud"
                  className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-tc-black">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reporter@telanganacoverage.in"
                  className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-tc-black">
                  Temporary Password * (min 8 chars, letter + number)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-tc-black">
                    Assigned District
                  </label>
                  <select
                    value={assignedDistrictId}
                    onChange={(e) => setAssignedDistrictId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-tc-border bg-white px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                  >
                    <option value="">All / Statewide</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name_en} ({d.name_te})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-tc-black">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="mt-1 w-full rounded-md border border-tc-border px-3 py-2 text-sm text-tc-black focus:border-tc-red focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-tc-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-md border border-tc-border px-4 py-2 text-sm font-semibold text-tc-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-md bg-tc-red px-5 py-2 text-sm font-semibold text-white hover:bg-tc-red-dark disabled:opacity-60"
                >
                  {isPending ? "Provisioning..." : "Create Reporter Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
