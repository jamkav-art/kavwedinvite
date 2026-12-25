import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_TEMPLATE, getTemplateBySlug } from "@/lib/templates";
import type { Event as DbEvent, Media } from "@/types/database.types";
import type { TemplateConfig } from "@/types/template.types";
import { APP_URL } from "@/lib/constants";
import { InvitePageContent, type InviteOrder } from "./InvitePageContent.client";

type InvitePageProps = {
  params: { id: string };
};

async function fetchInvite(inviteId: string): Promise<{
  order: InviteOrder;
  events: DbEvent[];
  media: Media[];
}> {
  // Everything returned from here is sent to the guest's browser, so only
  // display fields are passed on. Never return phone, email or payment fields.
  const supabase = createAdminClient();

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, invite_id, couple_name_1, couple_name_2, wedding_date, template_slug, custom_message, status, expires_at",
    )
    .eq("invite_id", inviteId)
    .maybeSingle();

  if (orderError) {
    throw new Error(orderError.message);
  }

  if (!order || !["paid", "active"].includes(order.status)) {
    notFound();
  }

  const expiresAt = order.expires_at ? new Date(order.expires_at) : null;
  if (
    expiresAt &&
    Number.isFinite(expiresAt.getTime()) &&
    expiresAt.getTime() < Date.now()
  ) {
    notFound();
  }

  const [
    { data: events, error: eventsError },
    { data: media, error: mediaError },
  ] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .eq("order_id", order.id)
      .order("event_date", { ascending: true }),
    supabase.from("media").select("*").eq("order_id", order.id),
  ]);

  if (eventsError) throw new Error(eventsError.message);
  if (mediaError) throw new Error(mediaError.message);

  return {
    order: {
      invite_id: order.invite_id,
      couple_name_1: order.couple_name_1,
      couple_name_2: order.couple_name_2,
      wedding_date: order.wedding_date,
      template_slug: order.template_slug,
      custom_message: order.custom_message,
    },
    events: (events ?? []).map((event) => ({
      id: event.id,
      order_id: null,
      event_name: event.event_name,
      event_date: event.event_date,
      event_time: event.event_time,
      venue_name: event.venue_name,
      venue_address: event.venue_address,
      venue_city: event.venue_city,
      venue_map_link: event.venue_map_link,
      created_at: event.created_at,
    })),
    media: (media ?? []).map((item) => ({
      id: item.id,
      order_id: null,
      media_type: item.media_type,
      file_url: item.file_url,
      file_name: item.file_name,
      file_size: null,
      uploaded_at: item.uploaded_at,
    })),
  };
}

export async function generateMetadata({
  params,
}: InvitePageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const { order } = await fetchInvite(id);
    const title = `${order.couple_name_1} & ${order.couple_name_2} — Wedding Invitation`;
    const description = `You're invited to the wedding of ${order.couple_name_1} & ${order.couple_name_2} on ${order.wedding_date}. View events, gallery, and RSVP.`;
    const canonical = new URL(`/invite/${order.invite_id}`, APP_URL).toString();

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        type: "website",
        url: canonical,
        siteName: "WedInviter",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
      robots: {
        index: true,
        follow: false,
      },
    };
  } catch {
    const canonical = new URL(`/invite/${id}`, APP_URL).toString();
    return {
      title: "Wedding Invitation",
      alternates: { canonical },
      robots: { index: false },
    };
  }
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { id } = await params;
  const { order, events, media } = await fetchInvite(id);
  const template = getTemplateBySlug(order.template_slug) ?? DEFAULT_TEMPLATE;

  return (
    <InvitePageContent
      order={order}
      events={events}
      media={media}
      template={template}
    />
  );
}
