# JENRETT · Tarjetas digitales y holograma

Proyecto separado de `links.jenrett.com`. Se publica en **https://tarjeta.jenrett.com**.

- `/michael` — tarjeta digital con holograma 3D, realidad aumentada y botón **Guardar contacto**.
- `/michael.vcf` — contacto para la agenda.
- `/qr/michael.svg` — QR para imprimir en la tarjeta física.
- `/holograma` — demo: enciende la cámara y proyecta los cubos JENRETT como holograma.

Datos de cada persona: `src/config/cards.ts` (foto opcional en `public/team/`).

## Publicar

```
npm install
npm run build
npx wrangler deploy
```
