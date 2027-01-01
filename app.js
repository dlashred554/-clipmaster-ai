const fileInput = document.getElementById('videoFile');
const dropzone = document.getElementById('dropzone');
const sourceVideo = document.getElementById('sourceVideo');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileMeta = document.getElementById('fileMeta');
const previewWrap = document.getElementById('previewWrap');
const emptyNote = document.getElementById('emptyNote');
const analyzeButton = document.getElementById('analyzeButton');
const buttonHint = document.getElementById('buttonHint');
const progressPanel = document.getElementById('progressPanel');
let currentUrl = null;
let currentFile = null;

const formatBytes = bytes => {
  if (bytes < 1024**2) return `${(bytes/1024).toFixed(0)} KB`;
  if (bytes < 1024**3) return `${(bytes/1024**2).toFixed(1)} MB`;
  return `${(bytes/1024**3).toFixed(2)} GB`;
};
const formatTime = seconds => {
  if (!Number.isFinite(seconds)) return 'Duración no disponible';
  const h = Math.floor(seconds/3600), m = Math.floor(seconds%3600/60), s = Math.floor(seconds%60);
  return h ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
};

function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith('video/')) {
    alert('Selecciona un archivo de vídeo compatible.');
    return;
  }
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentFile = file;
  currentUrl = URL.createObjectURL(file);
  sourceVideo.src = currentUrl;
  fileName.textContent = file.name;
  fileMeta.textContent = `${formatBytes(file.size)} · Leyendo duración…`;
  fileInfo.classList.remove('hidden');
  previewWrap.classList.remove('hidden');
  emptyNote.classList.add('hidden');
  analyzeButton.disabled = true;
  buttonHint.textContent = 'Preparando vista previa…';

  sourceVideo.onloadedmetadata = () => {
    fileMeta.textContent = `${formatBytes(file.size)} · ${formatTime(sourceVideo.duration)}`;
    analyzeButton.disabled = false;
    buttonHint.textContent = 'Vídeo cargado. El análisis inteligente se incorporará en la siguiente fase.';
  };
  sourceVideo.onerror = () => {
    buttonHint.textContent = 'No se pudo leer este vídeo. Prueba con MP4 H.264.';
  };
}

fileInput.addEventListener('change', e => loadFile(e.target.files[0]));
['dragenter','dragover'].forEach(name => dropzone.addEventListener(name, e => {
  e.preventDefault(); dropzone.classList.add('dragover');
}));
['dragleave','drop'].forEach(name => dropzone.addEventListener(name, e => {
  e.preventDefault(); dropzone.classList.remove('dragover');
}));
dropzone.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));

document.getElementById('removeVideo').addEventListener('click', () => {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = null; currentFile = null;
  sourceVideo.removeAttribute('src'); sourceVideo.load();
  fileInput.value = '';
  fileInfo.classList.add('hidden'); previewWrap.classList.add('hidden');
  emptyNote.classList.remove('hidden'); analyzeButton.disabled = true;
  buttonHint.textContent = 'Selecciona un vídeo para continuar.';
});

analyzeButton.addEventListener('click', () => {
  if (!currentFile) return;
  progressPanel.classList.remove('hidden');
  document.getElementById('progressLabel').textContent = 'Preparación';
  document.getElementById('progressBar').style.width = '100%';
  document.getElementById('progressText').textContent =
    'Vídeo cargado correctamente. Esta versión es la base de la aplicación: todavía no ejecuta detección de momentos ni exporta clips. Esas funciones se implementarán en las siguientes fases.';
  buttonHint.textContent = 'La preparación local ha terminado.';
  progressPanel.scrollIntoView({behavior:'smooth', block:'nearest'});
});
