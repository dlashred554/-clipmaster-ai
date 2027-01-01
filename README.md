# CLIPMASTER AI

Aplicación web estática para preparar un estudio de clipping automático, pensada para publicarse en GitHub Pages.

## Estado actual: MVP 0.2

Incluye:
- Interfaz adaptable a ordenador y móvil.
- Selección y arrastre de archivos de vídeo.
- Vista previa local del vídeo.
- Lectura de nombre, tamaño y duración.
- Selector de modo automático/manual.
- Selector entre transcripción automática o texto pegado por el usuario.
- Diseño del flujo manual para elegir al protagonista pulsando sobre su imagen.
- No se envía el vídeo a ningún servidor.

Todavía NO incluye:
- Detección automática de mejores momentos.
- Transcripción o identificación de quién habla.
- Seguimiento visual del hablante.
- Detección real de personas y selección por toque/clic (el control está diseñado, falta conectar el modelo).
- Recorte 9:16 ni exportación de clips.
- Subtítulos automáticos.

No se deben confundir los controles de configuración visuales con funciones ya implementadas.

## Publicar en GitHub Pages

1. Crea un repositorio público llamado `clipmaster-ai`.
2. Sube `index.html`, `styles.css`, `app.js` y `README.md` a la raíz.
3. En GitHub entra en **Settings → Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**.
5. Selecciona `main` y `/ (root)`, y guarda.
6. Espera a que GitHub publique la web.

## Arquitectura prevista

- GitHub Pages: alojamiento estático.
- MediaPipe Tasks Vision: detección y seguimiento visual.
- Detección de voz y diarización local: identificar cambios de hablante.
- FFmpeg/FFmpeg.wasm: recorte, composición y exportación MP4.
- Modelos de transcripción locales o WebAssembly: localizar frases y momentos relevantes.

## Nota sobre el modo gratuito

GitHub Pages aloja los archivos de la web; no procesa vídeos. El análisis y renderizado se ejecutarán en el dispositivo del usuario. La velocidad y duración máxima dependerán de la memoria, CPU/GPU y compatibilidad del navegador. La identificación fiable de quién habla requiere combinar audio (diarización/actividad de voz) y vídeo (rostros), no basta con detectar una cara.
