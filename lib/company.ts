import data from "@/data/company.json";

export type Contact = {
  id: string;
  name: string | null;
  email: string;
  locale: string | null;
  opt_in: boolean;
};

export type Event = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  status: string;
  description: string | null;
  image_url: string | null;
  recurring?: string;
};

export type Branding = {
  logo_url: string;
  logo_wordmark_url: string;
  hero_image_url: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_heading: string;
  font_body: string;
};

export const company = data.company;
export const contacts: Contact[] = data.contacts;
export const events: Event[] = data.events;

export function nextUpcomingEvent(): Event | null {
  const today = new Date().toISOString().slice(0, 10);
  return (
    events
      .filter((e) => e.status === "upcoming" && e.starts_at >= today)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0] ?? null
  );
}
