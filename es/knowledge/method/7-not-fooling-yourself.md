# 7. No engañarse

Las reglas detrás de cada número de una auditoría. La skill las enuncia en sus [reglas](../../../skills/ai-visibility-audit/SKILL.md#rules) y en "Saying it honestly" de [references/scoring.md](../../../skills/ai-visibility-audit/references/scoring.md). Esta página explica por qué.

## Una muestra

Una respuesta es una tirada. Hacé la misma pregunta otra vez y la lista de marcas, su orden y las páginas leídas pueden cambiar. Con una muestra por pregunta:

- escribí "una muestra por pregunta" al lado de cada número;
- tratá una diferencia de una o dos respuestas como ruido, entre mercados, entre competidores y entre corridas;
- preferí los patrones que se sostienen en muchas preguntas (ninguna página propia leída en 22 respuestas de descubrimiento, 21 de ellas con búsqueda) antes que cualquier respuesta suelta.

## Un motor

La auditoría de acá es solo Claude. Cada motor busca a su manera: la búsqueda web de Claude devuelve sus propios resultados, AI Overviews y AI Mode leen el índice de Google, Copilot lee el de Bing. Una marca ausente en las respuestas de Claude puede estar en las de Google, y al revés. "Claude la recomendó en 0 de 17" es lo que se puede afirmar; "la IA no la recomienda", no.

El modelo también importa. `claude -p` con Sonnet no es la app de Claude, que puede usar otro modelo y otras herramientas. Nombrá el modelo en el informe.

## Un día, sin ubicación

Una corrida tiene fecha y no tiene ubicación. Todo lo que lee una búsqueda puede cambiar la semana siguiente. El país solo entra por las palabras de la pregunta, y por eso las preguntas lo nombran.

## Las inferencias se rotulan

Algunos hallazgos se miden: en la auditoría de seodraft.app, ninguna respuesta de descubrimiento citó una página propia, aunque el sitio tenía una página que respondía, del todo o en parte, 18 de las 22 preguntas. La explicación, que la búsqueda detrás de las respuestas de Claude no devuelve el sitio para esas preguntas, es una inferencia; nadie revisó el índice directamente. Escribí las inferencias como "una lectura, no una medición", y convertilas en un chequeo (buscar el sitio en Bing y en Brave, mirar Bing Webmaster Tools) en lugar de una conclusión.

Lo mismo con los veredictos de la brecha de contenido. Si una página "responde" una pregunta es el juicio de una persona, y el informe lo dice.

## Quien audita tiene intereses

Quien audita escribe las preguntas, lee las respuestas y las etiqueta. Cada paso puede inclinarse hacia el resultado que alguien quiere:

- preguntas armadas con las palabras clave de la marca la hacen parecer conocida;
- un lector generoso cuenta una mención en una lista como recomendación;
- un lector estricto cuenta como pérdida una recomendación con una salvedad.

Las defensas están en el método: preguntas sin la marca, escritas con las palabras del comprador y revisadas por una persona antes de recolectar; `recommended` completado respuesta por respuesta con las reglas de `references/scoring.md`; respuestas guardadas palabra por palabra para que cualquiera pueda revisar una etiqueta.

Auditamos nuestro propio producto con esta skill ([caso](../../../knowledge/case-studies/seodraft-app.md)). Dio 0 de 22, que por lo menos no es el resultado que elegiría un auditor sesgado.

## Sin números de otro lado

Nada de "el tráfico de IA creció X %" sacado de un post, ni un benchmark de la industria sobre qué es una buena tasa. Una tasa significa algo solo al lado de las mismas preguntas hechas otra vez más adelante, o al lado de los competidores en las mismas respuestas.

## Sin promesas

Un arreglo puede mover una pregunta. No puede garantizar que la elijan. Los informes dicen "puede mover", nunca "va a posicionar".
