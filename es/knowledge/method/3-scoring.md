# 3. Puntaje

Cómo correrlo: [SKILL.md, paso 3](../../../skills/ai-visibility-audit/SKILL.md#step-3-score) y [references/scoring.md](../../../skills/ai-visibility-audit/references/scoring.md).

## Tres números, no uno

| | La respuesta... |
|---|---|
| **Nombrada** | dice el nombre de la marca |
| **Recomendada** | la presenta como una buena opción para quien pregunta |
| **Citada** | enlaza a una página del sitio propio de la marca |

En la práctica se separan: una respuesta puede leer una página de la marca y recomendar a otras empresas, o nombrar a la marca en una lista sin recomendarla. Un único número de "visibilidad" esconde las dos cosas. En la auditoría de seodraft.app los tres números coincidieron, 0 de 22, y eso también vale decirlo: las respuestas nunca se acercaron lo suficiente a la marca como para descartarla.

El script encuentra nombres y links. Una persona lee cada respuesta y completa la lista `recommended`, porque solo alguien que lee distingue una recomendación de una advertencia o de una lista sin veredicto.

## Un motivo por pregunta perdida

Cada respuesta de descubrimiento que no recomienda a la marca lleva un `lost_reason`. Cada uno lleva a un primer paso distinto, y por eso las etiquetas importan más que el puntaje. En la auditoría de seodraft.app se perdieron 22: 14 `absent`, 8 `open` y ninguna `cited-not-picked`, `named-not-picked` ni `misdescribed`.

`absent` domina cuando los motores no leen el sitio (ver la [brecha de contenido](4-content-gap.md)). `open`, ningún producto recomendado, es el grupo más barato: nadie tiene esa respuesta todavía. `cited-not-picked` quiere decir que una página es confiable como fuente y no defiende a la marca.

Ninguna respuesta perdida fue `misdescribed`. Los datos equivocados aparecieron en las respuestas de marca, que es para lo que está el chequeo de precisión.

## Quién gana en tu lugar

Las marcas recomendadas en 2 o más respuestas que no están en `brand.json` se agregan y se puntúa de nuevo. Se agregaron ocho después de la primera pasada en la auditoría de seodraft.app. Lo que elige la respuesta es la competencia, diga lo que diga la lista de la marca; en algunas categorías no es un par sino una plataforma, un banco o una herramienta genérica.

## Una categoría bajo sospecha

Una respuesta `open` que advierte contra toda la categoría no es terreno neutral. Va como `open`, con la advertencia en `notes`, y el informe lo dice: la próxima respuesta va a decir lo mismo hasta que una página confiable explique cómo funciona la versión legítima.

## Cómo reportarlo

Solo respuestas de descubrimiento, por mercado y por motor. "Recomendada en 2 de 20 (solo Claude, una muestra por pregunta)". Share of voice al lado de cada competidor. La división por palabras, cuando hay algo que comparar. Con una muestra por pregunta, una diferencia de una o dos respuestas es ruido ([paso 7](7-not-fooling-yourself.md)).
