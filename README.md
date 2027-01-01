# CLIPMASTER AI — Motor de clipping local

## Qué hace esta versión
- Carga el vídeo desde el dispositivo mediante URL local; no lo sube a un servidor de CLIPMASTER.
- Analiza fotogramas por intervalos adaptados a la duración del vídeo para reducir el trabajo con archivos largos.
- Usa MediaPipe Object Detector (EfficientDet Lite0) para localizar personas.
- Puntúa ventanas temporales por presencia de personas, confianza de detección y cambios visuales/movimiento.
- Selecciona ventanas que no se solapan para evitar clips repetidos del mismo tramo.
- Exporta clips verticales 9:16 en WebM, sin subtítulos, textos ni marcas de agua.
- Durante la exportación vuelve a detectar personas para ajustar el encuadre.

## Límites importantes
- La selección es heurística: detecta personas y movimiento; no entiende semánticamente si una conversación o una frase es viral/interesante.
- La detección de personas depende de que sean visibles y del modelo descargado.
- No hay garantía de que un navegador pueda decodificar todos los vídeos de 9 GB. El vídeo se lee localmente, pero el códec, la RAM, el espacio temporal y el navegador imponen límites.
- La exportación se realiza en tiempo real para conservar el audio y el vídeo.
- Requiere conexión la primera vez para descargar MediaPipe, su modelo y WASM.
- Salida WebM; la compatibilidad depende del navegador. Se recomienda Chrome o Edge actualizado.

## Privacidad
El archivo de vídeo no se envía a un backend de CLIPMASTER. Los recursos del detector se descargan desde jsDelivr y Google Storage.

## Publicación
GitHub Pages sirve index.html, styles.css y app.js.