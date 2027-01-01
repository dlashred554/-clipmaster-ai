# CLIPMASTER AI · Motor 0.3.2

## Qué incluye esta versión
- Interfaz renovada y responsive.
- Carga y previsualización local de vídeo.
- Modo Automático / Manual.
- Transcripción local con Whisper Tiny mediante Transformers.js (WASM FP32 para evitar la ruta de pesos cuantizados que provocaba el fallo de inicialización).
- Extracción local de audio con FFmpeg.wasm; el worker ESM se sirve desde el propio GitHub Pages para evitar el bloqueo de workers entre dominios.
- Texto de transcripción editable.
- Vista previa de subtítulos con estilos Limpio, Caja y Karaoke.
- Tamaño y posición vertical configurables.
- Exportación de subtítulos SRT cuando Whisper devuelve marcas de tiempo.

## Qué NO hace todavía
Esta versión no detecta automáticamente los mejores momentos, no identifica quién habla, no sigue personas, no permite aún seleccionar una persona pulsando sobre ella y no exporta clips de vídeo. Esas partes requieren los siguientes módulos del motor. No se debe confundir la transcripción real con un sistema completo de clipping.

## Publicación en GitHub Pages
1. Descarga y descomprime el ZIP.
2. En tu repositorio `-clipmaster-ai`, reemplaza `index.html`, `styles.css`, `app.js` y `README.md` por los de esta carpeta.
3. Haz Commit changes.
4. Espera a que GitHub Pages publique la nueva versión y recarga con Ctrl + F5.

## Requisitos / límites
- La primera transcripción descarga el modelo Whisper Tiny y los archivos FFmpeg.wasm desde sus distribuidores públicos.
- El vídeo y el audio se procesan en el navegador; no se suben a un backend de CLIPMASTER.
- Se necesita conexión para descargar las librerías y el modelo la primera vez.
- La velocidad depende del PC, memoria RAM, navegador y duración del vídeo. Whisper Tiny prioriza ligereza; puede cometer errores y el texto se puede corregir.
- Para vídeos largos, conviene probar primero con un archivo corto.
