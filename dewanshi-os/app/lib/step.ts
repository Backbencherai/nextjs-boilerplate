// The browser's own steps back. An app that only shows the page in a preview can refuse them;
// then the back button simply isn't ours, and nothing breaks.

type Step = { dos?: string } | null;

export const step = (): Step => {
  try {
    return window.history.state as Step;
  } catch {
    return null;
  }
};

/** one more step to go back from; false if there may not be one */
export function addStep(dos: string): boolean {
  try {
    window.history.pushState({ dos }, "");
    return true;
  } catch {
    return false;
  }
}

export function setStep(dos: string) {
  try {
    window.history.replaceState({ dos }, "");
  } catch {}
}

/** takes what came with the link out of the address bar */
export function plainAddress() {
  try {
    window.history.replaceState(window.history.state, "", location.pathname + location.search);
  } catch {}
}
