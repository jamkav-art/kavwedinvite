import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type {
  InviteTemplateMeta,
  InviteTemplateProps,
} from "@/types/invite.types";

/**
 * The list of new designs. Each one is its own set of components under
 * components/templates/<slug>/ and shares only the InviteContent shape.
 *
 * The eight original templates are not listed here. They keep working
 * through lib/templates.ts so existing invitations are unaffected.
 */
export const INVITE_TEMPLATES: InviteTemplateMeta[] = [
  {
    slug: "nilavilakku",
    name: "Nilavilakku",
    nativeName: "നിലവിളക്ക്",
    category: "kerala-hindu",
    categoryLabel: "Kerala Hindu",
    tagline:
      "Guests light a brass lamp in an old Kerala house, and its light shows your names carved in the wall.",
  },
];

const COMPONENTS: Record<string, ComponentType<InviteTemplateProps>> = {
  nilavilakku: dynamic(
    () => import("@/components/templates/nilavilakku/Nilavilakku"),
  ),
};

export function getInviteTemplate(slug: string): InviteTemplateMeta | undefined {
  return INVITE_TEMPLATES.find((t) => t.slug === slug);
}

export function getInviteTemplateComponent(
  slug: string,
): ComponentType<InviteTemplateProps> | undefined {
  return COMPONENTS[slug];
}
