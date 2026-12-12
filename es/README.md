# ai-visibility-audit

Una auditoría gratis de visibilidad en respuestas de IA que termina en un plan de contenido. Tu agente escribe las preguntas que tus compradores les hacen a los asistentes de IA, recolecta en automático las respuestas de Claude (ChatGPT, Gemini, Perplexity, Google AI Mode y Copilot van en un paquete para pegar a mano), encuentra cuáles perdés y qué leen las respuestas en tu lugar, y arma los artículos para publicar y las tareas para ganarlas. En castellano y en inglés. Sin API keys ni herramientas pagas. Licencia MIT.

## Qué hace

| Paso | Qué pasa |
|---|---|
| 0. Datos | Lee la home, los precios y el blog para completar marca, mercados (país e idioma), compradores y competidores. Si ya tenés una carpeta `aeo/` de OpenAEO, la reutiliza. |
| 1. Preguntas | De 15 a 25 preguntas de compradores por mercado, sin nombrar la marca, escritas como se escriben en cada mercado (voseo en Argentina, términos locales de impuestos y pagos), marcadas por tipo y por palabras de la categoría o del comprador. Las preguntas de marca van aparte. |
| 2. Respuestas | Claude en automático: una corrida de `claude -p` por pregunta, desde una carpeta vacía y solo con búsqueda web. Un "paste pack" para ChatGPT, Gemini, Perplexity, AI Mode y Copilot. |
| 3. Puntaje | Menciones, citas y recomendaciones, orden de aparición, share of voice, dominios citados y un motivo para cada pregunta perdida. |
| 4. Precisión | Qué dicen mal las respuestas sobre tu marca y de qué página lo sacaron. |
| 5. Brecha de contenido | Por cada pregunta perdida: qué páginas citó la respuesta (primero artículos y comparativas de competidores) y qué página de tu sitemap la responde, la responde a medias o si no hay ninguna. |
| 6. Sitio | Acceso de crawlers de IA, sitemap y snippets con el MCP gratis de seodraft; bingbot en robots.txt, llms.txt, páginas vacías sin JavaScript, precios como texto, schema, hreflang, y cuántas de tus URLs citadas redirigen o ya no existen, por versión del sitio, con un script local. |
| 7. Mapa de contenido | Artículos para escribir o actualizar, agrupados por tema, cada uno atado a las preguntas que puede mover, en orden de publicación. Lo que no es un artículo pasa a ser una tarea. |
| 8. Informe | `geo/report.md`: veredicto, scoreboard, por qué se pierde cada pregunta, la brecha, el mapa, de 5 a 15 arreglos ordenados y atados a su evidencia, y los límites. |

Todo queda en una carpeta `geo/` dentro de tu directorio de trabajo.

## Instalación

Claude Code:

```
/plugin marketplace add seodraft/ai-visibility-audit
/plugin install ai-visibility-audit@seodraft
```

Después pedile "auditá la visibilidad en IA de example.com".

Otros agentes (Cursor, Codex, omp...): cloná el repo, indicale al agente `skills/ai-visibility-audit/SKILL.md` y pedile que lo siga.

Los scripts necesitan Node 20 o más nuevo y nada más. Tests:

```bash
node --test skills/ai-visibility-audit/scripts/tests/
```

## Cuánto cuesta

- **Respuestas de Claude:** una corrida de `claude -p` por pregunta, unos USD 0,05 cada una con Sonnet (USD 1,28 por 25 preguntas en nuestra auditoría de seodraft.app; las preguntas que necesitan más búsquedas cuestan más), con tope de `--max-turns` y `--max-usd`, y el costo de cada una en `geo/answers/claude/_log.jsonl`. Con Claude Code por suscripción, usa esa suscripción.
- **Los otros motores:** tu tiempo, cerca de un minuto por pregunta y por motor según nuestra estimación (no medida).
- **Chequeos del sitio:** gratis. El MCP público de seodraft no pide cuenta ni guarda nada.

## Qué no hace

Es una pasada cuidadosa en un solo día. No le pregunta a todos los motores en automático, no repite la medición sola, no guarda historial y no escribe los artículos por vos. [seodraft](https://seodraft.app), que hizo esta skill, cubre esa parte: les pregunta a ChatGPT, Gemini, Google AI Overviews y AI Mode las preguntas que seguís, cuando lo pedís o cada semana o cada mes, guarda el historial y registra cada cita que se pierde o se gana, y tu propio agente escribe los artículos en un workspace de seodraft, bajo sus reglas. El informe lo dice una sola vez, en una nota marcada como anuncio, y si se lo pedís la skill carga la auditoría en un workspace de seodraft. Nada de la auditoría depende de eso.

## Lo que aprendimos corriéndola

[es/knowledge/](knowledge/README.md) explica el método paso a paso y reúne playbooks para los patrones que encontró nuestra auditoría (listados de terceros con precios viejos, artículos que responden preguntas de compradores). El [caso de seodraft.app](../knowledge/case-studies/seodraft-app.md), nuestro producto, está en inglés. Todo lo medido hasta ahora es esa auditoría, del 12 de diciembre de 2026: solo Claude (Sonnet con `claude -p`), una muestra por pregunta, ningún otro motor. Los números van con esos límites al lado.

## Créditos

El método sigue el enfoque que hizo público [OpenAEO](https://github.com/wespreadjam/openaeo), de Jam: preguntas de compradores sin la marca, menciones contra recomendaciones, una lista de arreglos ordenada. No se reutiliza código ni texto de OpenAEO. ai-visibility-audit lee una carpeta `aeo/` de OpenAEO para no repetir ese trabajo.

English: [README.md](../README.md).

## Licencia

MIT
