import type { Metadata } from "next";
import { GuildPageHeader } from "@/components/guild/PostList";
import { ProfileForm } from "@/components/guild/ProfileForm";
import { composerData } from "@/lib/guild/page-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit your Guild profile", robots: { index: false } };

export default async function EditProfilePage() {
  const { viewer, institutions } = await composerData();
  return (
    <>
      <GuildPageHeader
        icon="✏️"
        title={viewer ? "Edit your profile" : "Create your Guild profile"}
        subtitle="Everything here is public and optional. Labels like Teacher or Parent are self-declared, not verified."
      />
      <ProfileForm initial={viewer} institutions={institutions} />
    </>
  );
}
