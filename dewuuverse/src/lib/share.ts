// Send a little text to Adarsh: the phone's share sheet when there is one,
// otherwise it is copied so it can be pasted into a chat.
export async function shareText(text: string): Promise<"shared" | "copied" | "none"> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "none";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "none";
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older phones, and pages that are not on https
    const t = document.createElement("textarea");
    t.value = text;
    t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      /* then it really can't */
    }
    t.remove();
    return ok;
  }
}

/** a link with a few words: the phone's own share sheet, or the clipboard */
export async function shareLink(text: string, url: string): Promise<"shared" | "copied" | "none"> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "none";
    }
  }
  return (await copyText(`${text}\n${url}`)) ? "copied" : "none";
}
