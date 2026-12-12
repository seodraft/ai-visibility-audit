# Base de conocimiento

Lo que aprendimos corriendo [la skill](../../skills/ai-visibility-audit/SKILL.md). La skill dice cómo hacer una auditoría; esta carpeta dice por qué existe cada paso, qué mostró nuestra auditoría y qué hacer con los patrones que aparecieron.

Esta carpeta traduce el método y los playbooks. El caso está en inglés: [knowledge/case-studies/seodraft-app.md](../../knowledge/case-studies/seodraft-app.md). English: [knowledge/](../../knowledge/README.md).

## Por dónde empezar

- **Vas a correr tu primera auditoría:** leé [método/1-preguntas](method/1-questions.md) y [método/7-no-engañarse](method/7-not-fooling-yourself.md), y después corré la skill.
- **Tenés un informe y no sabés qué hacer primero:** buscá tu patrón en los [playbooks](#playbooks).
- **Querés ver una auditoría entera:** leé el [caso de seodraft.app](../../knowledge/case-studies/seodraft-app.md).

## La evidencia detrás de esta carpeta

Cada número sale de una sola auditoría: seodraft.app, nuestro propio producto, corrida el 12 de diciembre de 2026. Ninguno sale de un post de blog ni de un informe de la industria.

| Auditoría | Mercados | Preguntas (descubrimiento + marca) | Motor | Costo de las corridas de Claude |
|---|---|---|---|---|
| [seodraft.app](../../knowledge/case-studies/seodraft-app.md) | us-en, ar-es | 22 + 3 | Claude Sonnet, `claude -p` | USD 1,28 |

Los límites valen para todo lo que sigue: un motor (Claude), una muestra por pregunta, un día, sin ubicación. El paquete para pegar en ChatGPT, Gemini, Perplexity, AI Mode y Copilot no se llenó, así que nada de esto se midió en otro motor que no sea Claude. La auditoría no se volvió a correr todavía, así que ningún playbook puede decir que su arreglo movió una respuesta: dicen qué hicieron las respuestas y qué propuso la auditoría. Una auditoría muestra un patrón que vale la pena buscar, no una tasa.

## Método

Cómo funciona la skill y por qué, un paso por página. La skill y sus `references/` son las instrucciones; estas páginas explican las decisiones.

1. [Preguntas](method/1-questions.md): preguntas de compradores que nunca nombran la marca, un mercado a la vez.
2. [Recolección](method/2-collecting.md): Claude desde una carpeta vacía, los otros motores a mano.
3. [Puntaje](method/3-scoring.md): nombrada, recomendada y citada son tres números; un motivo por cada pregunta perdida.
4. [Brecha de contenido](method/4-content-gap.md): qué leen las respuestas en tu lugar, y si el sitio ya responde.
5. [Mapa de contenido](method/5-content-map.md): de las preguntas perdidas a artículos y tareas, en orden.
6. [Medir y repetir](method/6-measure-and-repeat.md): la segunda corrida, y qué cuenta como cambio.
7. [No engañarse](method/7-not-fooling-yourself.md): una muestra, un motor, ruido e inferencias.

## Playbooks

Solo patrones que aparecieron en nuestra auditoría, cada uno con su evidencia y sus límites.

| Playbook | Dónde apareció |
|---|---|
| [Listados de terceros con precios viejos](playbooks/stale-third-party-listings.md) | seodraft.app |
| [Artículos que responden preguntas de compradores](playbooks/articles-that-answer-buyer-questions.md) | seodraft.app |

## Casos

Escritos con la [plantilla de caso](../../skills/ai-visibility-audit/references/case-study.md). seodraft.app va con nombre porque es nuestro producto.

## Cómo sumar a esta carpeta

Un playbook nuevo necesita al menos una auditoría que muestre el patrón en sus archivos de `geo/`, con los números y los límites de la auditoría al lado. Un caso nuevo sigue la plantilla y sus reglas de anonimización, y se publica solo con el permiso escrito de la marca. Cuando exista una segunda corrida de una auditoría, sumá lo que cambió al playbook que pone a prueba, también cuando no cambió nada.
