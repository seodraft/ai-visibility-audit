# Artículos que responden preguntas de compradores

Qué tenían las páginas que leyeron las respuestas, y qué les faltaba a las páginas de la marca, en la auditoría de seodraft.app. Leé primero la [brecha de contenido](../method/4-content-gap.md): ahí el primer problema fue que las respuestas no leían las páginas que ya existían. Este playbook es para las páginas que se leen, o que se van a leer.

## Cómo se vio

**seodraft.app (22 preguntas de descubrimiento, solo Claude, una muestra por pregunta, 12 de diciembre de 2026).**

**Preguntas que nadie gana.** 8 de las 22 respuestas perdidas no recomendaron ningún producto. 5 de esas 8 eran preguntas `howto` o `price`: evitar que los posts suenen a IA, la canibalización de palabras clave cuando escribe la IA, cómo lograr que te citen las respuestas de IA (en inglés y en castellano) y si vale la pena pagar una herramienta de escritura con IA. Nadie tiene esas respuestas; la respuesta se arma con lo que mejor explique el problema.

**Algunas describen el producto de la marca sin nombrar ninguno.** "Vale la pena pagar un redactor SEO con IA si ya tengo ChatGPT Plus" se respondió "probablemente no, quedate con Plus", que es el argumento de seodraft, con páginas de proveedores como única fuente; ninguna página de seodraft respondía esa pregunta. Otras dos respuestas describieron un calendario de contenido manejado por Claude y un agente que abre pull requests con chequeos obligatorios, y no nombraron ningún producto o solo a Claude Code.

**Qué tenían las páginas citadas que les faltaba a las de la marca,** según las notas de la brecha de contenido (el juicio de una persona por página):

- la respuesta a la pregunta exacta en las primeras líneas (las páginas del curso explicaban el tema y nunca respondían la pregunta de entrada);
- una página que compare a los dos para "X vs Y" (el sitio tenía una página por competidor, no una que comparara a los dos que nombró el comprador);
- precios en una lista, revisados y con fecha (el precio del sitio era más bajo que el de todas las herramientas pagas que nombró la respuesta, y ninguna página lo decía en una lista);
- números: las páginas citadas para "cómo lograr que te citen las respuestas de IA" daban datos, y la página del sitio sobre eso no;
- la confusión que la respuesta tuvo que resolver (dos competidores con nombres parecidos; la comparativa del sitio no la mencionaba).

## Cómo detectarlo

1. En `geo/results.json`, listá las respuestas `open` y las `cited-not-picked`. Son las preguntas más baratas.
2. En `geo/content-gap.md`, para cada una, abrí las páginas que leyó la respuesta y la página propia que debería responderla. Anotá qué hacen las páginas citadas en sus primeras líneas, su formato y sus datos.
3. En una respuesta `cited-not-picked`, buscá el párrafo que tomó de la página propia. ¿Está la marca ahí?

## Qué hacer

1. **Respuesta primero.** Las primeras líneas responden la pregunta como la escribe un comprador, para el país, con las opciones y cuándo conviene cada una. La marca es una de las opciones, con el caso para el que sirve, en ese párrafo y en la tabla.
2. **El formato que pide la pregunta:** una tabla comparativa para "X o Y", una lista con veredicto por opción para "el mejor", pasos numerados para "cómo hago", una tabla de costos para "cuánto cuesta".
3. **Datos como texto, con fecha y moneda.** Si un número lo muestra una calculadora, escribilo también en la página.
4. **Escribí para las preguntas abiertas** donde la marca tiene una respuesta real: si vale la pena, el cómo que resuelve el producto. Decí los límites con honestidad, y que la página es del proveedor.
5. **Actualizá antes de escribir.** En el mapa de contenido de seodraft.app, 12 de las 16 piezas eran actualizaciones de páginas que ya existían.

## Lo que todavía no sabemos

- Ninguno de estos cambios se volvió a medir. La lista de arriba es lo que tenían las páginas citadas, no la prueba de que agregarlo gane la pregunta.
- Los veredictos de la brecha de contenido son el juicio de una persona.
- Una auditoría, solo Claude.

Caso (en inglés): [seodraft.app](../../../knowledge/case-studies/seodraft-app.md).
