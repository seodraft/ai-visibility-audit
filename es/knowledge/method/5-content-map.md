# 5. Mapa de contenido

Cómo correrlo: [SKILL.md, paso 7](../../../skills/ai-visibility-audit/SKILL.md#step-7-content-map) y [references/content-map.md](../../../skills/ai-visibility-audit/references/content-map.md).

## De preguntas perdidas a un plan

Una lista de preguntas perdidas no es algo contra lo que un equipo pueda publicar. El mapa las agrupa por el trabajo que está haciendo el comprador (un cluster), le da a cada cluster una página hub y ata cada artículo a los ids de las preguntas que puede mover y a las páginas citadas que tiene que superar. Todo lo que mueve una pregunta sin ser un artículo (una lista donde entrar, una redirección, un precio en un directorio) pasa a ser una tarea.

## El orden

La skill puntúa cada artículo por las preguntas que puede mover: 2 puntos por pregunta perdida de tipo `alternatives`, `vs` o `price`, 1 por las demás, +1 si nadie gana la pregunta o si el artículo actualiza una página que las respuestas ya citan, −1 si las respuestas no tenían fuentes. Los empates van para el artículo más barato. Lo que bloquea (un bot bloqueado, páginas vacías sin JavaScript, la mayoría de las citas propias a URLs muertas) va antes que todo, tenga el puntaje que tenga.

Los puntos son una convención, no un peso medido. Codifican dos supuestos: las preguntas cercanas a la compra son las que pelean los competidores, y las preguntas abiertas no tienen a nadie instalado.

## Cómo salió el mapa

El mapa de seodraft.app tuvo 4 clusters y 16 piezas: 12 actualizaciones de páginas existentes y 4 nuevas. La mayor parte del trabajo fue actualizar páginas que ya existían, coherente con la [brecha de contenido](4-content-gap.md): el sitio tenía páginas para la mayoría de las preguntas.

## Cuando la marca ya tiene un plan

Si la marca tiene un plan de contenido antes de la auditoría, leelo en el paso 0 y compará. El informe dice qué confirmó la auditoría, qué agregó y qué contradice. Muchas veces la auditoría cambia más el orden que la lista: los temas que más preguntas pierden en las respuestas de IA pueden no ser los que el plan puso primero.

## Dos trampas

- **Escribir más en un idioma que los motores no leen.** Mientras ninguna respuesta lea las páginas de un sitio en un idioma, es poco probable que un artículo nuevo en ese idioma mueva una respuesta. Primero hay que arreglar la lectura ([brecha de contenido](4-content-gap.md#por-qué-las-páginas-que-ya-existen-no-se-leen-qué-revisar)).
- **Una página para dos mercados.** Un mercado en castellano lleva una página escrita para él (moneda, regulación, términos locales). Que falte una página local es una oportunidad; traducir la página en inglés no es la jugada.
