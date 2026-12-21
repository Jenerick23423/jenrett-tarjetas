/**
 * Archivo de contacto (vCard 3.0) de cada tarjeta: /<slug>.vcf
 * Al abrirlo, iPhone y Android ofrecen guardarlo en la agenda.
 */
import type { APIRoute } from "astro";
import fs from "node:fs";
import path from "node:path";
import { cards, cardUrl, type Card } from "../config/cards";

export function getStaticPaths() {
  return cards.map((c) => ({ params: { slug: c.slug }, props: { card: c } }));
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

// vCard limita las líneas a 75 caracteres: las más largas se continúan con un espacio.
const fold = (line: string) => {
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 74) out.push((i ? " " : "") + line.slice(i, i + 74));
  return out.join("\r\n");
};

function photoLine(c: Card) {
  const name = c.vcardPhoto ?? c.photo;
  if (!name) return null;
  const file = path.join(process.cwd(), "public", "team", name);
  if (!fs.existsSync(file)) return null;
  const type = /\.png$/i.test(name) ? "PNG" : "JPEG";
  return `PHOTO;ENCODING=b;TYPE=${type}:${fs.readFileSync(file).toString("base64")}`;
}

export const GET: APIRoute = ({ props }) => {
  const c = (props as { card: Card }).card;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(c.lastName)};${esc(c.firstName)};;;`,
    `FN:${esc(`${c.firstName} ${c.lastName}`.trim())}`,
    `ORG:${esc(c.company)}`,
    `TITLE:${esc(c.title)}`,
    `TEL;TYPE=CELL,VOICE:${c.phone.replace(/\s/g, "")}`,
    `EMAIL;TYPE=INTERNET,WORK:${c.email}`,
    `URL;TYPE=WORK:${c.website}`,
    `URL;TYPE=Tarjeta:${cardUrl(c)}`,
    c.instagram && `X-SOCIALPROFILE;TYPE=instagram:${c.instagram}`,
    c.linkedin && `X-SOCIALPROFILE;TYPE=linkedin:${c.linkedin}`,
    `NOTE:${esc("Ingeniería, tecnología y desarrollo. Contacto guardado desde la tarjeta digital JENRETT.")}`,
    photoLine(c),
    "END:VCARD",
  ].filter(Boolean) as string[];
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/vcard; charset=utf-8" },
  });
};
