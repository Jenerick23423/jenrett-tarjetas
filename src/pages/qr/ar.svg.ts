/** QR directo a la realidad aumentada: /qr/ar.svg → tarjeta.jenrett.com/ar */
import type { APIRoute } from "astro";
import QRCode from "qrcode";
import { SITE } from "../../config/cards";

export const GET: APIRoute = async () => {
  const svg = await QRCode.toString(`${SITE}/ar`, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    color: { dark: "#030c15", light: "#ffffff" },
  });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};
