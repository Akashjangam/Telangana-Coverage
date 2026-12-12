"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import { updateDistrictAction } from "@/lib/admin/governance-actions";
import type { AdminDistrictWithCount } from "@/lib/admin/governance-queries";
import { cn } from "@/lib/utils/cn";

interface DistrictsManagerProps {
  districts: AdminDistrictWithCount[];
}

export function DistrictsManager({ districts }: DistrictsManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameEn, setEditNameEn] = useState("");
  const [editNameTe, setEditNameTe] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editOrder, setEditOrder] = useState(0);
  const [editActive, setEditActive] = useState(true);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function startEdit(dist: AdminDistrictWithCount) {
    setEditingId(dist.id);
    setEditNameEn(dist.name_en);
    setEditNameTe(dist.name_te);
    setEditSlug(dist.slug);
    setEditOrder(dist.display_order);
    setEditActive(dist.is_active);
    setBanner(null);
  }

  function handleSave(id: string) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateDistrictAction({
          id,
          nameEn: editNameEn,
          nameTe: editNameTe,
          slug: editSlug,
          displayOrder: Number(editOrder) || 0,
          isActive: editActive,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        setEditingId(null);
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to update district."),
        });
      }
    });
  }

  function handleToggle(dist: AdminDistrictWithCount) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateDistrictAction({
          id: dist.id,
          nameEn: dist.name_en,
          nameTe: dist.name_te,
          slug: dist.slug,
          displayOrder: dist.display_order,
          isActive: !dist.is_active,
        });

        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to toggle district."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Telangana 33 Districts Governance
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Edit bilingual Telugu/English district labels, slugs, display order,
            and enable or disable districts across the portal.
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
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

      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        {districts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">English Name</th>
                  <th className="px-4 py-3">Telugu Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Articles</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {districts.map((dist) => {
                  const isEditing = editingId === dist.id;
                  return (
                    <tr key={dist.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 text-xs font-bold tabular-nums text-[#121212]">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={editOrder}
                            onChange={(e) =>
                              setEditOrder(Number(e.target.value))
                            }
                            className="w-14 rounded border border-zinc-200 bg-white px-2 py-1 text-xs focus:border-[#C8102E] focus:outline-none"
                          />
                        ) : (
                          dist.display_order
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#121212]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editNameEn}
                            onChange={(e) => setEditNameEn(e.target.value)}
                            className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs focus:border-[#C8102E] focus:outline-none"
                          />
                        ) : (
                          dist.name_en
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-600" lang="te">
                        {isEditing ? (
                          <input
                            type="text"
                            lang="te"
                            value={editNameTe}
                            onChange={(e) => setEditNameTe(e.target.value)}
                            className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs focus:border-[#C8102E] focus:outline-none"
                          />
                        ) : (
                          dist.name_te
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editSlug}
                            onChange={(e) =>
                              setEditSlug(e.target.value.toLowerCase())
                            }
                            className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs focus:border-[#C8102E] focus:outline-none"
                          />
                        ) : (
                          dist.slug
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold tabular-nums text-[#121212]">
                        {dist.articleCount}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEditing ? editActive : dist.is_active}
                          disabled={isPending}
                          onClick={() =>
                            isEditing
                              ? setEditActive((prev) => !prev)
                              : handleToggle(dist)
                          }
                          className={cn(
                            "rounded px-3 py-0.5 text-[11px] font-bold transition-colors",
                            (isEditing ? editActive : dist.is_active)
                              ? "bg-emerald-600 text-white"
                              : "bg-zinc-200 text-zinc-700"
                          )}
                        >
                          {(isEditing ? editActive : dist.is_active)
                            ? "Active"
                            : "Disabled"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSave(dist.id)}
                              className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded border border-zinc-200 px-2.5 py-1 text-xs font-bold text-[#121212]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(dist)}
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
            No districts found in Supabase yet. Run{" "}
            <code className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs">
              supabase/seed.sql
            </code>{" "}
            to populate all 33 Telangana districts.
          </div>
        )}
      </div>
    </div>
  );
}
