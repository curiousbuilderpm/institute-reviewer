import "server-only";
import { flattenSearchParams } from "@/lib/validation";
import { getGuildViewer } from "./identity";
import { guildInstitutionOptions } from "./queries";
import { guildQuerySchema, type GuildQuery } from "./validation";

/** Parses Guild search params defensively (bad values are dropped, never thrown). */
export async function guildQuery(sp: Promise<Record<string, string | string[] | undefined>>): Promise<GuildQuery> {
  return guildQuerySchema.parse(flattenSearchParams(await sp));
}

/** What every page with a composer needs. */
export async function composerData() {
  const [viewer, institutions] = await Promise.all([getGuildViewer(), guildInstitutionOptions()]);
  return {
    viewer,
    composerViewer: viewer
      ? {
          id: viewer.id,
          name: viewer.displayName,
          persona: viewer.personaTag,
          city: viewer.city,
          institutionId: viewer.institutionId,
        }
      : null,
    institutions,
  };
}
