import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0";

const $ = id => document.getElementById(id);
const input=$("videoFile"), video=$("sourceVideo"), drop=$("dropzone");
let file=null, objectUrl=null, asr=null, chunks=[], currentStyle="box", mediaAudioContext=null, mediaSourceNode=null;
const fmtBytes=n=>n<1048576?`${(n/1024).toFixed(0)} KB`:`${(n/1048576).toFixed(1)} MB`;
const time=s=>{s=Math.max(0,s||0);return `${String(Math.floor(s/60)).padStart(2,"0")}:${(s%60).toFixed(2).padStart(5,"0")}`};
function status(t,p){$("progressPanel").classList.remove("hidden");$("progressText").textContent=t;$("progressLabel").textContent=`${Math.round(p)}%`;$("progressBar").style.width=`${p}%`;}
function loadFile(f){
 if(!f||!f.type.startsWith("video/"))return alert("Selecciona un vídeo compatible.");
 if(objectUrl)URL.revokeObjectURL(objectUrl);file=f;objectUrl=URL.createObjectURL(f);video.src=objectUrl;
 $("fileInfo").classList.remove("hidden");$("fileName").textContent=f.name;$("fileDetails").textContent=`${fmtBytes(f.size)} · Leyendo duración…`;
 $("videoStage").classList.remove("hidden");$("emptyNote").classList.add("hidden");$("transcribeButton").disabled=false;$("analyzeButton").disabled=false;
 video.onloadedmetadata=()=>{$("fileDetails").textContent=`${fmtBytes(f.size)} · ${time(video.duration)}`;$("buttonHint").textContent="Vídeo listo. Puedes transcribirlo o pegar tu texto.";};
}
input.addEventListener("change",e=>loadFile(e.target.files[0]));
["dragenter","dragover"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.add("dragover")}));
["dragleave","drop"].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.remove("dragover")}));
drop.addEventListener("drop",e=>loadFile(e.dataTransfer.files[0]));
$("removeVideo").addEventListener("click",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;file=null;video.removeAttribute("src");video.load();input.value="";$("fileInfo").classList.add("hidden");$("videoStage").classList.add("hidden");$("emptyNote").classList.remove("hidden");$("transcribeButton").disabled=true;$("analyzeButton").disabled=true;});
function setMode(m){const manual=m==="manual";$("automaticMode").classList.toggle("active",!manual);$("manualMode").classList.toggle("active",manual);$("automaticMode").setAttribute("aria-pressed",String(!manual));$("manualMode").setAttribute("aria-pressed",String(manual));$("modeDescription").textContent=manual?"Tú eliges el texto, los momentos y la persona que quieres mantener encuadrada.":"Analiza el vídeo y prepara momentos distintos con calidad suficiente.";$("trackingLabel").textContent=manual?"Elegir persona pulsando sobre el vídeo":"Seguir al que está hablando";$("trackingHelp").textContent=manual?"La selección directa de persona se conectará en la fase de seguimiento.":"El cambio automático de hablante requiere el motor audiovisual de la siguiente fase.";$("manualPersonBox").classList.toggle("hidden",!manual);}
$("automaticMode").onclick=()=>setMode("auto");$("manualMode").onclick=()=>setMode("manual");
document.querySelectorAll('input[name="transcription"]').forEach(r=>r.addEventListener("change",()=>{const manual=r.checked&&r.value==="manual";$("transcriptInput").classList.toggle("hidden",!manual);$("transcribeButton").classList.toggle("hidden",manual);}));
function renderSubtitle(text){
 const el=$("subtitlePreview");el.className=`subtitle-preview style-${currentStyle}`;el.style.fontSize=`${$("subtitleSize").value}px`;el.style.setProperty("--subtitle-bottom",`${$("subtitlePosition").value}%`);
 if(currentStyle==="karaoke"){const words=(text||"Tu vídeo tendrá subtítulos limpios y legibles").split(/\s+/);el.innerHTML=words.map((w,i)=>`<span class="word">${escapeHtml(w)}</span>`).join(" ");}
 else el.textContent=text||"Tu vídeo tendrá subtítulos limpios y legibles";
 el.classList.toggle("hidden",!$("showSubtitles").checked);
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelectorAll(".style-choice").forEach(b=>b.onclick=()=>{document.querySelectorAll(".style-choice").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentStyle=b.dataset.style;renderSubtitle($("transcriptResult").value.slice(0,90));});
["subtitleSize","subtitlePosition","showSubtitles"].forEach(id=>$(id).addEventListener("input",()=>renderSubtitle($("transcriptResult").value.slice(0,90))));
$("transcriptResult").addEventListener("input",()=>{const t=$("transcriptResult").value;$("wordCount").textContent=`${t.trim()?t.trim().split(/\s+/).length:0} palabras`;renderSubtitle(t.slice(0,90));$("downloadSrt").disabled=!t.trim();});
async function extractAudio(){
 if(!("MediaRecorder" in window)||!("AudioContext" in window))throw new Error("Este navegador no permite capturar audio localmente. Usa Chrome o Edge actualizado.");
 if(!mediaAudioContext)mediaAudioContext=new AudioContext({sampleRate:16000});
 if(mediaAudioContext.state==="suspended")await mediaAudioContext.resume();
 if(!mediaSourceNode)mediaSourceNode=mediaAudioContext.createMediaElementSource(video);
 const destination=mediaAudioContext.createMediaStreamDestination();
 mediaSourceNode.connect(destination);
 const mimeType=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":(MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"");
 if(!mimeType){mediaSourceNode.disconnect(destination);throw new Error("Tu navegador no admite grabación de audio WebM.");}
 const recorder=new MediaRecorder(destination.stream,{mimeType});
 const parts=[];
 const stopped=new Promise((resolve,reject)=>{
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data);};
  recorder.onerror=e=>reject(e.error||new Error("Error capturando el audio del vídeo."));
  recorder.onstop=()=>resolve(new Blob(parts,{type:recorder.mimeType||"audio/webm"}));
 });
 const previousMuted=video.muted,previousVolume=video.volume;
 video.pause();
 video.muted=false;video.volume=1;
 try{
  if(video.readyState<2)await new Promise((resolve,reject)=>{video.addEventListener("loadeddata",resolve,{once:true});video.addEventListener("error",()=>reject(new Error("No se pudo leer el vídeo.")),{once:true});});
  video.currentTime=0;
  if(video.seeking)await new Promise(resolve=>video.addEventListener("seeked",resolve,{once:true}));
  recorder.start(1000);
  const ended=new Promise((resolve,reject)=>{
   video.addEventListener("ended",resolve,{once:true});
   video.addEventListener("error",()=>reject(new Error("El vídeo se interrumpió durante la captura.")),{once:true});
  });
  await video.play();
  $("engineNote").textContent="Capturando el audio localmente. El vídeo se reproducirá a velocidad normal.";
  const update=()=>{if(Number.isFinite(video.duration)&&video.duration>0)status("Capturando audio…",40+Math.min(12,video.currentTime/video.duration*12));};
  video.addEventListener("timeupdate",update);
  try{await ended;}finally{video.removeEventListener("timeupdate",update);}
  if(recorder.state!=="inactive")recorder.stop();
  const blob=await stopped;
  return blob;
 }catch(error){
  if(recorder.state!=="inactive")recorder.stop();
  try{await stopped;}catch{}
  throw error;
 }finally{
  mediaSourceNode.disconnect(destination);
  video.muted=previousMuted;video.volume=previousVolume;
 }
}
async function wavToFloat(blob){
 const buf=await blob.arrayBuffer();const ctx=new AudioContext({sampleRate:16000});
 const decoded=await ctx.decodeAudioData(buf);const ch=decoded.getChannelData(0);const copy=new Float32Array(ch);await ctx.close();return copy;
}
$("transcribeButton").addEventListener("click",async()=>{
 if(!file)return;
 $("transcribeButton").disabled=true;$("engineNote").textContent="Preparando motor local…";status("Cargando motor de audio…",5);
 try{
  if(!asr){
   env.allowLocalModels=false;
   asr=await pipeline("automatic-speech-recognition","Xenova/whisper-tiny",{
    device:"wasm",
    dtype:"fp32",
    progress_callback:p=>{
     if(p.status==="progress"){
      const pct=Number.isFinite(p.progress)?p.progress:0;
      status(`Descargando Whisper FP32 (${p.file||"archivo"})…`,Math.min(38,5+pct*.33));
     }else if(p.status==="done"){
      status("Preparando el modelo Whisper…",38);
     }
    }
   });
  }
  status("Capturando el audio del vídeo…",40);const audioBlob=await extractAudio();status("Preparando audio…",55);const audio=await wavToFloat(audioBlob);
  status("Whisper está transcribiendo. Puede tardar…",65);
  const out=await asr(audio,{language:"spanish",task:"transcribe",return_timestamps:true,chunk_length_s:30,stride_length_s:5});
  chunks=(out.chunks||[]).map(c=>({start:c.timestamp?.[0]??0,end:c.timestamp?.[1]??0,text:c.text||""})).filter(c=>c.text.trim());
  $("transcriptResult").value=out.text||chunks.map(c=>c.text).join(" ");$("transcriptStatus").textContent="Transcripción generada localmente";$("transcriptResult").dispatchEvent(new Event("input"));$("downloadSrt").disabled=!chunks.length;status("Transcripción terminada.",100);$("engineNote").textContent="Motor Whisper listo. El texto se ha procesado en este navegador.";
 }catch(err){console.error(err);status("No se pudo completar la transcripción.",100);$("engineNote").textContent=`No se pudo iniciar Whisper: ${err.message||err}. Recarga la página y vuelve a intentarlo; si se repite, puede ser una incompatibilidad del modelo o falta de memoria.`;}
 finally{$("transcribeButton").disabled=false;}
});
$("analyzeButton").addEventListener("click",()=>{
 const manual=document.querySelector('input[name="transcription"]:checked').value==="manual";
 if(manual){$("transcriptResult").value=$("transcriptInput").value.trim();$("transcriptStatus").textContent="Texto introducido manualmente";$("transcriptResult").dispatchEvent(new Event("input"));$("results").scrollIntoView({behavior:"smooth"});}
 else if(!$("transcriptResult").value.trim()){$("transcribeButton").click();$("results").scrollIntoView({behavior:"smooth"});}
 else $("results").scrollIntoView({behavior:"smooth"});
});
function srtTime(s){const ms=Math.round(s*1000),h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000),mil=ms%1000;return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")},${String(mil).padStart(3,"0")}`;}
$("downloadSrt").onclick=()=>{if(!chunks.length)return;const srt=chunks.map((c,i)=>`${i+1}\n${srtTime(c.start)} --> ${srtTime(c.end||c.start+2)}\n${c.text.trim()}`).join("\n\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([srt],{type:"text/srt;charset=utf-8"}));a.download="clipmaster_subtitulos.srt";a.click();URL.revokeObjectURL(a.href);};
renderSubtitle("Tu vídeo tendrá subtítulos limpios y legibles");
