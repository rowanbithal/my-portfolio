import { cookies } from "next/headers";
import type { DemoUser } from "./types";

// Anonymous demo identity: a random id in an httpOnly cookie. The display
// name is derived from the id, so it can't be tampered with, and the id is
// never sent back to the browser in API payloads.

const COOKIE = "notespace_uid";
const ID_RE = /^[a-f0-9]{32}$/;

const INSTRUMENTS = [
  "Cellist", "Pianist", "Drummer", "Violinist", "Trumpeter", "Bassist",
  "Flautist", "Oboist", "Guitarist", "Vocalist", "Saxophonist", "Harpist",
  "Clarinettist", "Violist", "Trombonist", "Percussionist",
];

export function nameFor(id: string): string {
  const a = parseInt(id.slice(0, 8), 16);
  const b = parseInt(id.slice(8, 16), 16);
  return `${INSTRUMENTS[a % INSTRUMENTS.length]} ${(b % 99) + 1}`;
}

function newId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

/** Reads the visitor's demo identity, creating (and setting) one if absent. */
export async function getDemoUser(): Promise<DemoUser> {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id || !ID_RE.test(id)) {
    id = newId();
    jar.set(COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return { id, name: nameFor(id) };
}
