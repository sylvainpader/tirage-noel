function encode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function decode(value: string) {
  return Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.charCodeAt(0),
  );
}

export async function seal(recipients: number[]) {
  const entries = await Promise.all(
    recipients.map(async (recipient) => {
      const secret = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await crypto.subtle.importKey(
        "raw",
        secret,
        "AES-GCM",
        false,
        ["encrypt"],
      );
      const data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        Uint8Array.of(recipient),
      );
      return {
        code: encode(secret),
        ticket: encode(Uint8Array.of(...iv, ...new Uint8Array(data))),
      };
    }),
  );
  return {
    codes: entries.map((entry) => entry.code),
    tickets: entries.map((entry) => entry.ticket),
  };
}

export async function reveal(
  ticket: string,
  code: string,
): Promise<number | null> {
  try {
    if (!/^[\w-]{22}$/.test(code) || !/^[\w-]{39}$/.test(ticket)) return null;
    const bytes = decode(ticket);
    const key = await crypto.subtle.importKey(
      "raw",
      decode(code),
      "AES-GCM",
      false,
      ["decrypt"],
    );
    const data = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    return new Uint8Array(data)[0] ?? null;
  } catch {
    return null;
  }
}
