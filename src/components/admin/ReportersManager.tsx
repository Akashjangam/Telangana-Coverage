"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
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
  const [isCreating, setIsCreating] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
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

  useEffect(() => {
    if (!showCreateModal) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isCreating) {
        setShowCreateModal(false);
        setModalError(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showCreateModal, isCreating]);

  function openCreateModal() {
    setBanner(null);
    setModalError(null);
    setShowCreateModal(true);
  }

  function closeCreateModal() {
    if (isCreating) return;
    setShowCreateModal(false);
    setModalError(null);
  }

  async function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    if (isCreating) return;

    setModalError(null);
    setBanner(null);
    setIsCreating(true);

    try {
      const result = await createReporterAccountAction({
        fullName,
        email,
        password,
        assignedDistrictId,
        phone,
      });

      if (result.status === "error") {
        setModalError(result.message);
        return;
      }

      setFullName("");
      setEmail("");
      setPassword("");
      setPhone("");
      setAssignedDistrictId("");
      setShowCreateModal(false);
      setBanner({ type: "success", text: result.message });
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      setModalError(
        formatAdminError(err, "Unable to provision reporter account.")
      );
    } finally {
      setIsCreating(false);
    }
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Reporters Management
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Provision invite-only reporter accounts, assign districts, and
            manage active permissions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[38px] items-center rounded bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#9E0B22]"
        >
          + Add / Provision Reporter
        </button>
      </div>

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Reporters Table */}
      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {reporters.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Assigned District</th>
                  <th className="px-4 py-3">Articles (Total / Published)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {reporters.map((item) => {
                  const isEditing = editingReporterId === item.profile.id;
                  return (
                    <tr key={item.profile.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                              placeholder="Full name"
                            />
                            <input
                              type="tel"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="w-full rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
                              placeholder="Phone"
                            />
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-[#121212]">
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

                      <td className="px-4 py-3 text-xs text-zinc-600">
                        {isEditing ? (
                          <select
                            value={editDistrictId}
                            onChange={(e) => setEditDistrictId(e.target.value)}
                            className="rounded border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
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

                      <td className="px-4 py-3 text-xs font-bold tabular-nums text-[#121212]">
                        {item.totalArticles} /{" "}
                        <span className="text-emerald-600">
                          {item.publishedArticles} published
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        {isEditing ? (
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-[#121212]">
                            <input
                              type="checkbox"
                              checked={editActive}
                              onChange={(e) => setEditActive(e.target.checked)}
                              className="h-4 w-4 accent-[#C8102E]"
                            />
                            <span>{editActive ? "Active" : "Inactive"}</span>
                          </label>
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleQuickToggleActive(item)}
                            className={cn(
                              "rounded px-2.5 py-0.5 text-[11px] font-bold transition-opacity hover:opacity-85 disabled:opacity-50",
                              item.profile.is_active
                                ? "bg-emerald-600 text-white"
                                : "bg-[#C8102E]/10 text-[#C8102E]"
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
                              className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => setEditingReporterId(null)}
                              className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-bold text-[#121212]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditing(item)}
                            className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-[#121212] hover:border-[#C8102E] hover:text-[#C8102E]"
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
          <div className="p-8 text-center text-sm text-zinc-600">
            No reporter accounts provisioned yet. Click{" "}
            <span className="font-bold text-[#121212]">
              + Add / Provision Reporter
            </span>{" "}
            to create one.
          </div>
        )}
      </div>

      {/* Add / Provision Reporter Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Provision reporter account"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCreateModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-xl">
            <div className="h-1.5 w-full bg-[#C8102E]" />
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h2 className="border-l-4 border-[#C8102E] pl-3 text-base font-extrabold uppercase tracking-wide text-[#121212]">
                  Provision New Reporter
                </h2>
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={closeCreateModal}
                  className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-bold text-[#121212] hover:border-[#C8102E] hover:text-[#C8102E] disabled:opacity-50"
                >
                  Close
                </button>
              </div>

              {modalError && (
                <div
                  role="alert"
                  className="mt-4 rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-semibold text-[#C8102E]"
                >
                  {modalError}
                </div>
              )}

              <form onSubmit={handleCreateSubmit} className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="create-reporter-fullname"
                    className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="create-reporter-fullname"
                    type="text"
                    required
                    disabled={isCreating}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Goud"
                    className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="create-reporter-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                  >
                    Email Address *
                  </label>
                  <input
                    id="create-reporter-email"
                    type="email"
                    required
                    disabled={isCreating}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reporter@telanganacoverage.in"
                    className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="create-reporter-password"
                    className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                  >
                    Temporary Password * (min 8 chars, letter + number)
                  </label>
                  <input
                    id="create-reporter-password"
                    type="password"
                    required
                    minLength={8}
                    disabled={isCreating}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="create-reporter-district"
                      className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                    >
                      Assigned District
                    </label>
                    <select
                      id="create-reporter-district"
                      disabled={isCreating}
                      value={assignedDistrictId}
                      onChange={(e) => setAssignedDistrictId(e.target.value)}
                      className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]"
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
                    <label
                      htmlFor="create-reporter-phone"
                      className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
                    >
                      Phone Number
                    </label>
                    <input
                      id="create-reporter-phone"
                      type="tel"
                      disabled={isCreating}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20 disabled:bg-[#F4F4F5]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-200 pt-4">
                  <button
                    type="button"
                    disabled={isCreating}
                    onClick={closeCreateModal}
                    className="rounded border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-[#121212] hover:bg-[#F4F4F5] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCreating
                      ? "Creating Reporter..."
                      : "Create Reporter Account"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
