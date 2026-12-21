/* little red badges: unread messages, unopened letters, an update waiting */
export const BADGES = "dos:badges";
export const bumpBadges = () => window.dispatchEvent(new Event(BADGES));
