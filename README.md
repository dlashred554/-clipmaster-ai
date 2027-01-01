# CLIPMASTER AI

Editor web gratuito para seleccionar y exportar fragmentos de vídeo en vertical 9:16.

## Uso
1. Abre la web publicada con GitHub Pages.
2. Selecciona un vídeo local.
3. En **Automático**, analiza cambios de imagen/movimiento y propone fragmentos separados.
4. En **Manual**, indica inicio y final y pulsa sobre la persona en la vista previa para elegir el centro del encuadre.
5. Exporta los clips en WebM.

## Privacidad
El archivo de vídeo se abre localmente con el navegador mediante una URL temporal. No se carga a un servidor de CLIPMASTER AI.

## Límites importantes
- El modo automático usa diferencias entre fotogramas como heurística; no entiende el diálogo, no detecta momentos virales y no garantiza que los fragmentos sean interesantes.
- El modo manual permite elegir el punto de encuadre, pero no realiza seguimiento inteligente de una persona en movimiento.
- La exportación depende de la memoria, los códecs y las capacidades del navegador. Los vídeos muy grandes pueden tardar o no abrirse en algunos equipos.
- Se necesita conexión para abrir GitHub Pages; el procesamiento del vídeo ocurre en el navegador.
- La exportación WebM requiere un navegador compatible con MediaRecorder.

Proyecto estático: no necesita servidor propio, claves API ni servicios de pago.