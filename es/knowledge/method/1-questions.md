# 1. Preguntas

Cómo correrlo: [SKILL.md, paso 1](../../../skills/ai-visibility-audit/SKILL.md#step-1-questions) y [references/questions.md](../../../skills/ai-visibility-audit/references/questions.md). Esta página es sobre las decisiones detrás.

## Para qué son las preguntas

Una auditoría pregunta una sola cosa: cuando un comprador que nunca oyó de la marca le pregunta a un asistente qué usar, ¿la marca aparece en la respuesta? Solo las preguntas que nunca nombran la marca pueden responder eso. Una pregunta con la marca adentro mide si el modelo conoce a la empresa, que es otro hallazgo, más chico; esas van en el grupo de marca, quedan afuera de todas las tasas y alimentan el chequeo de precisión.

## Las decisiones que importan

**Con qué palabras.** Las preguntas tienen que sonar como el comprador antes de conocer el vocabulario de la categoría. La skill marca cada pregunta `category` (las palabras de la industria) o `buyer` (la situación en palabras simples) para poder compararlas. Lo esperable es que las marcas ganen la pregunta de categoría y pierdan la del comprador.

En la auditoría de seodraft.app esa brecha no podía aparecer: la marca fue recomendada en 0 de 7 preguntas de categoría en inglés y en 0 de 10 del comprador. Igual conservá la marca. Cuando la marca no gana nada, la división por palabras no tiene con qué comparar, y el informe tiene que decirlo en vez de leer una brecha entre ceros.

**Un mercado a la vez.** Un mercado es un país y un idioma. Las preguntas en castellano se escriben para cada país (voseo y términos locales para Argentina, tú para México), no se traducen del inglés. Cuando un sitio publica en dos idiomas, auditá los dos: a una marca le puede ir distinto en cada uno, y con un solo mercado no se distingue "no la leen en castellano" de "no la leen". En la auditoría de seodraft.app, las 5 preguntas en castellano salieron igual que las 17 en inglés (0 de 5), así que esa auditoría no dice nada específico sobre el castellano.

**El país va en la pregunta.** La corrida de Claude no tiene ubicación, así que una pregunta sin país se responde para el país que suponga el modelo, o vuelve preguntando de qué país. Fuera de EE. UU., escribí el país o un término que solo use ese país.

**La mezcla de tipos.** `best`, `persona`, `alternatives`, `vs`, `price`, `howto`. Las más cercanas a la compra (`alternatives`, `vs`, `price`) pesan doble en el mapa de contenido. En la auditoría de seodraft.app, 8 de 22 respuestas no recomendaron ningún producto, y 5 de esas 8 eran preguntas `howto` o `price` (4 y 1).

**Una persona revisa la lista.** Un set de preguntas equivocado arruina todos los pasos que siguen. Cuando nadie revisa las preguntas antes de recolectar, el informe lo dice en supuestos y en límites; es lo mínimo honesto. Los archivos de la auditoría de seodraft.app no registran una revisión.

## Qué mirar

- **Preguntas que describen el trabajo de la marca.** En la auditoría de seodraft.app, tres respuestas describieron lo que hace seodraft sin nombrarla (un calendario manejado por Claude, un agente que abre PRs con chequeos, "usá la IA que ya pagás"). Son las preguntas más baratas de ganar, y solo aparecen si las preguntas salen del problema del comprador.
- **Preguntas que ponen a la categoría bajo sospecha.** En categorías con fraude o reguladas (dinero, salud, cripto), una respuesta puede advertir contra toda la categoría en vez de recomendar a alguien. Hacé la pregunta de confianza a propósito, para que la auditoría vea qué le dicen a un comprador.
- **Preguntas de marca en categorías reguladas.** Siempre incluí "es confiable <marca>". Muestra si el sitio dice lo que un comprador necesita para confiar, como la situación regulatoria de la empresa.
