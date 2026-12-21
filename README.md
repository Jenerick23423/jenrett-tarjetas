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

## Modelos 3D para realidad aumentada (Android)

Android abre la AR con Google Scene Viewer, que necesita el modelo como archivo real en internet
(no sirve uno generado dentro del navegador). Por eso cada tarjeta tiene su modelo en
`public/models/<slug>.glb`. Si cambian los datos o la foto de alguien, hay que volver a exportar
su modelo; si el archivo no existe, la página lo genera en el navegador (se ve igual, pero la AR
de Android no abre).
