// Business facts live here and nowhere else. A channel left as null is not shown on the site.
export const site = {
  name: "Sports Infra India",
  url: "https://sportsinfrastructureindia.com",
  /** Digits only, with country code, e.g. "919876543210". */
  whatsapp: null as string | null,
  phone: null as string | null,
  email: null as string | null,
  address: null as string | null,
  social: [] as { name: string; url: string }[],
  projects: [] as { name: string; place: string; sport: string; year?: string }[],
};

export type Channel = { name: string; detail: string; href: string };

/** Every way to reach the company, each carrying the same message where the app allows it. */
export function channels(message: string): Channel[] {
  const out: Channel[] = [];
  const m = encodeURIComponent(message);
  if (site.whatsapp) out.push({ name: "WhatsApp", detail: `+${site.whatsapp}`, href: `https://wa.me/${site.whatsapp}?text=${m}` });
  if (site.phone) out.push({ name: "Call", detail: site.phone, href: `tel:${site.phone.replace(/[^+\d]/g, "")}` });
  if (site.email) out.push({ name: "Email", detail: site.email, href: `mailto:${site.email}?subject=${encodeURIComponent("Project enquiry")}&body=${m}` });
  for (const s of site.social) out.push({ name: s.name, detail: "Message us", href: s.url });
  return out;
}
