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
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Reporter Profile
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Manage your public byline and newsroom contact details.
        </p>
      </div>

      {/* Account Metadata Card */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-tc-border bg-tc-white p-6 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Email Address
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-tc-black">
            {profile.email}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Role
          </p>
          <span className="mt-1 inline-block rounded-full bg-tc-red/10 px-2.5 py-0.5 text-xs font-bold uppercase text-tc-red">
            {profile.role}
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Assigned District
          </p>
          <p className="mt-1 text-sm font-semibold text-tc-black">
            {assignedDistrict
              ? `${assignedDistrict.name_en} (${assignedDistrict.name_te})`
              : "All Districts / State"}
          </p>
        </div>
      </div>

      <ProfileEditForm
        initialFullName={profile.full_name}
        initialPhone={profile.phone ?? ""}
        initialBio={profile.bio ?? ""}
      />

      <ChangePasswordCard />
    </div>
  );
}
