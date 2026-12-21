/* Where each wallpaper is cropped, so both faces stay on screen: [phone, computer] */
const POS: Record<string, [string, string]> = {
  "069": ["43% 40%", "50% 34%"],
  "014": ["50% 30%", "50% 26%"],
  "053": ["55% 50%", "50% 46%"],
  "038": ["62% 30%", "50% 24%"],
  "042": ["50% 44%", "50% 28%"],
  "056": ["50% 38%", "50% 36%"],
};

export const wallPos = (id: string, desktop: boolean) => (POS[id] ?? ["50% 40%", "50% 35%"])[desktop ? 1 : 0];
