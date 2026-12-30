/** Runs before first paint, so returning visitors never see the intro flash. */
export const introGuard = `try{if(sessionStorage.introSeen||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="off"}catch(e){}`;
