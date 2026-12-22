/* Text that is drawn into a picture has to wait for its font.

   next/font puts a "… Fallback" face behind every font, made from Arial or Times New Roman. A device
   without those, an Android phone for one, can't load it, and that one failure ends the wait for the
   real font as well. So only the real one is asked for, with the letters it has to draw. */

export const loadFont = (font: string, text?: string): Promise<unknown> => document.fonts.load(font.split(",")[0], text).catch(() => []);
