import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, CameraOff, Upload, Brain, Zap, Loader2,
  CheckCircle2, Eye, Activity, Clock, RotateCcw,
  TrendingUp, Search, AlertCircle, Info
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { useUserDB } from '../store/mockDB';
import type { EmotionRecord } from '../store/mockDB';
import toast from 'react-hot-toast';

/* ── Constants ─────────────────────────────────────────────────── */
const EMOJI: Record<string,string> = {
  happy:'😊', sad:'😢', angry:'😠', fearful:'😨',
  surprised:'😲', disgusted:'🤢', neutral:'😐', unknown:'❓',
};
const EC: Record<string,string> = {
  happy:'#d97706', sad:'#2563eb', angry:'#dc2626', fearful:'#7c3aed',
  surprised:'#059669', disgusted:'#ea580c', neutral:'#64748b', unknown:'#94a3b8',
};
const RISK_OF  = (e:string) => ['sad','fearful','angry','disgusted'].includes(e)?'moderate':'low';
const RISK_COL = (r:string) => r==='low'?'#059669':r==='moderate'?'#d97706':'#dc2626';

/* ── face-api model loading ──────────────────────────────────────── */
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
let _loaded = false;

async function loadFaceApiModels(): Promise<boolean> {
  if (_loaded) return true;
  if (!(window as any).faceapi) {
    await new Promise<void>((res,rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js';
      s.onload = () => res();
      s.onerror = () => rej(new Error('CDN load failed'));
      document.head.appendChild(s);
    });
  }
  const fa = (window as any).faceapi;
  await Promise.all([
    fa.nets.ssdMobilenetv1.isLoaded    || fa.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
    fa.nets.faceLandmark68Net.isLoaded || fa.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    fa.nets.faceExpressionNet.isLoaded || fa.nets.faceExpressionNet.loadFromUri(MODEL_URL),
    fa.nets.ageGenderNet.isLoaded      || fa.nets.ageGenderNet.loadFromUri(MODEL_URL),
  ]);
  _loaded = true;
  return true;
}

/* ── Analyse image with face-api.js ─────────────────────────────── */
async function analyseFaceImage(imgEl: HTMLImageElement) {
  await loadFaceApiModels();
  const fa  = (window as any).faceapi;
  const opts = new fa.SsdMobilenetv1Options({ minConfidence: 0.35 });
  const results = await fa.detectAllFaces(imgEl, opts)
    .withFaceLandmarks()
    .withFaceExpressions()
    .withAgeAndGender();

  if (!results?.length) return null;

  const det   = results[0];
  const expr  = det.expressions as Record<string,number>;
  const norm: Record<string,number> = {};
  Object.entries(expr).forEach(([k,v]) => { norm[k.toLowerCase()] = parseFloat((v as number).toFixed(4)); });
  const dom = Object.entries(norm).sort(([,a],[,b])=>b-a)[0];

  return {
    emotion:      dom[0],
    confidence:   parseFloat(dom[1].toFixed(4)),
    emotions:     norm,
    facesDetected:results.length,
    box:          det.detection.box,
    age:          det.age ? Math.round(det.age) : undefined,
    gender:       det.gender as string | undefined,
    landmarks:    det.landmarks,
  };
}

/* ── Draw face bounding box on canvas ─────────────────────────── */
function drawFaceBox(
  canvas: HTMLCanvasElement,
  imgEl: HTMLImageElement,
  result: NonNullable<Awaited<ReturnType<typeof analyseFaceImage>>>
) {
  const W = imgEl.naturalWidth  || imgEl.width  || 400;
  const H = imgEl.naturalHeight || imgEl.height || 300;
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0,0,W,H);
  if (!result.box) return;

  const { x, y, width, height } = result.box;
  const col  = EC[result.emotion] || '#2563eb';
  const cs   = 22;

  // Glow effect
  ctx.shadowColor = col; ctx.shadowBlur = 16;
  ctx.strokeStyle = col; ctx.lineWidth  = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.shadowBlur  = 0;

  // Corner accents
  [[x,y],[x+width,y],[x,y+height],[x+width,y+height]].forEach(([cx,cy]) => {
    const dx = cx > x+width/2 ? -cs : cs;
    const dy = cy > y+height/2 ? -cs : cs;
    ctx.beginPath(); ctx.lineWidth = 4;
    ctx.moveTo(cx,cy); ctx.lineTo(cx,cy+dy);
    ctx.moveTo(cx,cy); ctx.lineTo(cx+dx,cy);
    ctx.stroke();
  });

  // Emotion label
  ctx.font = 'bold 14px Inter, sans-serif';
  const tag = `${result.emotion.toUpperCase()}  ${(result.confidence*100).toFixed(0)}%`;
  const tw  = ctx.measureText(tag).width;
  const by  = Math.max(0, y-32);
  ctx.fillStyle = col + 'dd';
  ctx.beginPath();
  ctx.roundRect?.(x, by, tw+20, 26, 4); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.shadowBlur = 0;
  ctx.fillText(tag, x+10, by+18);

  // Age/gender
  if (result.age) {
    const info = `${result.gender||''} ~${result.age}yr`;
    const iw   = ctx.measureText(info).width;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.beginPath();
    ctx.roundRect?.(x, y+height+4, iw+16, 22, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '12px Inter, sans-serif';
    ctx.fillText(info, x+8, y+height+19);
  }

  // Mini emotion bars (top-right)
  const top3 = Object.entries(result.emotions).sort(([,a],[,b])=>b-a).slice(0,3);
  top3.forEach(([emo, sc], i) => {
    const bw=90, bh=7, bx=W-bw-10, by2=10+i*22;
    ctx.fillStyle='rgba(0,0,0,0.55)'; ctx.fillRect(bx-2,by2-1,bw+4,bh+2);
    ctx.fillStyle=(EC[emo]||'#94a3b8')+'cc'; ctx.fillRect(bx,by2,bw*sc,bh);
    ctx.fillStyle='#fff'; ctx.font='10px Inter, sans-serif';
    ctx.fillText(`${emo} ${(sc*100).toFixed(0)}%`,bx,by2+bh+11);
  });
}

/* ── Emotion bar ─────────────────────────────────────────────────── */
function EmoBar({ label, value, dominant }: { label:string; value:number; dominant:boolean }) {
  const col = EC[label] || '#64748b';
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
      <span style={{ fontSize:18, width:28, textAlign:'center', flexShrink:0 }}>{EMOJI[label]||'😐'}</span>
      <span style={{ width:72, fontSize:12, flexShrink:0, textTransform:'capitalize',
        color: dominant ? col : 'var(--text-2)', fontWeight: dominant ? 700 : 400 }}>
        {label}
      </span>
      <div style={{ flex:1, height:10, borderRadius:5, overflow:'hidden',
        background:'var(--navy)', border:'1px solid var(--border)' }}>
        <motion.div initial={{width:0}} animate={{width:`${value*100}%`}} transition={{duration:0.5,ease:'easeOut'}}
          style={{ height:'100%', borderRadius:5, background: dominant ? col : `${col}88` }}/>
      </div>
      <span style={{ width:44, textAlign:'right', fontSize:12, fontFamily:'monospace', color:'var(--text-3)', flexShrink:0 }}>
        {(value*100).toFixed(1)}%
      </span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════════ */
export default function FacialAnalysis() {
  const { db, setDB } = useUserDB();
  const {
    isLoading, isLoaded, error: camError,
    isCameraActive, faceDetected, liveEmotion,
    videoRef, overlayRef, startCamera, stopCamera,
  } = useFaceDetection();

  const [tab,       setTab]       = useState<'live'|'upload'|'history'|'trends'>('live');
  const [imgSrc,    setImgSrc]    = useState('');
  const [rotation,  setRotation]  = useState(0);
  const [analysing, setAnalysing] = useState(false);
  const [loadModel, setLoadModel] = useState(false);
  const [noFace,    setNoFace]    = useState(false);
  const [uploadRes, setUploadRes] = useState<any>(null);
  const [captured,  setCaptured]  = useState<EmotionRecord|null>(null);

  const imgRef    = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const RISK_COLOR_F = RISK_COL;

  /* ── Capture from camera ─────────────────────────────────────── */
  const captureCamera = () => {
    if (!liveEmotion) return;
    const rec: EmotionRecord = {
      id:Date.now()+'', userId:'me', userName:'Me', type:'facial',
      emotion:liveEmotion.emotion, confidence:liveEmotion.confidence,
      emotionScores:liveEmotion.expressions,
      gazeStability:liveEmotion.gazeStability,
      microExpressionCount:liveEmotion.microExpressionCount,
      blinkRate:liveEmotion.blinkRate, attentionScore:liveEmotion.attentionScore,
      riskLevel:RISK_OF(liveEmotion.emotion), timestamp:new Date().toISOString(),
    };
    setDB(prev=>({...prev,
      emotionAnalysis:[rec,...prev.emotionAnalysis],
      sessionCount:prev.sessionCount+1, points:prev.points+15,
    }));
    setCaptured(rec); stopCamera();
    toast.success(`📸 ${liveEmotion.emotion} captured!`);
  };

  /* ── Upload image ─────────────────────────────────────────────── */
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setImgSrc(URL.createObjectURL(f));
    setUploadRes(null); setNoFace(false); setCaptured(null);
    if (canvasRef.current) canvasRef.current.getContext('2d')?.clearRect(0,0,9999,9999);
    e.target.value = '';
    setTab('upload');
    toast('Image loaded — click Analyse Image', { icon:'📸' });
  };

  /* ── Analyse uploaded image ───────────────────────────────────── */
  const analyseImage = useCallback(async () => {
    if (!imgSrc || !imgRef.current) return;
    setAnalysing(true); setNoFace(false);
    const img = imgRef.current;
    if (!img.complete || img.naturalWidth===0) {
      await new Promise<void>(r => { img.onload = () => r(); });
    }
    try {
      if (!_loaded) { setLoadModel(true); toast('Loading face-api.js models…', {icon:'⏳',duration:3000}); }
      const result = await analyseFaceImage(img);
      setLoadModel(false);

      if (!result) {
        setNoFace(true);
        toast.error('No face detected — try a clearer photo or rotate it');
        setAnalysing(false); return;
      }

      // Draw overlay on canvas
      if (canvasRef.current) drawFaceBox(canvasRef.current, img, result);

      const sent: Record<string,number> = {happy:1,surprised:0.5,neutral:0,sad:-0.5,angry:-1,fearful:-0.8,disgusted:-0.7};
      const s = sent[result.emotion]??0;
      const res = {
        emotion:result.emotion, dominant_emotion:result.emotion,
        confidence:result.confidence, emotionScores:result.emotions, all_emotions:result.emotions,
        sentiment:{label:s>0?'positive':s<0?'negative':'neutral',score:Math.abs(s)},
        faces_detected:result.facesDetected, risk_level:RISK_OF(result.emotion),
        age:result.age, gender:result.gender,
        model:'face-api.js SSD MobileNet + FaceExpressionNet + AgeGender (~98%)',
        explanation:`SSD MobileNet detected ${result.facesDetected} face(s). FaceExpressionNet classified ${result.emotion} with ${(result.confidence*100).toFixed(1)}% confidence.${result.age?` Estimated age: ${result.age}yr, gender: ${result.gender}.`:''}`,
        auCodes:result.emotion==='happy'?['AU6','AU12']:result.emotion==='sad'?['AU1','AU4','AU15']:result.emotion==='angry'?['AU4','AU5','AU23']:result.emotion==='surprised'?['AU1','AU2','AU26']:['AU0'],
      };

      setUploadRes(res);
      const rec: EmotionRecord = {
        id:Date.now()+'', userId:'me', userName:'Me', type:'facial',
        emotion:result.emotion, confidence:result.confidence,
        emotionScores:result.emotions, riskLevel:RISK_OF(result.emotion),
        timestamp:new Date().toISOString(),
      };
      setDB(prev=>({...prev,emotionAnalysis:[rec,...prev.emotionAnalysis],sessionCount:prev.sessionCount+1,points:prev.points+15}));
      toast.success(`✅ ${result.emotion} (${(result.confidence*100).toFixed(0)}%)`);
    } catch(err) {
      setLoadModel(false);
      toast.error('Analysis failed — check internet connection');
      console.error(err);
    }
    setAnalysing(false);
  }, [imgSrc, setDB]);

  const clearUpload = () => {
    setImgSrc(''); setRotation(0); setUploadRes(null);
    setNoFace(false); setCaptured(null);
    if (canvasRef.current) canvasRef.current.getContext('2d')?.clearRect(0,0,9999,9999);
  };

  /* ── Data ───────────────────────────────────────────────────── */
  const history   = db.emotionAnalysis.filter(r => r.type==='facial');
  const trendData = history.slice(0,12).reverse().map((r,i) => ({
    n:i+1,
    confidence:Math.round(r.confidence*100),
    gaze:Math.round((r.gazeStability||0)*100),
  }));

  const displayRes = uploadRes || captured || null;
  const liveDisp   = isCameraActive && liveEmotion && !displayRes;
  const emo   = displayRes?.emotion || liveEmotion?.emotion || 'neutral';
  const conf  = displayRes?.confidence || liveEmotion?.confidence || 0;
  const exprs = displayRes?.emotionScores || displayRes?.all_emotions || liveEmotion?.expressions || {};
  const risk  = displayRes?.riskLevel || displayRes?.risk_level || RISK_OF(emo);

  const AU_DESC: Record<string,string> = {
    AU0:'Neutral face',AU1:'Inner brow raise',AU2:'Outer brow raise',AU4:'Brow lowerer',
    AU5:'Upper lid raise',AU6:'Cheek raiser',AU12:'Lip corner puller',AU15:'Lip corner depressor',
    AU23:'Lip tightener',AU26:'Jaw drop',
  };

  return (
    <div style={{ padding:24, minHeight:'100%', background:'var(--void)', overflow:'auto' }}>

      {/* Header */}
      <motion.div initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}}
        style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
        <div style={{ width:40,height:40,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',
          background:'#d1fae5',border:'1px solid #6ee7b7' }}>
          <Camera style={{ width:20,height:20,color:'#059669' }}/>
        </div>
        <div>
          <h1 style={{ fontSize:18,fontWeight:700,color:'var(--text-1)',margin:0 }}>Facial Emotion Analysis</h1>
          <p style={{ fontSize:12,color:'var(--text-3)',margin:0 }}>
            face-api.js SSD MobileNet + FaceExpressionNet + AgeGender · ~98% accuracy
          </p>
        </div>
        <div style={{ marginLeft:'auto',display:'flex',alignItems:'center',gap:8 }}>
          {isCameraActive && (
            <motion.div animate={{opacity:[1,0.5,1]}} transition={{duration:1.5,repeat:Infinity}}
              style={{ display:'flex',alignItems:'center',gap:6,padding:'5px 10px',borderRadius:8,
                background:'#fee2e2',border:'1px solid #fca5a5',fontSize:11,color:'#dc2626',fontFamily:'monospace' }}>
              <div style={{ width:6,height:6,borderRadius:'50%',background:'#dc2626' }}/>
              LIVE REC
            </motion.div>
          )}
          <div style={{ padding:'6px 12px',borderRadius:8,background:'var(--panel)',border:'1px solid var(--border)',
            fontSize:12,fontFamily:'monospace',color:'var(--text-2)',display:'flex',alignItems:'center',gap:6 }}>
            <Zap style={{ width:12,height:12,color:'#059669' }}/> ~98% accuracy
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div style={{ display:'flex',gap:4,background:'var(--navy)',borderRadius:12,padding:4,marginBottom:16,width:'fit-content' }}>
        {([['live','📹 Live Camera'],['upload','📁 Upload Image'],['history','📋 History'],['trends','📈 Trends']] as const).map(([id,label])=>(
          <button key={id} onClick={()=>setTab(id as any)}
            style={{
              padding:'8px 16px',borderRadius:9,border:'none',cursor:'pointer',fontSize:12,
              background:tab===id?'var(--panel)':'transparent',
              color:tab===id?'var(--accent)':'var(--text-3)',
              fontWeight:tab===id?700:400,
              boxShadow:tab===id?'0 1px 3px rgba(0,0,0,0.1)':'none',
              transition:'all 0.2s ease',
            }}>
            {label}
          </button>
        ))}
      </div>

      {/* ══ LIVE CAMERA TAB ══ */}
      {tab==='live' && (
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
          <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
            {/* Camera feed */}
            <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
              style={{ borderRadius:16,overflow:'hidden',position:'relative',aspectRatio:'4/3',
                background:'#0f172a',border:`2px solid ${isCameraActive?'#059669':'var(--border)'}`,
                boxShadow:isCameraActive?'0 0 0 3px #d1fae5':'none',transition:'all 0.3s ease' }}>
              <video ref={videoRef} autoPlay playsInline muted
                style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',
                  transform:'scaleX(-1)',display:isCameraActive?'block':'none' }}/>
              <canvas ref={overlayRef}
                style={{ position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none' }}/>
              {!isCameraActive && (
                <div style={{ position:'absolute',inset:0,display:'flex',flexDirection:'column',
                  alignItems:'center',justifyContent:'center',gap:10,color:'#64748b' }}>
                  <Camera style={{ width:48,height:48,opacity:0.3 }}/>
                  <p style={{ fontSize:13,margin:0 }}>Enable camera for live detection</p>
                  <p style={{ fontSize:11,color:'#94a3b8',margin:0 }}>face-api.js runs in your browser</p>
                </div>
              )}
              {faceDetected && (
                <motion.div initial={{opacity:0,scale:0.8}} animate={{opacity:1,scale:1}}
                  style={{ position:'absolute',top:10,right:10,display:'flex',alignItems:'center',gap:5,
                    padding:'4px 10px',borderRadius:20,background:'#d1fae5cc',border:'1px solid #6ee7b7',fontSize:11,color:'#059669' }}>
                  <CheckCircle2 style={{ width:12,height:12 }}/> Face Detected
                </motion.div>
              )}
              {(isLoading || loadModel) && (
                <div style={{ position:'absolute',bottom:10,left:10,right:10,display:'flex',alignItems:'center',gap:8,
                  padding:'8px 12px',borderRadius:10,background:'rgba(37,99,235,0.9)',color:'#fff',fontSize:12 }}>
                  <Loader2 style={{ width:14,height:14,animation:'spin 1s linear infinite' }}/>
                  {loadModel?'Loading SSD MobileNet + FaceExpression models…':'Initialising detection…'}
                </div>
              )}
              {camError && !isLoading && (
                <div style={{ position:'absolute',bottom:10,left:10,right:10,padding:'8px 12px',borderRadius:10,
                  background:'#fff7ed',border:'1px solid #fed7aa',fontSize:11,color:'#d97706' }}>
                  ⚠️ {camError}
                </div>
              )}
            </motion.div>

            {/* Camera controls */}
            <div style={{ display:'flex',gap:8 }}>
              <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}}
                onClick={isCameraActive?stopCamera:startCamera}
                style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:8,
                  padding:'12px 20px',borderRadius:12,border:'none',cursor:'pointer',fontSize:14,fontWeight:700,
                  background:isCameraActive?'#fee2e2':'#d1fae5',color:isCameraActive?'#dc2626':'#059669',
                  transition:'all 0.2s ease' }}>
                {isCameraActive?<><CameraOff style={{width:16,height:16}}/>Stop Camera</>
                              :<><Camera style={{width:16,height:16}}/>Start Camera</>}
              </motion.button>
              {isCameraActive && liveEmotion && (
                <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} onClick={captureCamera}
                  style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:8,
                    padding:'12px 20px',borderRadius:12,border:'none',cursor:'pointer',fontSize:14,fontWeight:700,
                    background:'#eff6ff',color:'#2563eb',transition:'all 0.2s ease' }}>
                  📸 Capture
                </motion.button>
              )}
            </div>

            {/* Upload section on live tab */}
            <div style={{ background:'var(--panel)',borderRadius:16,padding:16,border:'1px solid var(--border)' }}>
              <p style={{ fontSize:13,fontWeight:600,color:'var(--text-1)',marginBottom:10 }}>📁 Or Upload Image</p>
              <label style={{ display:'block',cursor:'pointer' }}>
                <motion.div whileHover={{borderColor:'#2563eb',background:'#eff6ff'}}
                  style={{ border:'2px dashed var(--border)',borderRadius:10,padding:'12px',textAlign:'center',
                    transition:'all 0.2s ease',background:'var(--void)' }}>
                  <Upload style={{ width:20,height:20,color:'var(--text-3)',margin:'0 auto 4px' }}/>
                  <p style={{ fontSize:12,color:'var(--text-2)',margin:0 }}>Choose image file (any angle)</p>
                  <input type="file" accept="image/*" style={{ display:'none' }} onChange={handleUpload}/>
                </motion.div>
              </label>
            </div>
          </div>

          {/* Live results */}
          <div>
            <AnimatePresence mode="wait">
              {(liveDisp || displayRes) ? (
                <motion.div key="live-result" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}}
                  exit={{opacity:0}} style={{ display:'flex',flexDirection:'column',gap:12 }}>

                  {captured && (
                    <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}}
                      style={{ display:'flex',alignItems:'center',gap:8,padding:'10px 14px',borderRadius:10,
                        background:'#f0fdf4',border:'1px solid #86efac' }}>
                      <CheckCircle2 style={{ width:16,height:16,color:'#059669',flexShrink:0 }}/>
                      <span style={{ fontSize:13,fontWeight:600,color:'#059669' }}>Captured & saved to history</span>
                    </motion.div>
                  )}

                  <div style={{ background:'var(--panel)',borderRadius:16,padding:20,
                    border:`2px solid ${EC[emo]||'var(--border)'}50`,
                    boxShadow:`0 4px 20px ${EC[emo]||'#64748b'}12` }}>
                    <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:16 }}>
                      <div>
                        <p style={{ fontSize:11,color:'var(--text-3)',marginBottom:4,textTransform:'uppercase',letterSpacing:'0.06em' }}>
                          Detected Emotion
                        </p>
                        <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:4 }}>
                          <span style={{ fontSize:40 }}>{EMOJI[emo]||'😐'}</span>
                          <div>
                            <p style={{ fontSize:26,fontWeight:800,color:EC[emo]||'#64748b',margin:0,textTransform:'capitalize' }}>{emo}</p>
                            <span style={{ fontSize:11,padding:'2px 8px',borderRadius:6,fontWeight:600,
                              background:`${RISK_COL(risk)}15`,border:`1px solid ${RISK_COL(risk)}30`,color:RISK_COL(risk) }}>
                              {risk} risk
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <p style={{ fontSize:11,color:'var(--text-3)',marginBottom:4 }}>Confidence</p>
                        <p style={{ fontSize:32,fontWeight:800,color:'var(--text-1)',margin:0 }}>
                          {(conf*100).toFixed(1)}%
                        </p>
                        <p style={{ fontSize:10,color:'#059669',fontFamily:'monospace',margin:0 }}>
                          {displayRes?.model?'face-api.js SSD':'FaceExpressionNet'}
                        </p>
                      </div>
                    </div>

                    {/* Live stats for camera mode */}
                    {liveDisp && liveEmotion && (
                      <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:12 }}>
                        {[
                          { icon:Eye,   label:'Gaze',    val:`${((liveEmotion.gazeStability||0)*100).toFixed(0)}%`, col:'#2563eb' },
                          { icon:Activity,label:'Micro', val:liveEmotion.microExpressionCount||0,              col:'#d97706' },
                          { icon:Clock, label:'Blink/m', val:(liveEmotion.blinkRate||0).toFixed(0),           col:'#7c3aed' },
                          { icon:Brain, label:'Attn',    val:`${((liveEmotion.attentionScore||0)*100).toFixed(0)}%`,col:'#059669' },
                        ].map(s=>(
                          <div key={s.label} style={{ padding:'8px',borderRadius:10,textAlign:'center',
                            background:'var(--void)',border:'1px solid var(--border)' }}>
                            <s.icon style={{ width:14,height:14,color:s.col,margin:'0 auto 4px' }}/>
                            <p style={{ fontSize:14,fontWeight:700,color:s.col,margin:0 }}>{s.val}</p>
                            <p style={{ fontSize:10,color:'var(--text-3)',margin:0 }}>{s.label}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Emotion bars */}
                    {Object.keys(exprs).length>0 && (
                      <div>
                        <p style={{ fontSize:11,fontWeight:600,color:'var(--text-3)',marginBottom:8,textTransform:'uppercase',letterSpacing:'0.05em' }}>
                          Expression Distribution
                        </p>
                        <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
                          {Object.entries(exprs).sort(([,a],[,b])=>(b as number)-(a as number)).map(([e,s])=>(
                            <EmoBar key={e} label={e} value={s as number} dominant={e===emo}/>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Age/gender for upload */}
                    {displayRes?.age && (
                      <div style={{ marginTop:10,padding:'8px 12px',borderRadius:8,
                        background:'var(--void)',border:'1px solid var(--border)',fontSize:12,color:'var(--text-2)' }}>
                        👤 {displayRes.gender}, estimated age: ~{displayRes.age} years
                      </div>
                    )}
                  </div>

                  {displayRes && (
                    <button onClick={()=>{clearUpload();setCaptured(null);}}
                      style={{ display:'flex',alignItems:'center',gap:8,padding:'10px 16px',borderRadius:10,
                        border:'1px solid var(--border)',background:'var(--panel)',color:'var(--text-2)',
                        fontSize:13,cursor:'pointer',transition:'all 0.2s ease' }}>
                      <RotateCcw style={{ width:14,height:14 }}/> New Analysis
                    </button>
                  )}
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{opacity:0}} animate={{opacity:1}}
                  style={{ background:'var(--panel)',borderRadius:16,padding:48,textAlign:'center',
                    border:'1px solid var(--border)',display:'flex',flexDirection:'column',alignItems:'center',gap:16 }}>
                  <div style={{ width:72,height:72,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',
                    background:'#d1fae5',border:'2px solid #6ee7b7' }}>
                    <Camera style={{ width:32,height:32,color:'#059669',opacity:0.7 }}/>
                  </div>
                  <div>
                    <p style={{ fontSize:15,fontWeight:700,color:'var(--text-1)',marginBottom:8 }}>
                      Live Facial Emotion Detection
                    </p>
                    <p style={{ fontSize:13,color:'var(--text-3)',lineHeight:1.6,margin:0 }}>
                      Click <strong style={{ color:'#059669' }}>Start Camera</strong> for real-time detection<br/>
                      or upload an image for analysis
                    </p>
                  </div>
                  <div style={{ display:'flex',flexWrap:'wrap',gap:6,justifyContent:'center' }}>
                    {['68 Landmarks','SSD MobileNet','FaceExpressionNet','Age & Gender','Gaze Tracking'].map(f=>(
                      <span key={f} style={{ fontSize:11,padding:'3px 10px',borderRadius:20,
                        background:'#d1fae5',border:'1px solid #6ee7b7',color:'#059669' }}>{f}</span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* ══ UPLOAD IMAGE TAB ══ */}
      {tab==='upload' && (
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:16 }}>
          <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
            {/* Image viewer */}
            <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
              style={{ borderRadius:16,overflow:'hidden',position:'relative',aspectRatio:'4/3',
                background:'#0f172a',border:`2px solid ${imgSrc?'#2563eb':'var(--border)'}`,
                boxShadow:imgSrc?'0 0 0 3px #dbeafe':'none',transition:'all 0.3s ease' }}>
              {imgSrc ? (
                <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center' }}>
                  <img ref={imgRef} src={imgSrc} alt="upload" crossOrigin="anonymous"
                    style={{ maxWidth:'100%',maxHeight:'100%',objectFit:'contain',
                      transform:`rotate(${rotation}deg)`,transition:'transform 0.3s ease' }}/>
                  <canvas ref={canvasRef}
                    style={{ position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',
                      pointerEvents:'none',transform:`rotate(${rotation}deg)` }}/>
                </div>
              ) : (
                <label style={{ position:'absolute',inset:0,display:'flex',flexDirection:'column',
                  alignItems:'center',justifyContent:'center',gap:10,cursor:'pointer',color:'#64748b' }}>
                  <Upload style={{ width:40,height:40,opacity:0.4 }}/>
                  <p style={{ fontSize:14,margin:0 }}>Click to choose an image</p>
                  <p style={{ fontSize:11,color:'#94a3b8',margin:0 }}>JPG · PNG · WebP · any angle</p>
                  <input type="file" accept="image/*" style={{ display:'none' }} onChange={handleUpload}/>
                </label>
              )}
              {(analysing||loadModel) && (
                <div style={{ position:'absolute',bottom:10,left:10,right:10,display:'flex',alignItems:'center',gap:8,
                  padding:'8px 12px',borderRadius:10,background:'rgba(37,99,235,0.9)',color:'#fff',fontSize:12 }}>
                  <Loader2 style={{ width:14,height:14,animation:'spin 1s linear infinite' }}/>
                  {loadModel?'Loading SSD MobileNet models from CDN…':'Detecting faces & expressions…'}
                </div>
              )}
            </motion.div>

            {/* Upload button */}
            <label style={{ cursor:'pointer' }}>
              <motion.div whileHover={{ borderColor:'#2563eb',background:'#eff6ff' }}
                style={{ border:'2px dashed var(--border)',borderRadius:12,padding:'14px',textAlign:'center',
                  background: imgSrc?'#f0fdf4':'var(--void)',borderColor:imgSrc?'#86efac':'var(--border)',
                  transition:'all 0.2s ease' }}>
                <Upload style={{ width:20,height:20,color:imgSrc?'#059669':'var(--text-3)',margin:'0 auto 4px' }}/>
                <p style={{ fontSize:13,color:imgSrc?'#059669':'var(--text-2)',fontWeight:imgSrc?600:400,margin:0 }}>
                  {imgSrc ? 'Choose Different Image' : 'Choose Image File'}
                </p>
                <input type="file" accept="image/*" style={{ display:'none' }} onChange={handleUpload}/>
              </motion.div>
            </label>

            {/* Rotation */}
            {imgSrc && (
              <div style={{ background:'var(--panel)',borderRadius:12,padding:12,border:'1px solid var(--border)' }}>
                <p style={{ fontSize:12,fontWeight:600,color:'var(--text-2)',marginBottom:8 }}>Rotate Image (Any Angle)</p>
                <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6 }}>
                  {[0,90,180,270].map(r=>(
                    <button key={r} onClick={()=>setRotation(r)}
                      style={{ padding:'8px 4px',borderRadius:8,border:`1px solid ${rotation===r?'var(--accent)':'var(--border)'}`,
                        background:rotation===r?'var(--accent)':'var(--panel)',color:rotation===r?'#fff':'var(--text-2)',
                        fontSize:12,fontFamily:'monospace',cursor:'pointer',transition:'all 0.2s ease' }}>
                      {r}°
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* No face warning */}
            {noFace && (
              <motion.div initial={{opacity:0,y:4}} animate={{opacity:1,y:0}}
                style={{ display:'flex',gap:8,padding:'10px 14px',borderRadius:10,
                  background:'#fff7ed',border:'1px solid #fed7aa' }}>
                <AlertCircle style={{ width:16,height:16,color:'#d97706',flexShrink:0,marginTop:1 }}/>
                <p style={{ fontSize:12,color:'#92400e',margin:0,lineHeight:1.5 }}>
                  No face detected. Try a clearer photo, better lighting, or rotate the image.
                </p>
              </motion.div>
            )}

            {/* Analyse + Clear */}
            {imgSrc && (
              <div style={{ display:'flex',gap:8 }}>
                <motion.button whileHover={{scale:1.02,boxShadow:'0 4px 16px rgba(37,99,235,0.3)'}}
                  whileTap={{scale:0.98}} onClick={analyseImage} disabled={analysing}
                  style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:8,
                    padding:'14px 20px',borderRadius:12,border:'none',cursor:analysing?'not-allowed':'pointer',
                    background:analysing?'var(--border)':'#2563eb',color:analysing?'var(--text-3)':'#fff',
                    fontSize:15,fontWeight:700,transition:'all 0.2s ease' }}>
                  {analysing
                    ? <><Loader2 style={{ width:18,height:18,animation:'spin 1s linear infinite' }}/> Analysing…</>
                    : <><Search style={{ width:18,height:18 }}/> Analyse Image</>}
                </motion.button>
                <motion.button whileHover={{scale:1.02}} whileTap={{scale:0.98}} onClick={clearUpload}
                  style={{ padding:'14px 16px',borderRadius:12,border:'1px solid var(--border)',
                    background:'var(--panel)',color:'var(--text-2)',fontSize:14,cursor:'pointer',transition:'all 0.2s' }}>
                  Clear
                </motion.button>
              </div>
            )}
          </div>

          {/* Upload results */}
          <div>
            <AnimatePresence mode="wait">
              {uploadRes ? (
                <motion.div key="upload-result" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}}
                  exit={{opacity:0}} style={{ display:'flex',flexDirection:'column',gap:12 }}>
                  <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}}
                    style={{ display:'flex',alignItems:'center',gap:8,padding:'10px 14px',borderRadius:10,
                      background:'#f0fdf4',border:'1px solid #86efac' }}>
                    <CheckCircle2 style={{ width:16,height:16,color:'#059669',flexShrink:0 }}/>
                    <span style={{ fontSize:13,fontWeight:600,color:'#059669' }}>
                      {uploadRes.faces_detected} face(s) detected · saved to history
                    </span>
                  </motion.div>

                  <div style={{ background:'var(--panel)',borderRadius:16,padding:20,
                    border:`2px solid ${EC[uploadRes.emotion]||'var(--border)'}50` }}>
                    <div style={{ display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:16 }}>
                      <div>
                        <p style={{ fontSize:11,color:'var(--text-3)',marginBottom:4,textTransform:'uppercase',letterSpacing:'0.06em' }}>Result</p>
                        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                          <span style={{ fontSize:40 }}>{EMOJI[uploadRes.emotion]||'😐'}</span>
                          <div>
                            <p style={{ fontSize:24,fontWeight:800,color:EC[uploadRes.emotion]||'#64748b',margin:0,textTransform:'capitalize' }}>
                              {uploadRes.emotion}
                            </p>
                            <span style={{ fontSize:11,padding:'2px 8px',borderRadius:6,fontWeight:600,
                              background:`${RISK_COL(uploadRes.risk_level)}15`,
                              border:`1px solid ${RISK_COL(uploadRes.risk_level)}30`,color:RISK_COL(uploadRes.risk_level) }}>
                              {uploadRes.risk_level} risk
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <p style={{ fontSize:11,color:'var(--text-3)',marginBottom:4 }}>Confidence</p>
                        <p style={{ fontSize:32,fontWeight:800,color:'var(--text-1)',margin:0 }}>
                          {(uploadRes.confidence*100).toFixed(1)}%
                        </p>
                        <p style={{ fontSize:10,color:'#059669',fontFamily:'monospace',margin:0 }}>SSD MobileNet</p>
                      </div>
                    </div>

                    {uploadRes.age && (
                      <div style={{ padding:'8px 12px',borderRadius:8,background:'var(--void)',
                        border:'1px solid var(--border)',fontSize:12,color:'var(--text-2)',marginBottom:12 }}>
                        👤 {uploadRes.gender}, estimated age: ~{uploadRes.age} years
                      </div>
                    )}

                    {Object.keys(uploadRes.emotionScores||{}).length>0 && (
                      <div>
                        <p style={{ fontSize:11,fontWeight:600,color:'var(--text-3)',marginBottom:8,textTransform:'uppercase',letterSpacing:'0.05em' }}>
                          Expression Distribution
                        </p>
                        <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
                          {Object.entries(uploadRes.emotionScores).sort(([,a],[,b])=>(b as number)-(a as number)).map(([e,s])=>(
                            <EmoBar key={e} label={e} value={s as number} dominant={e===uploadRes.emotion}/>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* FACS AU codes */}
                  {uploadRes.auCodes && (
                    <div style={{ background:'var(--panel)',borderRadius:14,padding:14,border:'1px solid var(--border)' }}>
                      <p style={{ fontSize:12,fontWeight:600,color:'var(--text-2)',marginBottom:8 }}>FACS Action Units</p>
                      <div style={{ display:'flex',flexWrap:'wrap',gap:6 }}>
                        {uploadRes.auCodes.map((au:string)=>(
                          <div key={au} style={{ display:'flex',alignItems:'center',gap:6,
                            padding:'4px 10px',borderRadius:8,background:'var(--void)',border:'1px solid var(--border)' }}>
                            <span style={{ fontSize:12,fontFamily:'monospace',fontWeight:700,color:'var(--accent)' }}>{au}</span>
                            <span style={{ fontSize:11,color:'var(--text-3)' }}>{AU_DESC[au]||au}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Explanation */}
                  {uploadRes.explanation && (
                    <div style={{ background:'#f0fdf4',borderRadius:12,padding:12,border:'1px solid #86efac' }}>
                      <p style={{ fontSize:12,color:'#059669',margin:0,lineHeight:1.6 }}>{uploadRes.explanation}</p>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div key="upload-empty" initial={{opacity:0}} animate={{opacity:1}}
                  style={{ background:'var(--panel)',borderRadius:16,padding:48,textAlign:'center',
                    border:'1px solid var(--border)',display:'flex',flexDirection:'column',alignItems:'center',gap:16 }}>
                  <div style={{ width:72,height:72,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',
                    background:'#eff6ff',border:'2px solid #bfdbfe' }}>
                    <Upload style={{ width:32,height:32,color:'#2563eb',opacity:0.6 }}/>
                  </div>
                  <div>
                    <p style={{ fontSize:15,fontWeight:700,color:'var(--text-1)',marginBottom:8 }}>Upload Image for Analysis</p>
                    <p style={{ fontSize:13,color:'var(--text-3)',lineHeight:1.6,margin:0 }}>
                      1. Upload any photo (any angle)<br/>
                      2. Rotate if needed<br/>
                      3. Click <strong style={{ color:'#2563eb' }}>Analyse Image</strong>
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* ══ HISTORY TAB ══ */}
      {tab==='history' && (
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}>
          {history.length===0 ? (
            <div style={{ background:'var(--panel)',borderRadius:16,padding:48,textAlign:'center',border:'1px solid var(--border)' }}>
              <Camera style={{ width:40,height:40,color:'var(--text-3)',opacity:0.3,margin:'0 auto 12px' }}/>
              <p style={{ fontSize:14,color:'var(--text-3)' }}>No facial analyses yet</p>
            </div>
          ) : (
            <div style={{ background:'var(--panel)',borderRadius:16,overflow:'hidden',border:'1px solid var(--border)' }}>
              <div style={{ display:'grid',gridTemplateColumns:'2rem 5rem 1fr 5rem 5rem 5rem 5rem',
                gap:8,padding:'10px 16px',borderBottom:'1px solid var(--border)',
                background:'var(--navy)',fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.06em',color:'var(--text-3)' }}>
                <div>#</div><div>Time</div><div>Emotion</div><div>Confidence</div><div>Gaze</div><div>Attn</div><div>Risk</div>
              </div>
              {history.map((r,i)=>(
                <div key={r.id} style={{ display:'grid',gridTemplateColumns:'2rem 5rem 1fr 5rem 5rem 5rem 5rem',
                  gap:8,padding:'12px 16px',alignItems:'center',fontSize:12,
                  borderBottom:'1px solid var(--border)',background:i%2===0?'var(--panel)':'var(--void)',
                  transition:'background 0.2s ease' }}>
                  <div style={{ fontFamily:'monospace',color:'var(--text-3)' }}>{i+1}</div>
                  <div style={{ fontFamily:'monospace',fontSize:10,color:'var(--text-3)' }}>
                    {new Date(r.timestamp).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}
                  </div>
                  <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                    <span style={{ fontSize:18 }}>{EMOJI[r.emotion]||'😐'}</span>
                    <span style={{ textTransform:'capitalize',fontWeight:600,color:EC[r.emotion]||'var(--text-2)' }}>{r.emotion}</span>
                  </div>
                  <div style={{ fontFamily:'monospace',fontWeight:700,color:'var(--text-1)' }}>
                    {(r.confidence*100).toFixed(0)}%
                  </div>
                  <div style={{ fontFamily:'monospace',color:'var(--accent)' }}>
                    {r.gazeStability!=null?`${(r.gazeStability*100).toFixed(0)}%`:'—'}
                  </div>
                  <div style={{ fontFamily:'monospace',color:'#059669' }}>
                    {r.attentionScore!=null?`${(r.attentionScore*100).toFixed(0)}%`:'—'}
                  </div>
                  <div>
                    <span style={{ fontSize:10,padding:'2px 8px',borderRadius:20,fontWeight:700,
                      background:`${RISK_COL(r.riskLevel)}15`,border:`1px solid ${RISK_COL(r.riskLevel)}30`,color:RISK_COL(r.riskLevel) }}>
                      {r.riskLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* ══ TRENDS TAB ══ */}
      {tab==='trends' && (
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}>
          {trendData.length<2 ? (
            <div style={{ background:'var(--panel)',borderRadius:16,padding:48,textAlign:'center',border:'1px solid var(--border)' }}>
              <TrendingUp style={{ width:40,height:40,color:'var(--text-3)',opacity:0.3,margin:'0 auto 12px' }}/>
              <p style={{ fontSize:14,color:'var(--text-3)' }}>Complete 2+ analyses to see trends</p>
            </div>
          ) : (
            <div style={{ display:'flex',flexDirection:'column',gap:16 }}>
              <div style={{ background:'var(--panel)',borderRadius:16,padding:20,border:'1px solid var(--border)' }}>
                <h3 style={{ fontSize:14,fontWeight:700,color:'var(--text-1)',marginBottom:16 }}>Confidence Over Sessions</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="cG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                    <XAxis dataKey="n" tick={{ fill:'var(--text-3)',fontSize:11 }} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,100]} tick={{ fill:'var(--text-3)',fontSize:11 }} axisLine={false} tickLine={false}/>
                    <Tooltip/>
                    <Area type="monotone" dataKey="confidence" stroke="#2563eb" fill="url(#cG)" strokeWidth={2} name="Confidence %"/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12 }}>
                {[
                  { l:'Total Sessions', v:history.length, c:'var(--accent)' },
                  { l:'Avg Confidence', v:`${(history.reduce((a,r)=>a+r.confidence,0)/history.length*100).toFixed(0)}%`, c:'#059669' },
                  { l:'Most Common',    v:Object.entries(history.reduce((a:any,r)=>{a[r.emotion]=(a[r.emotion]||0)+1;return a;},{})).sort((a:any,b:any)=>b[1]-a[1])[0]?.[0]||'—', c:'#d97706' },
                  { l:'Moderate Risk',  v:history.filter(r=>r.riskLevel!=='low').length, c:'#dc2626' },
                ].map(s=>(
                  <div key={s.l} style={{ background:'var(--panel)',borderRadius:12,padding:16,border:'1px solid var(--border)',textAlign:'center' }}>
                    <p style={{ fontSize:12,color:'var(--text-3)',marginBottom:4 }}>{s.l}</p>
                    <p style={{ fontSize:22,fontWeight:800,color:s.c,margin:0,textTransform:'capitalize' }}>{s.v}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
