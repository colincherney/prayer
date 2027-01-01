// What is on the phone is often in memory too: read once, and kept until the app is closed. When an account is deleted
// and its things are taken off the phone (clearPhone.ts), that has to go with them, or the next account would find it.
//
// Whoever keeps something in memory says here how it is let go. This file imports nothing, so that anybody can use it.

const all = new Set<() => void>();

/** Call once, when the file is loaded. `let go`: puts everything back as it is when the app has just been opened. */
export function onForget(letGo: () => void): void {
  all.add(letGo);
}

export function forgetAll(): void {
  for (const letGo of all) letGo();
}
