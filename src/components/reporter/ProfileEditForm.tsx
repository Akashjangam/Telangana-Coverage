"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useState, type ChangeEvent } from "react";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import {
  updateReporterProfileFormAction,
  type ProfileUpdateState,
} from "@/lib/reporter/actions";
import { uploadMediaViaApi } from "@/lib/utils/upload-client";

interface ProfileEditFormProps {
  initialFullName: string;
  initialFullNameTe: string;
  initialAvatarUrl: string;
  initialPhone: string;
  initialBio: string;
}

const INITIAL_STATE: ProfileUpdateState = {
  status: "idle",
  message: "",
};

export function ProfileEditForm({
  initialFullName,
  initialFullNameTe,
  initialAvatarUrl,
  initialPhone,
  initialBio,
}: ProfileEditFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateReporterProfileFormAction,
    INITIAL_STATE
  );
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [fullNamePreview, setFullNamePreview] = useState(initialFullName);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    setUploadProgress(0);
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadMediaViaApi(file, {
        folder: "avatars",
        allowVideo: false,
        onProgress: (percent) => setUploadProgress(percent),
      });
      if (!uploaded.ok) {
        setUploadError(uploaded.error);
        return;
      }
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Unable to upload profile photo."
      );
    } finally {
      setUploadingAvatar(false);
      setUploadProgress(0);
    }
  }

  return (
    <form
      action={formAction}
      className="space-y-5 rounded border border-zinc-200 bg-white p-5 sm:p-6"
    >
      <div className="border-b border-zinc-200 pb-3">
        <h2 className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
          Update Reporter Details &amp; Byline Photo
        </h2>
      </div>

      {state.status !== "idle" && state.message && (
        <div
          role="status"
          className={
            state.status === "success"
              ? "rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
              : "rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-medium text-[#C8102E]"
          }
        >
          {state.message}
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="rounded border border-[#C8102E]/40 bg-[#C8102E]/10 px-3.5 py-2.5 text-sm font-medium text-[#C8102E]"
        >
          {uploadError}
        </div>
      )}

      <input type="hidden" name="avatar_url" value={avatarUrl} />

      {/* Circular Profile Photo Upload */}
      <div className="flex flex-wrap items-center gap-4 rounded border border-zinc-200 bg-[#F4F4F5] p-4">
        <div className="aspect-square shrink-0">
          <AuthorAvatar
            name={fullNamePreview || "Reporter"}
            avatarUrl={avatarUrl}
            size="md"
            className="h-20 w-20 text-lg"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#121212]">
            Byline Profile Photo
          </p>
          <p className="text-xs text-zinc-600">
            Square headshot recommended (JPG, PNG, WebP). Shown beside your name
            on published stories.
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="profile-fullname"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            Full Name (English) *
          </label>
          <input
            id="profile-fullname"
            name="full_name"
            type="text"
            required
            defaultValue={initialFullName}
            onChange={(e) => setFullNamePreview(e.target.value)}
            className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
        </div>

        <div>
          <label
            htmlFor="profile-fullname-te"
            className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
          >
            Telugu Name (తెలుగు పేరు)
          </label>
          <input
            id="profile-fullname-te"
            name="full_name_te"
            type="text"
            lang="te"
            defaultValue={initialFullNameTe}
            placeholder="తెలుగు బైలైన్ పేరు (ఐచ్ఛికం)"
            className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="profile-phone"
          className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
        >
          Phone Number
        </label>
        <input
          id="profile-phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          placeholder="+91 98XXXXXXXX"
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <div>
        <label
          htmlFor="profile-bio"
          className="block text-xs font-bold uppercase tracking-wider text-[#121212]"
        >
          Reporter Bio
        </label>
        <textarea
          id="profile-bio"
          name="bio"
          rows={4}
          defaultValue={initialBio}
          placeholder="District beat, journalism experience, and areas of coverage..."
          className="mt-1.5 w-full rounded border border-zinc-200 bg-white px-3.5 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
        />
      </div>

      <button
        type="submit"
        disabled={isPending || uploadingAvatar}
        className="inline-flex items-center gap-1.5 rounded bg-[#C8102E] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>
          {isPending
            ? "Saving..."
            : uploadingAvatar
              ? `Uploading ${uploadProgress}%...`
              : "Save Profile"}
        </span>
      </button>
    </form>
  );
}
