/** Runs before first paint. The opening plays only on a first, direct visit to the home page, and only with motion allowed. */
export const introGuard = `try{if(/^\\/(index\\.html)?$/.test(location.pathname)&&!location.hash&&!sessionStorage.introSeen&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="on"}catch(e){}`;
