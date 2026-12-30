import { site } from "./site";

/** What a visitor has told us, wherever on the page they said it. */
export type Brief = {
  sport?: string; colours?: string; setting?: string; size?: string; place?: string; start?: string; who?: string; name?: string; phone?: string; notes?: string;
};

export const whoOptions = ["Investor or arena owner", "Housing society", "Developer or architect", "School or college", "Club or hotel", "Home owner"];
export const settingOptions = ["Open ground", "Rooftop or terrace", "Podium", "Indoor hall", "Existing court to resurface"];
export const startOptions = ["Within a month", "1 to 3 months", "3 to 6 months", "Just planning"];

export const briefText = (b: Brief) =>
  [
    `Hello ${site.name}, I'd like to discuss a project.`,
    b.sport && `Sport: ${b.sport}`,
    b.colours && `Colours: ${b.colours}`,
    b.setting && `Site: ${b.setting}`,
    b.size && `Space: ${b.size}`,
    b.place && `Location: ${b.place}`,
    b.start && `Start: ${b.start}`,
    b.who && `I am: ${b.who}`,
    b.name && `Name: ${b.name}`,
    b.phone && `Phone: ${b.phone}`,
    b.notes && `Notes: ${b.notes}`,
  ].filter(Boolean).join("\n");
