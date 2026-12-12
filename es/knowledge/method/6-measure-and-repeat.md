# 6. Medir y repetir

Cómo correrlo: el final de [SKILL.md, paso 8](../../../skills/ai-visibility-audit/SKILL.md#step-8-report-and-fixes) y "Size and cost" en [references/questions.md](../../../skills/ai-visibility-audit/references/questions.md).

## La segunda corrida es la única prueba

Una auditoría es una foto. Un arreglo solo se sabe que funcionó cuando la misma pregunta, hecha de la misma manera, recibe otra respuesta después. La auditoría de seodraft.app no tiene una segunda corrida todavía, así que nada acá afirma que un arreglo movió una respuesta.

## Cómo volver a correrla

- Las mismas preguntas, con los mismos ids, palabra por palabra. Una pregunta reescrita es una pregunta nueva.
- El mismo motor, el mismo modelo, la misma forma de recolectar (`claude -p` desde una carpeta vacía, o la misma persona llenando el paquete sin sesión iniciada).
- En una carpeta nueva: `geo/answers-<fecha>/`, puntuada con `--answers geo/answers-<fecha>`. El primer `results.json` queda intacto.
- De dos a cuatro semanas después de publicar los arreglos. Las respuestas con búsqueda pueden cambiar en semanas cuando cambian las páginas que leen; las de memoria se mueven mucho más despacio.

Nunca compares corridas recolectadas de otra forma: otro motor, otro modelo, con sesión contra sin sesión, otro país.

## Qué cuenta como cambio

Con una muestra por pregunta, una o dos respuestas de diferencia son ruido. Un movimiento cuenta cuando:

- son varias preguntas en la misma dirección, en las preguntas a las que apuntaba el arreglo, y
- las respuestas ahora leen la página que cambió el arreglo (la cita está en la respuesta), o dejaron de repetir el dato equivocado que el arreglo corrigió.

La segunda condición es la útil. Una cita a la página actualizada, o un precio correcto donde estaba el viejo, ata el cambio al arreglo. Una tasa que pasa de 2 a 4 de 20 sin cambios en lo que leen las respuestas no es evidencia de nada.

## Medir la estabilidad

Si la persona quiere saber cuán estable es una respuesta, hacé las 5 preguntas más cercanas a la compra dos veces más (`geo/answers-s2/`, `geo/answers-s3/`) y reportá "nombrada en 2 de 3 muestras". Por el mismo costo, más preguntas con una muestra cada una valen más que menos preguntas con muchas muestras.

## Qué registrar

La fecha, el modelo, el costo y los motores de cada corrida, al lado de los números. Cuando una corrida muestre un cambio, sumalo al playbook que pone a prueba; cuando no muestre ninguno, sumalo también.
