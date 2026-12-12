"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/lib/admin/governance-actions";
import type { AdminCategoryWithCount } from "@/lib/admin/governance-queries";
import { cn } from "@/lib/utils/cn";

interface CategoriesManagerProps {
  categories: AdminCategoryWithCount[];
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [newNameEn, setNewNameEn] = useState("");
  const [newNameTe, setNewNameTe] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newOrder, setNewOrder] = useState(categories.length + 1);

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

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await saveCategoryAction({
          nameEn: newNameEn,
          nameTe: newNameTe,
          slug: newSlug,
          displayOrder: Number(newOrder) || 0,
          isActive: true,
        });

        if (result.status === "error") {
          setBanner({ type: "error", text: result.message });
          return;
        }

        setBanner({ type: "success", text: result.message });
        setNewNameEn("");
        setNewNameTe("");
        setNewSlug("");
        setNewOrder(categories.length + 2);
        router.refresh();
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to create category."),
        });
      }
    });
  }

  function startEdit(cat: AdminCategoryWithCount) {
    setEditingId(cat.id);
    setEditNameEn(cat.name_en);
    setEditNameTe(cat.name_te);
    setEditSlug(cat.slug);
    setEditOrder(cat.display_order);
    setEditActive(cat.is_active);
    setBanner(null);
  }

  function handleSaveEdit(id: string) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveCategoryAction({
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
          text: formatAdminError(err, "Unable to update category."),
        });
      }
    });
  }

  function handleToggleActive(cat: AdminCategoryWithCount) {
    setBanner(null);
    startTransition(async () => {
      try {
        const result = await saveCategoryAction({
          id: cat.id,
          nameEn: cat.name_en,
          nameTe: cat.name_te,
          slug: cat.slug,
          displayOrder: cat.display_order,
          isActive: !cat.is_active,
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
          text: formatAdminError(err, "Unable to toggle category."),
        });
      }
    });
  }

  function handleDelete(cat: AdminCategoryWithCount) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete category "${cat.name_en}"?`)
    ) {
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await deleteCategoryAction(cat.id);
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
          text: formatAdminError(err, "Unable to delete category."),
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            News Categories
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage bilingual Telugu &amp; English categories, display order, and
            active navigation visibility.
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

      {/* Create Category Form */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded border border-zinc-200 bg-white p-4 sm:p-5"
      >
        <h2 className="border-l-4 border-[#C8102E] pl-3 text-xs font-bold uppercase tracking-wide text-[#121212]">
          Add Category
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={newNameEn}
            onChange={(e) => setNewNameEn(e.target.value)}
            placeholder="English Name (e.g. Health)"
            className="rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
          <input
            type="text"
            required
            lang="te"
            value={newNameTe}
            onChange={(e) => setNewNameTe(e.target.value)}
            placeholder="తెలుగు పేరు (ఉదా. ఆరోగ్యం)"
            className="rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
          <input
            type="text"
            required
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
            placeholder="slug (e.g. health)"
            className="rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
          <input
            type="number"
            min={0}
            value={newOrder}
            onChange={(e) => setNewOrder(Number(e.target.value))}
            placeholder="Order"
            className="rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-[#C8102E] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
          >
            + Add Category
          </button>
        </div>
      </form>

      {/* Categories Table */}
      <div className="overflow-hidden rounded border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-[#F4F4F5] text-[11px] font-bold uppercase tracking-wider text-zinc-600">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">English Name</th>
                <th className="px-4 py-3">Telugu Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Articles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {categories.map((cat) => {
                const isEditing = editingId === cat.id;
                return (
                  <tr key={cat.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 text-xs font-bold tabular-nums text-[#121212]">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editOrder}
                          onChange={(e) => setEditOrder(Number(e.target.value))}
                          className="w-16 rounded border border-zinc-200 bg-white px-2 py-1 text-xs focus:border-[#C8102E] focus:outline-none"
                        />
                      ) : (
                        cat.display_order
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
                        cat.name_en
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
                        cat.name_te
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
                        cat.slug
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold tabular-nums text-[#121212]">
                      {cat.articleCount}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={editActive}
                            onChange={(e) => setEditActive(e.target.checked)}
                            className="h-4 w-4 accent-[#C8102E]"
                          />
                          <span>{editActive ? "Active" : "Disabled"}</span>
                        </label>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleActive(cat)}
                          className={cn(
                            "rounded px-2.5 py-0.5 text-[11px] font-bold",
                            cat.is_active
                              ? "bg-emerald-600 text-white"
                              : "bg-zinc-200 text-zinc-700"
                          )}
                        >
                          {cat.is_active ? "Active" : "Disabled"}
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleSaveEdit(cat.id)}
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
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="rounded border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-[#121212] hover:border-[#121212]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDelete(cat)}
                            className="rounded border border-[#C8102E]/40 bg-white px-2.5 py-1 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-white"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
