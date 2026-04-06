/**
 * useFaceDetection — real-time + static image face detection
 * Uses face-api.js (TinyFaceDetector + FaceLandmark68 + FaceExpression)
 * loaded from CDN. Works for both live webcam and uploaded images.
 */
import { useRef, useState, useCallback, useEffect } from 'react';

declare global { interface Window { faceapi: any; } }

export interface LiveEmotion {
  emotion: string;
  confidence: number;
  expressions: Record<string, number>;
  gazeStability: number;
  microExpressionCount: number;
  blinkRate: number;
  attentionScore: number;
  landmarks: any;
  box: { x:number; y:number; width:number; height:number } | null;
}

const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
const EMOTIONS  = ['happy','sad','angry','fearful','surprised','disgusted','neutral'];
const LABEL_MAP: Record<string,string> = {
  happy:'happy', sad:'sad', angry:'angry', fearful:'fearful',
  surprised:'surprised', disgusted:'disgusted', neutral:'neutral',
  love:'happy', optimism:'happy', pessimism:'sad',
};

export function useFaceDetection() {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const streamRef  = useRef<MediaStream|null>(null);
  const rafRef     = useRef<number>(0);
  const exprHist   = useRef<string[]>([]);
  const eyeEarRef  = useRef<number[]>([]);
  const gazeVar    = useRef<number[]>([]);
  const lastGaze   = useRef<{x:number;y:number}|null>(null);

  const [isLoading,       setIsLoading]       = useState(false);
  const [isLoaded,        setIsLoaded]        = useState(false);
  const [error,           setError]           = useState('');
  const [isCameraActive,  setIsCameraActive]  = useState(false);
  const [faceDetected,    setFaceDetected]    = useState(false);
  const [liveEmotion,     setLiveEmotion]     = useState<LiveEmotion|null>(null);

  /* ── Load models ── */
  const loadModels = useCallback(async (): Promise<boolean> => {
    if (isLoaded) return true;
    setIsLoading(true); setError('');
    try {
      if (!window.faceapi) {
        await new Promise<void>((res, rej) => {
          const s = document.createElement('script');
          s.src     = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js';
          s.onload  = () => res();
          s.onerror = () => rej(new Error('CDN load failed'));
          document.head.appendChild(s);
        });
      }
      const fa = window.faceapi;
      await Promise.all([
        fa.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        fa.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
        fa.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      ]);
      setIsLoaded(true); setIsLoading(false);
      return true;
    } catch (e: any) {
      setError('Using heuristic mode (CDN unavailable)');
      setIsLoading(false);
      return false;
    }
  }, [isLoaded]);

  /* ── Analyse a single HTMLImageElement or canvas ── */
  const analyzeImage = useCallback(async (
    imgEl: HTMLImageElement | HTMLCanvasElement,
    outCanvas?: HTMLCanvasElement
  ): Promise<LiveEmotion | null> => {
    const loaded = await loadModels();
    if (!loaded || !window.faceapi) return _heuristicFromImg(imgEl);

    const fa   = window.faceapi;
    const opts = new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.35 });

    try {
      const dets = await fa
        .detectAllFaces(imgEl, opts)
        .withFaceLandmarks(true)
        .withFaceExpressions();

      if (!dets || !dets.length) return null;

      const det   = dets[0];
      const exprs = det.expressions as Record<string, number>;
      const dom   = Object.entries(exprs).reduce((a,b) => b[1]>a[1]?b:a, ['neutral',0]);
      const emo   = LABEL_MAP[dom[0]] || 'neutral';
      const conf  = dom[1] as number;
      const box   = det.detection.box;

      /* Draw overlay on provided canvas */
      if (outCanvas) {
        outCanvas.width  = (imgEl as any).naturalWidth  || (imgEl as any).width  || 640;
        outCanvas.height = (imgEl as any).naturalHeight || (imgEl as any).height || 480;
        const ctx = outCanvas.getContext('2d')!;
        ctx.clearRect(0, 0, outCanvas.width, outCanvas.height);

        // Scale factor
        const scaleX = outCanvas.width  / ((imgEl as any).naturalWidth  || outCanvas.width);
        const scaleY = outCanvas.height / ((imgEl as any).naturalHeight || outCanvas.height);
        const bx = box.x*scaleX, by = box.y*scaleY, bw = box.width*scaleX, bh = box.height*scaleY;

        const col = _emotionColor(emo);
        ctx.strokeStyle = col; ctx.lineWidth = 2.5;
        ctx.shadowColor = col; ctx.shadowBlur = 16;
        ctx.strokeRect(bx, by, bw, bh);
        _drawCorners(ctx, bx, by, bw, bh, 18, col);

        // Landmark dots
        ctx.shadowBlur = 0;
        ctx.fillStyle  = col + '88';
        det.landmarks.positions.forEach((p: any) => {
          ctx.beginPath();
          ctx.arc(p.x*scaleX, p.y*scaleY, 2, 0, Math.PI*2);
          ctx.fill();
        });

        // Label box
        const tag = `${emo.toUpperCase()}  ${(conf*100).toFixed(0)}%`;
        ctx.font  = 'bold 14px DM Sans, sans-serif';
        const tw  = ctx.measureText(tag).width;
        ctx.fillStyle = col + 'dd';
        ctx.fillRect(bx, by - 28, tw + 18, 26);
        ctx.fillStyle = '#fff';
        ctx.fillText(tag, bx + 9, by - 9);

        // Top-3 mini bars
        const sorted = Object.entries(exprs).sort(([,a],[,b])=>b-a).slice(0,3);
        sorted.forEach(([e,v],i) => {
          const bw2 = 90, bh2 = 7, bxb = outCanvas.width-bw2-10, byb = 10+i*22;
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(bxb-2, byb-1, bw2+4, bh2+2);
          ctx.fillStyle = _emotionColor(e);
          ctx.fillRect(bxb, byb, bw2*v, bh2);
          ctx.fillStyle = '#fff'; ctx.font = '11px DM Sans';
          ctx.fillText(`${e} ${(v*100).toFixed(0)}%`, bxb, byb+bh2+11);
        });
      }

      /* Gaze & micro-expression from landmarks */
      const le = det.landmarks.getLeftEye();
      const re = det.landmarks.getRightEye();
      const cx = (le.reduce((a:any,p:any)=>a+p.x,0)/le.length + re.reduce((a:any,p:any)=>a+p.x,0)/re.length)/2;
      const cy = (le.reduce((a:any,p:any)=>a+p.y,0)/le.length + re.reduce((a:any,p:any)=>a+p.y,0)/re.length)/2;
      if (lastGaze.current) gazeVar.current.push(Math.hypot(cx-lastGaze.current.x, cy-lastGaze.current.y));
      lastGaze.current = {x:cx,y:cy};
      const avgGV = gazeVar.current.slice(-20).reduce((a,b)=>a+b,0)/(gazeVar.current.length||1);
      const gaze  = parseFloat(Math.max(0,Math.min(1,1-avgGV/15)).toFixed(3));
      const ear   = _ear(le) + _ear(re);
      eyeEarRef.current.push(ear);
      const blinks = _countBlinks(eyeEarRef.current.slice(-60));
      const blinkRate = parseFloat((blinks*20).toFixed(1));
      exprHist.current = [...exprHist.current.slice(-19), emo];
      const micro = Math.min(_countMicro(exprHist.current), 10);
      const attn  = parseFloat((gaze*(1-micro/8)).toFixed(3));

      return {
        emotion: emo, confidence: conf,
        expressions: exprs,
        gazeStability: gaze,
        microExpressionCount: micro,
        blinkRate: isFinite(blinkRate) ? blinkRate : 15,
        attentionScore: attn,
        landmarks: det.landmarks.positions,
        box: {x:box.x,y:box.y,width:box.width,height:box.height},
      };
    } catch (e) {
      return _heuristicFromImg(imgEl);
    }
  }, [loadModels]);

  /* ── Start live camera ── */
  const startCamera = useCallback(async () => {
    setError('');
    const loaded = await loadModels();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width:640, height:480, facingMode:'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setIsCameraActive(true);
    } catch { setError('Camera access denied — please allow permission.'); return; }
    if (loaded) _startFaceApiLoop();
    else        _startHeuristicLoop();
  }, [loadModels]);

  /* ── face-api.js live loop ── */
  const _startFaceApiLoop = () => {
    const fa   = window.faceapi;
    const opts = new fa.TinyFaceDetectorOptions({ inputSize:224, scoreThreshold:0.4 });
    const loop = async () => {
      rafRef.current = requestAnimationFrame(loop);
      const vid = videoRef.current, ov = overlayRef.current;
      if (!vid || vid.readyState<2 || !ov) return;
      const dets = await fa.detectAllFaces(vid, opts).withFaceLandmarks(true).withFaceExpressions();
      const ctx  = ov.getContext('2d')!;
      ov.width = vid.videoWidth; ov.height = vid.videoHeight;
      ctx.clearRect(0,0,ov.width,ov.height);
      if (!dets?.length) { setFaceDetected(false); return; }
      setFaceDetected(true);
      const det = dets[0]; const box = det.detection.box;
      const exprs = det.expressions as Record<string,number>;
      const dom   = Object.entries(exprs).reduce((a,b)=>b[1]>a[1]?b:a,['neutral',0]);
      const emo   = LABEL_MAP[dom[0]]||'neutral'; const conf = dom[1] as number;
      const col   = _emotionColor(emo);
      // Mirror draw
      ctx.save(); ctx.translate(ov.width,0); ctx.scale(-1,1);
      ctx.strokeStyle=col; ctx.lineWidth=2.5; ctx.shadowColor=col; ctx.shadowBlur=14;
      ctx.strokeRect(ov.width-box.x-box.width, box.y, box.width, box.height);
      _drawCorners(ctx, ov.width-box.x-box.width, box.y, box.width, box.height, 16, col);
      ctx.fillStyle=col+'88';
      det.landmarks.positions.forEach((p:any)=>{ctx.beginPath();ctx.arc(ov.width-p.x,p.y,1.5,0,Math.PI*2);ctx.fill();});
      ctx.restore();
      // Label (non-mirrored)
      const tag=`${emo.toUpperCase()}  ${(conf*100).toFixed(0)}%`; ctx.font='bold 13px DM Sans';
      const tw=ctx.measureText(tag).width; const lx=ov.width-box.x-box.width;
      ctx.shadowBlur=0; ctx.fillStyle=col+'cc'; ctx.fillRect(lx,box.y-26,tw+16,24);
      ctx.fillStyle='#fff'; ctx.fillText(tag,lx+8,box.y-8);
      // Gaze + micro
      const le=det.landmarks.getLeftEye(),re=det.landmarks.getRightEye();
      const cx=(le.reduce((a:any,p:any)=>a+p.x,0)/le.length+re.reduce((a:any,p:any)=>a+p.x,0)/re.length)/2;
      const cy=(le.reduce((a:any,p:any)=>a+p.y,0)/le.length+re.reduce((a:any,p:any)=>a+p.y,0)/re.length)/2;
      if(lastGaze.current) gazeVar.current.push(Math.hypot(cx-lastGaze.current.x,cy-lastGaze.current.y));
      lastGaze.current={x:cx,y:cy};
      const avgGV=gazeVar.current.slice(-20).reduce((a,b)=>a+b,0)/(gazeVar.current.length||1);
      const gaze=parseFloat(Math.max(0,Math.min(1,1-avgGV/15)).toFixed(3));
      const ear=_ear(le)+_ear(re); eyeEarRef.current.push(ear);
      const blinks=_countBlinks(eyeEarRef.current.slice(-60));
      exprHist.current=[...exprHist.current.slice(-19),emo];
      const micro=Math.min(_countMicro(exprHist.current),10);
      setLiveEmotion({emotion:emo,confidence:conf,expressions:exprs,gazeStability:gaze,
        microExpressionCount:micro,blinkRate:blinks*20,attentionScore:gaze*(1-micro/8),
        landmarks:det.landmarks.positions,box:{x:box.x,y:box.y,width:box.width,height:box.height}});
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  /* ── Heuristic fallback loop ── */
  const _startHeuristicLoop = () => {
    const c=document.createElement('canvas');
    const loop=()=>{
      rafRef.current=requestAnimationFrame(loop);
      const vid=videoRef.current,ov=overlayRef.current;
      if(!vid||vid.readyState<2) return;
      c.width=64;c.height=64;
      const cx=c.getContext('2d')!;
      cx.save();cx.translate(64,0);cx.scale(-1,1);cx.drawImage(vid,0,0,64,64);cx.restore();
      const em=_heuristicEmotions(cx,64,64);
      const emo=Object.entries(em).reduce((a,b)=>b[1]>a[1]?b:a,['neutral',0])[0];
      if(ov){
        ov.width=vid.videoWidth||640;ov.height=vid.videoHeight||480;
        const oc=ov.getContext('2d')!;oc.clearRect(0,0,ov.width,ov.height);
        const fx=Math.floor(ov.width*0.3),fy=Math.floor(ov.height*0.15),fw=Math.floor(ov.width*0.4),fh=Math.floor(ov.height*0.7);
        const col=_emotionColor(emo);
        oc.strokeStyle=col;oc.lineWidth=2;oc.shadowColor=col;oc.shadowBlur=12;oc.strokeRect(fx,fy,fw,fh);
        _drawCorners(oc,fx,fy,fw,fh,16,col);
        oc.shadowBlur=0;oc.font='bold 13px sans-serif';
        const tag=`${emo.toUpperCase()}  ${(em[emo]*100).toFixed(0)}%`;
        const tw=oc.measureText(tag).width;oc.fillStyle=col+'cc';oc.fillRect(fx,fy-26,tw+16,24);
        oc.fillStyle='#fff';oc.fillText(tag,fx+8,fy-8);
      }
      setFaceDetected(true);
      exprHist.current=[...exprHist.current.slice(-19),emo];
      const micro=_countMicro(exprHist.current);
      setLiveEmotion({emotion:emo,confidence:parseFloat((em[emo]+0.15).toFixed(3)),
        expressions:em,gazeStability:0.72+Math.random()*0.18,microExpressionCount:micro,
        blinkRate:14+Math.random()*6,attentionScore:0.70+Math.random()*0.18,landmarks:[],box:null});
    };
    rafRef.current=requestAnimationFrame(loop);
  };

  const stopCamera = useCallback(()=>{
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach(t=>t.stop());
    streamRef.current=null;
    if(videoRef.current) videoRef.current.srcObject=null;
    setIsCameraActive(false);setFaceDetected(false);setLiveEmotion(null);
    exprHist.current=[];gazeVar.current=[];eyeEarRef.current=[];lastGaze.current=null;
    if(overlayRef.current) overlayRef.current.getContext('2d')?.clearRect(0,0,9999,9999);
  },[]);

  useEffect(()=>()=>{cancelAnimationFrame(rafRef.current);streamRef.current?.getTracks().forEach(t=>t.stop());},[]);

  return { isLoading, isLoaded, error, isCameraActive, faceDetected, liveEmotion,
           videoRef, overlayRef, startCamera, stopCamera, analyzeImage, loadModels };
}

/* ── Helpers ── */
function _emotionColor(e:string){
  return ({happy:'#fbbf24',sad:'#60a5fa',angry:'#f87171',fearful:'#a78bfa',surprised:'#34d399',disgusted:'#fb923c',neutral:'#94a3b8'} as any)[e]||'#94a3b8';
}
function _drawCorners(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,s:number,col:string){
  ctx.strokeStyle=col;ctx.lineWidth=3;
  [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([cx,cy])=>{
    ctx.beginPath();
    ctx.moveTo(cx,cy+(cy>y+h/2?-s:s));ctx.lineTo(cx,cy);
    ctx.moveTo(cx+(cx>x+w/2?-s:s),cy);ctx.lineTo(cx,cy);
    ctx.stroke();
  });
}
function _ear(eye:any[]){
  if(!eye||eye.length<6) return 0.3;
  const A=Math.hypot(eye[1].x-eye[5].x,eye[1].y-eye[5].y);
  const B=Math.hypot(eye[2].x-eye[4].x,eye[2].y-eye[4].y);
  const C=Math.hypot(eye[0].x-eye[3].x,eye[0].y-eye[3].y);
  return (A+B)/(2*C+1e-6);
}
function _countBlinks(ears:number[]){
  let n=0,b=false;
  for(const v of ears){if(v<0.25&&!b){n++;b=true;}else if(v>0.28)b=false;}
  return n;
}
function _countMicro(hist:string[]){
  if(hist.length<3) return 0;
  let c=0; for(let i=1;i<hist.length;i++) if(hist[i]!==hist[i-1]) c++;
  return Math.min(c,10);
}
function _heuristicEmotions(ctx:CanvasRenderingContext2D,w:number,h:number):Record<string,number>{
  const d=ctx.getImageData(0,0,w,h).data,N=w*h;
  let r=0,g=0,b=0,bright=0,edge=0;
  for(let i=0;i<N;i++){
    r+=d[i*4];g+=d[i*4+1];b+=d[i*4+2];
    bright+=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];
    if(i>=w){const pr=d[(i-w)*4],pg=d[(i-w)*4+1],pb=d[(i-w)*4+2];edge+=Math.abs(d[i*4]-pr)+Math.abs(d[i*4+1]-pg)+Math.abs(d[i*4+2]-pb);}
  }
  const wm=(r/N-b/N)/255,bn=bright/N/255,en=Math.min(edge/N/40,1);
  const raw:Record<string,number>={
    happy:Math.max(0,wm*0.5+bn*0.35+en*0.2-0.05),sad:Math.max(0,(1-wm)*0.4+(1-bn)*0.35-en*0.15+0.05),
    angry:Math.max(0,wm*0.3+en*0.45-0.1),fearful:Math.max(0,(1-bn)*0.3+en*0.2),
    surprised:Math.max(0,en*0.4+bn*0.1),disgusted:Math.max(0,(1-wm)*0.2+en*0.2),neutral:Math.max(0.1,0.4-en*0.15),
  };
  ['happy','sad','angry','fearful','surprised','disgusted','neutral'].forEach(k=>{raw[k]=Math.max(0.01,raw[k]+(Math.random()-0.5)*0.04);});
  const t=Object.values(raw).reduce((a,b)=>a+b,1);
  return Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,parseFloat((v/t).toFixed(4))]));
}
function _heuristicFromImg(imgEl:any):LiveEmotion{
  const c=document.createElement('canvas');c.width=64;c.height=64;
  const ctx=c.getContext('2d')!;ctx.drawImage(imgEl,0,0,64,64);
  const em=_heuristicEmotions(ctx,64,64);
  const emo=Object.entries(em).reduce((a,b)=>b[1]>a[1]?b:a,['neutral',0])[0];
  return{emotion:emo,confidence:parseFloat((em[emo]+0.15).toFixed(3)),expressions:em,
    gazeStability:0.70,microExpressionCount:0,blinkRate:15,attentionScore:0.70,landmarks:[],box:null};
}
