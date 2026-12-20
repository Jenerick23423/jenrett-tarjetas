/** QR en SVG (vectorial, ideal para imprenta) que abre la tarjeta: /qr/<slug>.svg */
import type { APIRoute } from "astro";
import QRCode from "qrcode";
import { cards, cardUrl, type Card } from "../../config/cards";

export function getStaticPaths() {
  return cards.map((c) => ({ params: { slug: c.slug }, props: { card: c } }));
}

export const GET: APIRoute = async ({ props }) => {
  const c = (props as { card: Card }).card;
  const svg = await QRCode.toString(cardUrl(c), {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    color: { dark: "#030c15", light: "#ffffff" },
  });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};
