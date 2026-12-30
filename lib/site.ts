// Business facts live here and nowhere else. A channel left as null is not shown on the site.
export const site = {
  name: "Sports Infra India",
  legal: "Sports Infrastructure India",
  url: "https://sportsinfrastructureindia.com",
  /** Digits only, with country code. */
  whatsapp: "918097408897" as string | null,
  phones: ["+91 80974 08897", "+91 91369 78471"],
  email: "sportsinfrastructureindia@gmail.com" as string | null,
  office: "206, K-51, Yogi Nagar,\nBorivali (W), Mumbai 400092",
  factory: "Acrylic coatings,\nVasai, Maharashtra",
};

export const proof = [
  ["70+ projects", "Delivered from Kashmir to Mumbai"],
  ["Own factory", "Acrylic coatings made in-house at Vasai"],
  ["8-layer system", "Acrylic cushion courts over concrete or asphalt"],
  ["Founder-led", "Every project personally supervised"],
  ["Own arena", "We run RUNWAY Pickleball, Andheri East"],
];

export const clients = [
  ["Commercial arenas", "You want courts that earn. We plan the layout, lighting and flow for bookings, build it, and help you run it."],
  ["Housing societies and row houses", "Courts and play areas for shared ground, podiums and small plots, with neighbours and noise in mind."],
  ["Developers", "Sports amenities drawn into the project early, itemised clearly and handed over ready to show buyers."],
  ["Clubhouses", "The full set, indoor and outdoor: courts, gym, games rooms, pool surrounds, play areas and seating."],
  ["Gyms", "Layout, flooring and equipment. Choose imported machines, Indian machines or a mix to suit the budget."],
  ["Stadiums and large arenas", "Playing surface, stands, floodlights and player areas planned as one venue."],
  ["Schools and colleges", "Multi-sport courts, tracks and play zones that several teams can share through the day."],
];

export const finishes = [
  ["Acrylic synthetic", "Pickleball, tennis, basketball, multi-sport", "Weatherproof, with cushioning to suit", "#2a63b8", "acrylic", "86%"],
  ["Artificial turf", "Football, box cricket, hockey, lawns", "Even play all year, low upkeep", "#3f7d35", "turf", "88%"],
  ["PU synthetic", "Basketball, volleyball, handball", "Seamless and shock absorbing", "#c96a2b", "pu", "82%"],
  ["Wooden", "Badminton, squash, basketball halls", "Maple or teak on cushion pads", "#b98549", "wood", "85%"],
  ["PVC", "Indoor badminton, table tennis", "Quick to lay, soft underfoot", "#1f7a5a", "pvc", "47%"],
  ["PP interlocking tiles", "Skating, basketball, rooftops", "Clicks together, drains fast", "#5a4a8a", "tiles", "72%"],
  ["PU athletic track", "Running tracks, jogging loops", "Full PU, sandwich or spray coat", "#a8432f", "track", "58%"],
  ["EPDM rubber", "Children’s play areas, gyms", "Softens falls, any colour or shape", "#0f8a86", "epdm", "97%"],
];

export const process = [
  ["Site visit and feasibility", "We check space, orientation, drainage and budget."],
  ["Layout and 3D design", "A court plan and a 3D view before any work starts."],
  ["Clear BOQ and quote", "Every layer and material itemised."],
  ["Build", "Base, cushion, finish and line marking, supervised on site."],
  ["Handover and support", "Nets, fittings, a care guide and maintenance on call."],
];

export const playform = [
  { name: "Summit Grand", note: "Four towers, ages 3 to 12", src: "/img/playform-summit-grand.webp" },
  { name: "Cross-Fit Rig", note: "Outdoor fitness", src: "/img/playform-crossfit.webp" },
  { name: "Pavilion Gazebo", note: "Site furniture", src: "/img/playform-gazebo.webp" },
];

export const faqs = [
  ["How much space do I need for one pickleball court?", "The court itself is 44 × 20 ft. Plan for at least 60 × 30 ft so players can move behind the baseline. If you have 64 × 34 ft, use it."],
  ["Can you build on a rooftop or podium?", "Often, yes. We first look at the load the slab can take, the waterproofing, drainage and safety netting. Your structural engineer should confirm the load before work starts."],
  ["Can an old court be resurfaced instead of rebuilt?", "If the base is sound, usually. Send photos of the cracks and any places where water stands, and we’ll tell you whether new layers are enough."],
  ["What do you need from me to quote?", "The sport, the size of the space, the city and a few photos. After that we visit, draw the layout and send an itemised BOQ."],
  ["Do you work outside Mumbai?", "Yes. Our projects run from Kashmir to Mumbai. Tell us your city when you get in touch."],
  ["Will you help after the court opens?", "Yes. We offer maintenance on call, and for commercial arenas we can advise on running the venue, because we run one ourselves."],
];

export type Channel = { name: string; detail: string; href: string };

/** Every way to reach the company, carrying the same message where the app allows it. */
export function channels(message: string): Channel[] {
  const out: Channel[] = [];
  const m = encodeURIComponent(message);
  if (site.whatsapp) out.push({ name: "WhatsApp", detail: site.phones[0], href: `https://wa.me/${site.whatsapp}?text=${m}` });
  if (site.email) out.push({ name: "Email", detail: site.email, href: `mailto:${site.email}?subject=${encodeURIComponent("Project enquiry")}&body=${m}` });
  site.phones.forEach((p, i) => out.push({ name: i ? "Call, second line" : "Call", detail: p, href: `tel:${p.replace(/[^+\d]/g, "")}` }));
  return out;
}

/** Sport page, name, playing area, space to allow, usual surface. */
export const sizes = [
  ["pickleball", "Pickleball", "44 × 20 ft", "60 × 30 ft per court, 64 × 34 ft is better", "Acrylic cushion or PP tiles"],
  ["padel", "Padel", "20 × 10 m", "Glass and mesh enclosure, 6 m clear height", "Sand-dressed padel turf"],
  ["football", "Football turf", "40 × 20 m is typical for 5-a-side", "Netting and run-off, sized to your plot", "50 mm turf with sand and rubber infill"],
  ["box-cricket", "Box cricket", "Pitch 20.12 × 3.05 m", "Netted box, sized to your plot", "Sports turf"],
  ["badminton", "Badminton", "13.40 × 6.10 m", "Clear space all round, 9 m height for serious play", "PVC or wooden flooring"],
  ["basketball", "Basketball", "28 × 15 m", "32 × 19 m with 2 m run-off", "Acrylic, PU, wood or PP tiles"],
  ["tennis", "Tennis", "23.77 × 10.97 m", "36.57 × 18.29 m", "Acrylic cushion or turf"],
  ["volleyball", "Volleyball", "18 × 9 m", "24 × 15 m, 7 m clear height", "Acrylic, PU or PVC"],
  ["squash", "Squash", "9.75 × 6.40 m", "5.64 m clear height", "Maple or teak on cushioned battens"],
  ["skating-rink", "Skating rink", "Oval or rectangle, sized to your plot", "Barrier and spectator edge", "Smooth acrylic, PU or PP tiles"],
  ["athletics-track", "Athletics track", "400 m, lanes 1.22 m wide", "177 × 93 m for 8 lanes. Jogging loops fit less", "PU: full, sandwich or spray coat"],
  ["hockey", "Hockey", "91.4 × 55 m", "Run-off on all sides", "Hockey turf over a shock pad"],
];
