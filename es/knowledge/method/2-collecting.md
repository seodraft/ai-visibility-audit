# 2. Recolección

Cómo correrlo: [SKILL.md, paso 2](../../../skills/ai-visibility-audit/SKILL.md#step-2-answers). Esta página es sobre por qué se hace así y cuánto costó.

## Un usuario limpio, hasta donde llega un script

La respuesta que ve un comprador sale de un asistente que no sabe nada del proyecto de la marca. Un subagente dentro de la sesión de código de la persona no es ese usuario: hereda archivos del proyecto, memoria y conectores que pueden nombrar la marca. Por eso la skill corre cada pregunta como un `claude -p` aparte desde una carpeta temporal vacía, con búsqueda y lectura web como únicas herramientas, sin servidores MCP ni sesión guardada, y no arranca si hay un `CLAUDE.md` arriba de la carpeta temporal.

Igual no es la app de Claude. El modelo puede ser otro, la app puede tener otras herramientas y no hay ubicación. Cada informe nombra el modelo usado y dice "solo Claude, una muestra por pregunta" al lado de cada número.

## Los otros motores se recolectan a mano

ChatGPT, Gemini, Perplexity, Google AI Mode y Copilot van en un paquete para pegar: cada pregunta, cómo abrir el motor sin el historial de la persona y el archivo donde va cada respuesta. Las respuestas por API no son lo que ven los compradores, y llenar el paquete desde una sesión de navegador que controla el agente tampoco.

La auditoría de seodraft.app no llenó el paquete. Todos los números de esta carpeta son solo Claude. Otros motores pueden pesar más que Claude para los compradores de una marca; no los medimos.

## Cuánto costó

Del `_log.jsonl` de la auditoría: 25 corridas, USD 1,28 en total, unos USD 0,05 por pregunta, 2,4 turnos en promedio, 432 segundos de corrida sumando todas.

Las preguntas que necesitan más búsquedas usan más turnos y cuestan más. La skill topa cada corrida con `--max-turns 6` y `--max-usd 0.5`, y corre tres en paralelo.

## Con búsqueda o de memoria

Una respuesta con links buscó en la web; una sin links respondió desde el entrenamiento. Casi todo buscó: 21 de 22 respuestas de descubrimiento. Las respuestas con búsqueda cambian cuando cambian las páginas que leen, así que el trabajo está en la brecha de contenido (paso 4). La única respuesta que no buscó se va a mover despacio, se publique lo que se publique.

## Qué guardar

Las respuestas palabra por palabra, un archivo por pregunta y motor, sin editar. Todos los pasos siguientes las leen, y una segunda corrida en unas semanas solo es comparable si la primera está intacta.
