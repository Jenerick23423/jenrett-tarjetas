/**
 * Tarjetas digitales del equipo JENRETT.
 * Cada tarjeta vive en tarjeta.jenrett.com/<slug> y se abre al escanear el QR
 * de la tarjeta física. Para agregar a alguien, copia un bloque y cambia los datos.
 *
 * - photo: archivo dentro de /public/team (ej. "michael.jpg"). Si no hay, se usan las iniciales.
 * - phone: formato internacional; es el número que se guarda en la agenda.
 */
export interface Card {
  slug: string;
  firstName: string;
  lastName: string;
  title: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  instagram?: string;
  linkedin?: string;
  photo?: string;
  /** Foto liviana (JPG cuadrado) que se guarda en la agenda; si no hay, se usa photo. */
  vcardPhoto?: string;
  /** "empresa": la tarjeta general de JENRETT (logo en vez de foto). */
  kind?: "empresa";
  /** Color de acento del holograma. */
  accent?: string;
}

export const cards: Card[] = [
  {
    slug: "michael",
    firstName: "Michael",
    lastName: "Ramírez", // TODO: confirmar apellido
    title: "Gerente General · JENRETT SpA",
    company: "JENRETT SpA",
    phone: "+56 9 8639 7333", // TODO: confirmar número para la agenda
    email: "contacto@jenrett.com", // TODO: confirmar correo
    website: "https://www.jenrett.com",
    instagram: "https://www.instagram.com/jenrett.soluciones/",
    linkedin: "https://www.linkedin.com/company/jenrett/",
    photo: "michael.jpg",
    vcardPhoto: "michael-vcard.jpg",
    accent: "#0cd6ff",
  },
  {
    slug: "cristopher",
    firstName: "Cristopher",
    lastName: "Jamett",
    title: "Gerente Financiero · JENRETT SpA",
    company: "JENRETT SpA",
    phone: "+56 9 5770 9452",
    email: "comercial@jenrett.com",
    website: "https://www.jenrett.com",
    instagram: "https://www.instagram.com/jenrett.soluciones/",
    linkedin: "https://www.linkedin.com/company/jenrett/",
    photo: "cristopher.jpg",
    vcardPhoto: "cristopher-vcard.jpg",
    accent: "#0cd6ff",
  },
  {
    slug: "ignacio",
    firstName: "Ignacio",
    lastName: "Ordoñez",
    title: "Jefe de Producción · JENRETT SpA",
    company: "JENRETT SpA",
    phone: "+56 9 7635 4016",
    email: "ingenieria@jenrett.com",
    website: "https://www.jenrett.com",
    instagram: "https://www.instagram.com/jenrett.soluciones/",
    linkedin: "https://www.linkedin.com/company/jenrett/",
    photo: "ignacio.jpg",
    vcardPhoto: "ignacio-vcard.jpg",
    accent: "#0cd6ff",
  },
];

export const SITE = "https://tarjeta.jenrett.com";
export const cardUrl = (c: Card) => `${SITE}/${c.slug}`;
export const initials = (c: Card) => `${c.firstName[0] ?? ""}${c.lastName[0] ?? ""}`.toUpperCase();
