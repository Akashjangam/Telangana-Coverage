import { ChangePasswordCard } from "@/components/auth/ChangePasswordCard";
import { ProfileEditForm } from "@/components/reporter/ProfileEditForm";
import { getActiveDistricts } from "@/data/taxonomy";
import { requireActiveReporter } from "@/lib/auth/guards";

export default async function ReporterProfilePage() {
  const { profile } = await requireActiveReporter();
  const districts = await getActiveDistricts();
  const assignedDistrict = districts.find(
    (d) => d.id === profile.assigned_district_id
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#121212] sm:text-2xl">
            Reporter Profile
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage your public byline and newsroom contact details.
          </p>
        </div>
      </div>

      {/* Account Metadata Card */}
      <div className="grid grid-cols-1 gap-4 rounded border border-zinc-200 bg-white p-5 sm:grid-cols-3 sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Email Address
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-[#121212]">
            {profile.email}
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Role
          </p>
          <span className="mt-1 inline-block rounded bg-[#C8102E]/10 px-2.5 py-0.5 text-xs font-bold uppercase text-[#C8102E]">
            {profile.role}
          </span>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Assigned District
          </p>
          <p className="mt-1 text-sm font-semibold text-[#121212]">
            {assignedDistrict
              ? `${assignedDistrict.name_en} (${assignedDistrict.name_te})`
              : "All Districts / State"}
          </p>
        </div>
      </div>

      <ProfileEditForm
        initialFullName={profile.full_name}
        initialFullNameTe={profile.full_name_te ?? ""}
        initialAvatarUrl={profile.avatar_url ?? ""}
        initialPhone={profile.phone ?? ""}
        initialBio={profile.bio ?? ""}
      />

      <ChangePasswordCard />
    </div>
  );
}
