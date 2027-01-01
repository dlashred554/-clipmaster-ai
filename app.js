import { ObjectDetector, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const $ = id => document.getElementById(id);
const video = $("sourceVideo");
let file=null, objectUrl=null, detector=null, audioCtx=null, audioSource=null, busy=false;
let candidates=[], selected=[], faceCenter=null, scanFrames=[];
const MODEL_URL="https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite";
const WASM_URL="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const fmt=n=>n<1024**3?(n/1024**2).toFixed(0)+" MB":(n/1024**3).toFixed(2)+" GB";
const clock=s=>{const m=Math.floor(s/60),r=Math.floor(s%60);return String(m).padStart(2,"0")+":"+String(r).padStart(2,"0")};
function setStatus(t,p){$("statusText").textContent=t;$("progressBar").style.width=Math.max(0,Math.min(100,p))+"%";$("progressValue").textContent=Math.round(p)+"%";}
function load(f){
 if(!f||!f.type.startsWith("video/"))return alert("Selecciona un vídeo MP4, MOV o WEBM.");
 if(objectUrl)URL.revokeObjectURL(objectUrl);
 file=f;objectUrl=URL.createObjectURL(f);video.src=objectUrl;
 $("fileName").textContent=f.name;$("fileInfo").textContent=fmt(f.size)+" · Preparando vídeo…";
 $("uploadPanel").classList.add("hidden");$("videoPanel").classList.remove("hidden");$("startButton").disabled=false;
 video.onloadedmetadata=()=>{$("fileInfo").textContent=fmt(f.size)+" · "+clock(video.duration)+" · "+video.videoWidth+"×"+video.videoHeight;$("startButton").disabled=false;};
}
$("videoFile").addEventListener("change",e=>load(e.target.files[0]));
$("dropzone").addEventListener("dragover",e=>{e.preventDefault();$("dropzone").classList.add("drag")});
$("dropzone").addEventListener("dragleave",()=> $("dropzone").classList.remove("drag"));
$("dropzone").addEventListener("drop",e=>{e.preventDefault();$("dropzone").classList.remove("drag");load(e.dataTransfer.files[0]);});
$("removeButton").onclick=()=>{if(busy)return;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;file=null;video.removeAttribute("src");video.load();$("videoPanel").classList.add("hidden");$("uploadPanel").classList.remove("hidden");$("startButton").disabled=true;$("clips").innerHTML="";};
async function initDetector(){
 if(detector)return;
 setStatus("Descargando detector de personas…",3);
 const vision=await FilesetResolver.forVisionTasks(WASM_URL);
 detector=await ObjectDetector.createFromOptions(vision,{baseOptions:{modelAssetPath:MODEL_URL,delegate:"CPU"},runningMode:"VIDEO",scoreThreshold:.35,categoryAllowlist:["person"]});
}
function seek(t){
 const target=Math.min(Math.max(0,t),Math.max(0,video.duration-.05));
 if(video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-target)<.05)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const done=()=>{cleanup();resolve();},err=()=>{cleanup();reject(new Error("No se pudo analizar este vídeo."));};
  const cleanup=()=>{video.removeEventListener("seeked",done);video.removeEventListener("error",err);};
  video.addEventListener("seeked",done,{once:true});video.addEventListener("error",err,{once:true});
  video.currentTime=target;
 });
}
async function scan(){
 await initDetector();
 const duration=video.duration, step=Math.max(2,duration/240), canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
 canvas.width=160;canvas.height=90;
 let previous=null;scanFrames=[];
 for(let t=0;t<duration;t+=step){
  await seek(t);ctx.drawImage(video,0,0,160,90);
  const data=ctx.getImageData(0,0,160,90).data;let motion=0;
  if(previous){for(let i=0;i<data.length;i+=16)motion+=Math.abs(data[i]-previous[i])+Math.abs(data[i+1]-previous[i+1])+Math.abs(data[i+2]-previous[i+2]);motion/=data.length/16;}
  previous=new Uint8ClampedArray(data);
  let face=null;
  try{const result=detector.detectForVideo(video,performance.now());if(result.detections?.length){const d=result.detections.sort((a,b)=>(b.categories?.[0]?.score||0)-(a.categories?.[0]?.score||0))[0];const b=d.boundingBox;face={x:(b.originX+b.width/2)/video.videoWidth,y:(b.originY+b.height/2)/video.videoHeight,score:d.categories?.[0]?.score||.5};}}catch{}
  scanFrames.push({t,motion,face});
  setStatus("Analizando imágenes: "+clock(t)+" / "+clock(duration),8+Math.min(72,t/duration*72));
 }
 const clipLen=Math.min(35,Math.max(18,duration/5));
 const stepWindow=Math.max(step,Math.floor(clipLen/2));
 candidates=[];
 for(let start=0;start+Math.min(12,duration)<=duration;start+=stepWindow){
  const end=Math.min(duration,start+clipLen),items=scanFrames.filter(x=>x.t>=start&&x.t<end);
  if(!items.length)continue;
  const faces=items.filter(x=>x.face),motion=items.reduce((s,x)=>s+x.motion,0)/items.length;
  const faceRate=faces.length/items.length;
  const avgFace=faces.length?faces.reduce((s,x)=>s+x.face.score,0)/faces.length:0;
  const score=faceRate*65+avgFace*20+Math.min(motion/18,1)*15;
  if(score>8)candidates.push({start,end,score,faceRate,face:faces.length?faces[Math.floor(faces.length/2)].face:null});
 }
 candidates.sort((a,b)=>b.score-a.score);
 selected=[];
 for(const c of candidates){if(selected.length>=Number($("clipCount").value))break;if(selected.every(x=>c.start>=x.end+3||c.end<=x.start-3))selected.push(c);}
 selected.sort((a,b)=>a.start-b.start);
 if(!selected.length)throw new Error("No se detectaron personas o momentos con suficiente movimiento. Prueba otro vídeo con personas visibles.");
 renderCandidates();
}
function renderCandidates(){
 $("clips").innerHTML="";
 selected.forEach((c,i)=>{
  const el=document.createElement("div");el.className="clip-card";
  el.innerHTML='<div class="clip-number">CLIP '+(i+1)+'</div><b>'+clock(c.start)+' – '+clock(c.end)+'</b><small>Duración '+Math.round(c.end-c.start)+' s · Calidad '+Math.round(c.score)+'/100 · Sin solapamiento</small><span class="clip-state">Pendiente de exportar</span>';
  $("clips").append(el);
 });
 $("resultPanel").classList.remove("hidden");$("exportButton").disabled=false;
}
function cropDraw(ctx,w,h){
 const vw=video.videoWidth,vh=video.videoHeight,target=w/h;
 let sw,sh,sx,sy;
 if(vw/vh>target){sh=vh;sw=vh*target;sx=(vw-sw)/2;sy=0;}else{sw=vw;sh=vw/target;sx=0;sy=(vh-sh)/2;}
 if(faceCenter){const cx=faceCenter.x*vw,cy=faceCenter.y*vh;sx=Math.max(0,Math.min(vw-sw,cx-sw/2));sy=Math.max(0,Math.min(vh-sh,cy-sh/2));}
 ctx.drawImage(video,sx,sy,sw,sh,0,0,w,h);
}
async function exportClip(c,index){
 const canvas=document.createElement("canvas");canvas.width=720;canvas.height=1280;
 const ctx=canvas.getContext("2d");
 const stream=canvas.captureStream(30);
 if(!audioCtx)audioCtx=new AudioContext();
 if(audioCtx.state==="suspended")await audioCtx.resume();
 if(!audioSource)audioSource=audioCtx.createMediaElementSource(video);
 const audioDest=audioCtx.createMediaStreamDestination();audioSource.connect(audioDest);
 audioDest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
 const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(x=>MediaRecorder.isTypeSupported(x));
 if(!mime)throw new Error("Este navegador no admite exportación WebM. Usa Chrome o Edge actualizado.");
 const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000});
 const parts=[];recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
 const stopped=new Promise(resolve=>recorder.onstop=()=>resolve(new Blob(parts,{type:mime})));
 await seek(c.start);faceCenter=c.face;
 let lastDetect=0,raf=0;
 const draw=now=>{
  if(now-lastDetect>180){lastDetect=now;try{const r=detector.detectForVideo(video,now);if(r.detections?.length){const d=r.detections.sort((a,b)=>(b.categories?.[0]?.score||0)-(a.categories?.[0]?.score||0))[0],b=d.boundingBox;faceCenter={x:(b.originX+b.width/2)/video.videoWidth,y:(b.originY+b.height/2)/video.videoHeight};}}catch{}}
  cropDraw(ctx,canvas.width,canvas.height);raf=requestAnimationFrame(draw);
 };
 recorder.start(1000);raf=requestAnimationFrame(draw);
 const ended=new Promise((resolve,reject)=>{const timer=setTimeout(resolve,(c.end-c.start)*1000+1800);video.addEventListener("ended",()=>{clearTimeout(timer);resolve();},{once:true});});
 await video.play();
 const timer=setInterval(()=>{if(video.currentTime>=c.end){clearInterval(timer);video.pause();}},100);
 await ended;clearInterval(timer);cancelAnimationFrame(raf);
 if(recorder.state!=="inactive")recorder.stop();
 const blob=await stopped;stream.getTracks().forEach(t=>t.stop());audioSource.disconnect(audioDest);
 if(blob.size<10000)throw new Error("No se pudo generar el clip "+(index+1));
 return blob;
}
$("startButton").onclick=async()=>{
 if(!file||busy)return;busy=true;$("startButton").disabled=true;$("resultPanel").classList.add("hidden");$("clips").innerHTML="";
 try{setStatus("Preparando análisis local…",2);await scan();setStatus("Análisis terminado. Momentos únicos encontrados.",82);$("statusText").textContent=selected.length+" momentos diferentes seleccionados. Pulsa Exportar clips.";}
 catch(e){console.error(e);setStatus("No se pudo analizar el vídeo.",100);$("statusText").textContent=e.message||String(e);}
 finally{busy=false;$("startButton").disabled=false;}
};
$("exportButton").onclick=async()=>{
 if(busy||!selected.length)return;busy=true;$("exportButton").disabled=true;
 try{
  for(let i=0;i<selected.length;i++){
   $("statusText").textContent="Exportando clip "+(i+1)+" de "+selected.length+"…";
   const blob=await exportClip(selected[i],i);
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="CLIPMASTER_clip_"+String(i+1).padStart(2,"0")+".webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
   const cards=$("clips").children;cards[i].querySelector(".clip-state").textContent="Exportado ✓";
   setStatus("Exportando clips…",82+(i+1)/selected.length*18);
  }
  $("statusText").textContent="Todos los clips se han exportado sin subtítulos.";
 }catch(e){console.error(e);$("statusText").textContent="Error al exportar: "+(e.message||e);}
 finally{busy=false;$("exportButton").disabled=false;}
};
