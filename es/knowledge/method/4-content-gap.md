# 4. Brecha de contenido

Cómo correrlo: [SKILL.md, paso 5](../../../skills/ai-visibility-audit/SKILL.md#step-5-content-gap) y [references/content-gap.md](../../../skills/ai-visibility-audit/references/content-gap.md).

## Por qué existe este paso

Un asistente que busca lee un puñado de páginas y escribe su respuesta con eso. Para una pregunta perdida, esas páginas son la competencia real, más que las marcas competidoras. La brecha de contenido las lista para cada pregunta perdida y le pregunta una sola cosa al sitio: ¿ya hay una página acá que responda esto?

## El hallazgo que no esperábamos

Antes de la auditoría esperábamos que la brecha fuera de contenido: preguntas sin página en el sitio. Casi nunca lo fue. De las 22 preguntas que perdió seodraft.app, el sitio tenía una página que respondía 10, respondía en parte 8 y no tenía nada para 4. Ninguna respuesta de descubrimiento citó una página propia.

Cuando pasa eso, los artículos nuevos no son el primer paso. El primer paso es encontrar por qué los motores no llegan o no confían en las páginas que ya existen. En seodraft.app la razón es probablemente el índice de búsqueda: ningún chequeo del sitio encontró un bloqueo (bots permitidos, páginas renderizadas en el servidor, precios como texto, schema), y una respuesta de marca dijo que no encontró una página de precios que existe. Es una lectura, no una medición: nadie revisó el índice directamente.

La skill ahora lo dice sin vueltas: cuando el sitio responde la mayoría de las preguntas perdidas y ninguna respuesta lo leyó, la brecha no es de contenido.

## Por qué las páginas que ya existen no se leen: qué revisar

La skill revisa cada una de estas cosas; ninguna necesita un artículo nuevo.

- **El índice.** Buscá el sitio en Bing y en Brave (`site:` más un tema, y "<marca> precios"), revisá Bing Webmaster Tools y Search Console, y mandá el sitemap actual. Una página que la búsqueda no devuelve no se puede leer.
- **Versiones viejas del sitio.** `own_citations` en `results.json` cuenta las citas propias por versión del sitio (host más prefijo de idioma), y `site_check.mjs` con `--results` pide cada URL propia citada y la clasifica `ok`, `redirected` o `broken`. Después de una migración, un cambio de nombre o de dominio, las respuestas pueden seguir citando las URLs viejas y el nombre viejo. Poné los dominios anteriores en `other_domains` y los nombres anteriores en `aliases` (o en `exact_aliases` cuando el nombre es una palabra común) en `brand.json`, o esas citas y menciones no cuentan como de la marca.
- **Una página, un host.** Las mismas páginas servidas en dos hosts, o un canonical o un sitemap que nombran otro dominio, parten lo que sabe el índice.
- **Datos que la página no dice.** Un precio o una comisión que muestra solo una calculadora o un script no está en el HTML crudo que lee una respuesta.
- **Un idioma que no se lee.** Cuando el sitio publica en dos idiomas, compará las citas propias por mercado. Un mercado cuyas respuestas nunca citan las páginas escritas para él está leyendo la versión equivocada, o ninguna; revisá `lang`, `hreflang` y la indexación de esa sección antes de escribir más en ese idioma.

## Encontrar la página propia es trabajo a mano

El script propone páginas propias cuyo título y H1 comparten palabras con la pregunta, en el idioma de la pregunta; lee títulos porque los slugs muchas veces no dicen nada de lo que responde una página. Es una primera pasada y se le escapa mucho. En la auditoría de seodraft.app propuso candidatas para 13 de las 22 preguntas perdidas; las páginas correctas de casi todas las demás se encontraron leyendo las listas de artículos y lecciones del sitemap. Las palabras comunes a todo el sitio ("seo" en un sitio de SEO) también convertían cualquier página en candidata; ya no cuentan.

Antes de marcar una pregunta `missing`, leé vos la lista del sitemap y abrí cada página antes de escribir un veredicto.

## Qué leen las respuestas en tu lugar

Mirá a lo largo de las preguntas, no una por una. En la auditoría de seodraft.app:

- **Listas en dominios establecidos.** dev.to fue el dominio más citado (7 de 17 respuestas en inglés).
- **Las páginas de los competidores.** Dos listas de "alternativas a Surfer" escritas por competidores se leyeron en las preguntas sobre Surfer, en inglés y en castellano.
- **Nada.** Una respuesta no tuvo fuentes: se escribió de memoria y se va a mover despacio.

En otras categorías, la prensa, los foros y los sitios de reseñas pueden cumplir el mismo papel. Listas, prensa y foros se convierten en tareas (entrar en la lista, corregir un dato, responder un hilo). Los artículos que le ganan a una página citada son filas del [mapa de contenido](5-content-map.md).

## El veredicto

Para cada pregunta perdida: `answers`, `partial` o `missing`, y qué tienen las páginas citadas que al sitio le falta (la respuesta en las primeras líneas, una tabla, precios con fecha, términos locales, una alternativa con nombre). Esas notas son el brief. Son el juicio de una persona; el informe lo dice.
