"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { formatAdminError } from "@/lib/admin/error-utils";
import { updateOwnerProfileAction } from "@/lib/admin/settings-feedback-actions";
import { cn } from "@/lib/utils/cn";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";

export interface OwnerProfileInitialData {
  id: string;
  email: string;
  fullName: string;
  fullNameTe: string;
  designation: string;
  avatarUrl: string;
}

interface OwnerProfileFormProps {
  initialProfile: OwnerProfileInitialData;
}

export function OwnerProfileForm({ initialProfile }: OwnerProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [fullNameTe, setFullNameTe] = useState(initialProfile.fullNameTe);
  const [designation, setDesignation] = useState(initialProfile.designation);
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setUploadProgress(0);
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadMediaViaApi(file, {
        folder: "avatars",
        allowVideo: false,
        onProgress: (percent) => setUploadProgress(percent),
      });
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setBanner({
        type: "error",
        text: formatAdminError(err, "Unable to upload profile photo."),
      });
    } finally {
      setUploadingAvatar(false);
      setUploadProgress(0);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (uploadingAvatar) {
      setBanner({
        type: "error",
        text: "Please wait for photo upload to finish before saving.",
      });
      return;
    }

    setBanner(null);
    startTransition(async () => {
      try {
        const result = await updateOwnerProfileAction({
          fullName,
          fullNameTe,
          designation,
          avatarUrl,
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
          text: formatAdminError(err, "Unable to update Editor-in-Chief profile."),
        });
      }
    });
  }

  const inputClass =
    "mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded border border-zinc-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h2 className="text-lg font-extrabold uppercase tracking-wide text-[#121212]">
            Editor-in-Chief / Owner Profile
          </h2>
          <p className="mt-0.5 text-xs text-zinc-600">
            Update your name, title, and profile photo displayed in the Owner
            Console header bar and on stories you author.
          </p>
        </div>

        <span className="rounded bg-[#F4F4F5] px-2.5 py-1 text-xs font-semibold text-zinc-700">
          {initialProfile.email}
        </span>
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

      {/* Circular Profile Photo Upload */}
      <div className="flex flex-wrap items-center gap-4 rounded border border-zinc-200 bg-[#F4F4F5] p-4">
        <div className="aspect-square shrink-0">
          <AuthorAvatar
            name={fullName || "Owner"}
            avatarUrl={avatarUrl}
            size="md"
            className="h-20 w-20 object-cover text-xl"
          />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#121212]">
            Profile Photo
          </p>
          <p className="text-xs text-zinc-600">
            Square portrait recommended (JPG, PNG, WebP). Appears in the command
            bar and article bylines.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#121212] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#C8102E]">
              {uploadingAvatar && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {uploadingAvatar
                  ? `Uploading ${uploadProgress}%`
                  : avatarUrl
                    ? "Replace Photo"
                    : "Upload Photo"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                disabled={uploadingAvatar || isPending}
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                disabled={uploadingAvatar || isPending}
                onClick={() => setAvatarUrl("")}
                className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-bold text-[#121212] hover:border-[#C8102E] hover:text-[#C8102E] disabled:opacity-50"
              >
                Remove Photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="owner-fullname"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            Full Name (English) *
          </label>
          <input
            id="owner-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Akash Jangam"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="owner-fullname-te"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            Full Name (Telugu)
          </label>
          <input
            id="owner-fullname-te"
            type="text"
            lang="te"
            value={fullNameTe}
            onChange={(e) => setFullNameTe(e.target.value)}
            placeholder="తెలుగు పేరు (ఐచ్ఛికం)"
            className={inputClass}
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="owner-designation"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            Designation / Title
          </label>
          <input
            id="owner-designation"
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Founder & Editor-in-Chief"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-zinc-200 pt-4">
        <button
          type="submit"
          disabled={isPending || uploadingAvatar}
          className="inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isPending
              ? "Saving..."
              : uploadingAvatar
                ? `Uploading ${uploadProgress}%...`
                : "Save Editor-in-Chief Profile"}
          </span>
        </button>
      </div>
    </form>
  );
}
