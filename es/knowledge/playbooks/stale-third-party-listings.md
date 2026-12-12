# Listados de terceros con precios viejos

Cuando alguien le pregunta a un asistente por una marca con su nombre, la respuesta muchas veces cita un directorio, un sitio de reseñas o una nota de prensa en lugar de la página de precios de la marca. Si ese listado está desactualizado, la respuesta se equivoca, y cita su fuente.

## Cómo se vio

**seodraft.app (3 preguntas de marca, solo Claude, una muestra, 12 de diciembre de 2026).**

- Todos los precios de las tres respuestas de marca estaban mal: un plan base de USD 9, una prueba sin tarjeta, USD 5 por workspace extra, traer tu propia cuenta de datos. Los planes reales eran USD 10, 29 y 79 por mes, 7 días de prueba con tarjeta, planes planos, datos incluidos.
- Cada uno de esos datos salía de dos listados de directorios que todavía mostraban el plan anterior: un directorio de software y un directorio de servidores MCP. Ninguno salía de seodraft.app.
- Una respuesta dijo que no encontró una página de precios en el sitio de la marca. La página existía, con los precios como texto y en JSON-LD de tipo Offer. La búsqueda de la respuesta no la devolvió.
- La home fue la única página propia citada en toda la auditoría, y donde se leyó, el posicionamiento llegó bien.

## Cómo detectarlo

1. Hacé las preguntas de marca del set de la skill: qué es, cuánto cuesta, es confiable, la comparación principal.
2. En `geo/accuracy.md`, anotá cada afirmación sobre precio, planes, límites y funciones, la verdad con la página que la muestra y la URL que citó la respuesta. Un dato equivocado con fuente citada se arregla en esa fuente.
3. Corré `site_check.mjs` sobre la página de precios: los precios tienen que estar como texto en el HTML crudo (no en una imagen, un slider o un widget), idealmente también en JSON-LD.
4. Buscá vos el nombre de la marca más "precios" en Bing y en Brave, y mirá qué página sale primero.

## Qué hacer

1. **Corregí cada listado que citan las respuestas**, con los planes actuales, las condiciones de la prueba y qué incluye. Reclamá el perfil donde el directorio lo permita. Van en la lista de arreglos como tareas, cada una con las respuestas que la citan.
2. **Que la página de precios se pueda citar:** precios como texto en el HTML, con moneda, período y condiciones de la prueba en palabras, más JSON-LD de tipo Offer.
3. **Escribí los datos que las respuestas dicen que faltan.** Si una respuesta dice que la marca "no publica" un precio, una comisión o un límite, tiene que estar en el texto de la página, no solo detrás de una calculadora.
4. **Asegurate de que el índice tenga la página de precios** (lo que hay que revisar en la [brecha de contenido](../method/4-content-gap.md#por-qué-las-páginas-que-ya-existen-no-se-leen-qué-revisar)): una página que la búsqueda no devuelve no puede competir con un directorio que sí devuelve.
5. **Corregí los datos de prensa con el medio** cuando una sola nota es la única fuente de un número equivocado.

## Lo que todavía no sabemos

- La marca no se volvió a auditar, así que no sabemos cuánto tarda un listado corregido en llegar a las respuestas.
- Son respuestas de marca: muestran lo que le dicen a un comprador que ya conoce el nombre. No entran en las tasas de visibilidad.
- Una auditoría, solo Claude. Otros motores pueden citar otros listados.

Caso (en inglés): [seodraft.app](../../../knowledge/case-studies/seodraft-app.md).
