import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PreviewShell from "@/components/preview/PreviewShell";
import { INVITE_TEMPLATES, getInviteTemplate } from "@/lib/invite/registry";
import { SAMPLE_COUPLE } from "@/lib/invite/sample-couple";

type DemoPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return INVITE_TEMPLATES.map((template) => ({ slug: template.slug }));
}

export async function generateMetadata({
  params,
}: DemoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const template = getInviteTemplate(slug);
  if (!template) return { title: "Design preview", robots: { index: false } };

  return {
    title: `${template.name} wedding invitation: live preview`,
    description: `${template.tagline} See the ${template.name} design with a sample couple, or try it with your own names.`,
    alternates: { canonical: `/demo/${template.slug}` },
  };
}

/**
 * A public demo of one design with the sample couple.
 * Visitors can also see it with their own names before ordering.
 */
export default async function DemoPage({ params }: DemoPageProps) {
  const { slug } = await params;
  const template = getInviteTemplate(slug);
  if (!template) notFound();

  return <PreviewShell meta={template} sample={SAMPLE_COUPLE} />;
}
