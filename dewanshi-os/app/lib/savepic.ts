/* A picture leaves the site: into her photos, or straight into a chat. */

export const canSendPictures = () => {
  try {
    return !!navigator.canShare?.({ files: [new File([new Uint8Array(1)], "a.jpg", { type: "image/jpeg" })] });
  } catch {
    return false;
  }
};

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** the phone's share sheet when there is one, otherwise it is saved */
export async function sendPicture(blob: Blob, name: string, text?: string): Promise<"sent" | "saved" | "none"> {
  const file = new File([blob], name, { type: blob.type || "image/jpeg" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], ...(text ? { text } : {}) });
      return "sent";
    }
  } catch (e) {
    if ((e as DOMException)?.name === "AbortError") return "none";
  }
  download(blob, name);
  return "saved";
}
