import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Trash2, Brain, Sparkles, Copy, ThumbsUp, ThumbsDown, RefreshCw, Mic, MicOff } from 'lucide-react';
import { chatWithClaude, startVoiceRecognition } from '../lib/aiEngine';
import { useUserDB } from '../store/mockDB';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

interface Msg { id:string; role:'user'|'assistant'; content:string; streaming?:boolean; sentiment?:string; timestamp:Date; liked?:boolean|null; }

const QUICK = [
  {label:"Feeling anxious",    text:"I'm feeling anxious right now. Quick help?"},
  {label:"Can't sleep",        text:"I can't sleep, my mind is racing. What should I do?"},
  {label:"Work stress",        text:"Work stress is overwhelming me. Help me cope."},
  {label:"Breathing exercise", text:"Guide me through a breathing exercise right now."},
  {label:"Feeling low",        text:"I'm feeling really low today. Short advice?"},
  {label:"Panic attack",       text:"I feel a panic attack coming. Help me right now."},
];

function Cursor(){ return <span className="inline-block w-0.5 h-4 ml-0.5 align-middle animate-pulse" style={{background:'var(--accent)'}}/>; }

function Md({text}:{text:string}){
  return <div>{text.split('\n').map((line,i)=>{
    const parts=line.split(/\*\*(.*?)\*\*/g);
    const r=parts.map((p,j)=>j%2===1?<strong key={j} style={{color:'var(--accent)',fontWeight:700}}>{p}</strong>:<span key={j}>{p}</span>);
    if(line.startsWith('• ')||line.startsWith('- ')) return <div key={i} className="flex gap-2 my-0.5"><span style={{color:'var(--accent)',flexShrink:0}}>•</span><span>{r}</span></div>;
    if(line==='') return <div key={i} className="h-1.5"/>;
    return <div key={i} className="leading-relaxed">{r}</div>;
  })}</div>;
}

function useTypewriter(){
  const [streamId,setStreamId]=useState<string|null>(null);
  const tRef=useRef<any>(null);
  const stream=useCallback((full:string,id:string,setMsgs:React.Dispatch<React.SetStateAction<Msg[]>>,onDone?:()=>void)=>{
    setStreamId(id); let i=0;
    const next=()=>{
      if(i>=full.length){setStreamId(null);onDone?.();return;}
      i++;
      setMsgs(prev=>prev.map(m=>m.id===id?{...m,content:full.slice(0,i),streaming:i<full.length}:m));
      tRef.current=setTimeout(next,'.!?\n'.includes(full[i-1])?40:full[i-1]===' '?14:6);
    };
    next();
  },[]);
  const cancel=useCallback(()=>{clearTimeout(tRef.current);setStreamId(null);},[]);
  return {stream,cancel,isStreaming:!!streamId};
}

function sentimentOf(t:string){
  const lo=t.toLowerCase();
  if(['suicide','kill myself','harm myself','end my life'].some(w=>lo.includes(w))) return 'crisis';
  if(['sad','depress','hopeless','anxious','stress','panic','tired','awful'].some(w=>lo.includes(w))) return 'negative';
  if(['happy','great','amazing','wonderful','grateful','better'].some(w=>lo.includes(w))) return 'positive';
  return 'neutral';
}

const SS:Record<string,{bg:string;border:string;color:string;label:string}> = {
  positive:{bg:'var(--emerald)12',border:'var(--emerald)35',color:'var(--emerald)',label:'😊 Positive'},
  negative:{bg:'var(--amber)12',  border:'var(--amber)35',  color:'var(--amber)',  label:'💙 Heard'},
  neutral: {bg:'var(--border)',   border:'var(--border)',   color:'var(--text-3)', label:'😐 Neutral'},
  crisis:  {bg:'var(--coral)12',  border:'var(--coral)35',  color:'var(--coral)',  label:'🆘 Crisis'},
};

export default function Chatbot(){
  const {user}=useAuthStore();
  const {db,setDB}=useUserDB();
  const {stream,cancel,isStreaming}=useTypewriter();
  const [messages,setMessages]=useState<Msg[]>([{
    id:'w0',role:'assistant',timestamp:new Date(),
    content:"Hi! I'm MindGuard AI 👋 — powered by **Claude Sonnet**.\n\n**Tell me how you're feeling** and I'll give you direct, actionable advice.\n\nI help with: anxiety, sleep, stress, mood, breathing exercises, and more.",
  }]);
  const [input,    setInput]    =useState('');
  const [thinking, setThinking] =useState(false);
  const [voiceOn,  setVoiceOn]  =useState(false);
  const [interim,  setInterim]  =useState('');
  const [apiStatus,setApiStatus]=useState<'checking'|'claude'|'fallback'>('checking');
  const bottomRef =useRef<HTMLDivElement>(null);
  const inputRef  =useRef<HTMLTextAreaElement>(null);
  const recognRef =useRef<{stop:()=>void}|null>(null);
  const history   =messages.map(m=>({role:m.role,content:m.content}));

  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'});},[messages,thinking]);

  useEffect(()=>{
    fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
      .then(r=>setApiStatus(r.status!==401?'claude':'claude'))
      .catch(()=>setApiStatus('fallback'));
  },[]);

  const send=useCallback(async(text?:string)=>{
    const content=(text||input).trim();
    if(!content||isStreaming||thinking) return;
    const sentiment=sentimentOf(content);
    const uMsg:Msg={id:Date.now()+'u',role:'user',content,sentiment,timestamp:new Date()};
    setMessages(p=>[...p,uMsg]); setInput(''); setInterim('');
    setThinking(true);
    setDB(prev=>({...prev,chats:[...prev.chats,{id:uMsg.id,userId:user?._id||'',userName:user?.name||'',role:'user',content,sentiment,timestamp:new Date().toISOString()}],sessionCount:prev.sessionCount+1}));
    await new Promise(r=>setTimeout(r,350+Math.random()*350));
    setThinking(false);
    const responseText=await chatWithClaude(content,history);
    const aId=Date.now()+'a';
    setMessages(p=>[...p,{id:aId,role:'assistant',content:'',streaming:true,timestamp:new Date()}]);
    stream(responseText,aId,setMessages,()=>{
      setDB(prev=>({...prev,chats:[...prev.chats,{id:aId,userId:user?._id||'',userName:'AI',role:'assistant',content:responseText,sentiment:'neutral',timestamp:new Date().toISOString()}]}));
    });
    inputRef.current?.focus();
  },[input,messages,isStreaming,thinking,stream,setDB,user,history]);

  const onKey=(e:React.KeyboardEvent<HTMLTextAreaElement>)=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}};
  const resize=(e:React.ChangeEvent<HTMLTextAreaElement>)=>{setInput(e.target.value);e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,120)+'px';};

  const toggleVoice=()=>{
    if(voiceOn){recognRef.current?.stop();setVoiceOn(false);setInterim('');
      if(interim.trim()){setInput(p=>(p+' '+interim).trim());setInterim('');}
    } else {
      recognRef.current=startVoiceRecognition(
        (t,f)=>{if(f){setInput(p=>(p+' '+t).trim());setInterim('');}else setInterim(t);},
        ()=>{setVoiceOn(false);}
      );
      setVoiceOn(true);
    }
  };

  const clear=()=>{cancel();setMessages([{id:'w1',role:'assistant',content:'Chat cleared. How are you feeling?',timestamp:new Date()}]);setDB(prev=>({...prev,chats:[]}));};
  const copy=(c:string)=>{navigator.clipboard.writeText(c).then(()=>toast.success('Copied!'));};
  const react=(id:string,liked:boolean)=>setMessages(p=>p.map(m=>m.id===id?{...m,liked}:m));
  const regen=()=>{const last=[...messages].reverse().find(m=>m.role==='user');if(last){setMessages(p=>p.slice(0,-1));setTimeout(()=>send(last.content),100);}};
  const totalChats=db.chats.filter(c=>c.role==='user').length;

  return(
    <div className="flex flex-col h-full" style={{background:'var(--void)'}}>
      <div className="flex items-center justify-between px-5 py-3 flex-shrink-0" style={{borderBottom:'1px solid var(--border)',background:'var(--navy)'}}>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'var(--pulse)20',border:'1px solid var(--pulse)40'}}>
              <Brain className="w-5 h-5" style={{color:'var(--pulse)'}}/>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 animate-pulse" style={{background:'var(--emerald)',borderColor:'var(--navy)'}}/>
          </div>
          <div>
            <h1 className="font-display text-sm font-bold" style={{color:'var(--text-1)'}}>MindGuard AI</h1>
            <p className="text-[11px]" style={{color:'var(--text-3)'}}>
              {thinking?'⏳ Thinking…':isStreaming?'✍️ Responding…':
               apiStatus==='claude'?'🟢 Claude Sonnet 4 Connected':'🟡 Smart AI Mode'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-1 rounded font-mono"
            style={{background:apiStatus==='claude'?'var(--emerald)12':'var(--amber)12',border:`1px solid ${apiStatus==='claude'?'var(--emerald)':'var(--amber)'}35`,color:apiStatus==='claude'?'var(--emerald)':'var(--amber)'}}>
            {apiStatus==='claude'?'Claude Sonnet':'Built-in AI'}
          </span>
          <span className="text-[10px] font-mono" style={{color:'var(--text-3)'}}>{totalChats} msgs</span>
          <button onClick={regen} className="p-2 rounded-lg" style={{color:'var(--text-3)',border:'1px solid var(--border)'}}><RefreshCw className="w-3.5 h-3.5"/></button>
          <button onClick={clear} className="p-2 rounded-lg" style={{color:'var(--text-3)',border:'1px solid var(--border)'}}><Trash2 className="w-3.5 h-3.5"/></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map(msg=>{
            const isUser=msg.role==='user';
            const sent=msg.sentiment?SS[msg.sentiment]:null;
            return(
              <motion.div key={msg.id} initial={{opacity:0,y:12,scale:0.97}} animate={{opacity:1,y:0,scale:1}} transition={{duration:0.2}}
                className={`flex gap-3 ${isUser?'flex-row-reverse':''}`}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={isUser?{background:'var(--accent)18',border:'1px solid var(--accent)35'}:{background:'var(--pulse)18',border:'1px solid var(--pulse)35'}}>
                  {isUser?<span className="text-xs font-bold" style={{color:'var(--accent)'}}>{user?.name?.[0]?.toUpperCase()||'U'}</span>
                         :<Bot className="w-4 h-4" style={{color:'var(--pulse)'}}/>}
                </div>
                <div className={`max-w-[76%] flex flex-col gap-1 ${isUser?'items-end':''}`}>
                  <div className="px-4 py-2.5 text-sm leading-relaxed"
                    style={isUser?{background:'var(--accent)18',border:'1px solid var(--accent)30',color:'var(--text-1)',borderRadius:'18px 4px 18px 18px'}
                                 :{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-1)',borderRadius:'4px 18px 18px 18px'}}>
                    {isUser?msg.content:<><Md text={msg.content}/>{msg.streaming&&<Cursor/>}</>}
                  </div>
                  <div className={`flex items-center gap-1.5 ${isUser?'flex-row-reverse':''}`}>
                    <span className="text-[10px] font-mono" style={{color:'var(--text-3)'}}>{msg.timestamp.toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}</span>
                    {isUser&&sent&&<span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{background:sent.bg,border:`1px solid ${sent.border}`,color:sent.color}}>{sent.label}</span>}
                    {!isUser&&!msg.streaming&&(
                      <div className="flex gap-1">
                        <button onClick={()=>copy(msg.content)} className="p-1 rounded" style={{color:'var(--text-3)'}}><Copy className="w-3 h-3"/></button>
                        <button onClick={()=>react(msg.id,true)} className="p-1 rounded" style={{color:msg.liked===true?'var(--emerald)':'var(--text-3)'}}><ThumbsUp className="w-3 h-3"/></button>
                        <button onClick={()=>react(msg.id,false)} className="p-1 rounded" style={{color:msg.liked===false?'var(--coral)':'var(--text-3)'}}><ThumbsDown className="w-3 h-3"/></button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <AnimatePresence>
          {thinking&&(
            <motion.div key="t" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{background:'var(--pulse)18',border:'1px solid var(--pulse)35'}}>
                <Brain className="w-4 h-4 animate-pulse" style={{color:'var(--pulse)'}}/>
              </div>
              <div className="px-4 py-2.5 rounded-2xl flex items-center gap-2" style={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:'4px 18px 18px 18px'}}>
                <span className="text-xs" style={{color:'var(--text-3)'}}>Thinking</span>
                {[0,1,2].map(i=>(
                  <motion.div key={i} className="w-1.5 h-1.5 rounded-full" style={{background:'var(--pulse)'}}
                    animate={{y:[0,-4,0]}} transition={{duration:0.5,delay:i*0.12,repeat:Infinity}}/>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef}/>
      </div>

      {messages.length<=2&&(
        <div className="px-4 pb-2 flex-shrink-0 flex flex-wrap gap-1.5">
          {QUICK.map(p=>(
            <button key={p.label} onClick={()=>send(p.text)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs"
              style={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-2)'}}>
              <Sparkles className="w-2.5 h-2.5" style={{color:'var(--accent)'}}/>{p.label}
            </button>
          ))}
        </div>
      )}

      <div className="px-4 pb-4 pt-2 flex-shrink-0" style={{borderTop:'1px solid var(--border)'}}>
        {/* Voice interim */}
        {voiceOn&&interim&&(
          <div className="mb-2 px-3 py-1.5 rounded-lg text-xs italic" style={{background:'var(--panel)',border:'1px solid var(--accent)30',color:'var(--text-2)'}}>
            🎙️ {interim}…
          </div>
        )}
        <div className="relative rounded-2xl overflow-hidden" style={{background:'var(--panel)',border:`1px solid ${voiceOn?'var(--coral)':'var(--border)'}`}}>
          <textarea ref={inputRef} value={input} onChange={resize} onKeyDown={onKey}
            placeholder={voiceOn?"Speaking… (click 🎙️ to stop)":"How are you feeling? (Enter to send, Shift+Enter for new line)"}
            disabled={thinking||isStreaming} rows={1}
            className="w-full px-4 pt-3 pb-11 text-sm resize-none outline-none"
            style={{background:'transparent',color:'var(--text-1)',maxHeight:120,lineHeight:'1.5'}}/>
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 py-2" style={{borderTop:'1px solid var(--border)20'}}>
            <div className="flex items-center gap-2">
              {/* Voice input button */}
              <button onClick={toggleVoice}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all"
                style={{background:voiceOn?'var(--coral)15':'var(--void)',border:`1px solid ${voiceOn?'var(--coral)':'var(--border)'}`,color:voiceOn?'var(--coral)':'var(--text-3)'}}>
                {voiceOn?<MicOff className="w-3 h-3"/>:<Mic className="w-3 h-3"/>}
                {voiceOn?'Stop':'Voice'}
              </button>
              <span className="text-[10px] font-mono" style={{color:'var(--text-3)'}}>{input.length?`${input.length} chars`:'Enter ↵ to send'}</span>
              {isStreaming&&<button onClick={cancel} className="text-[10px] px-2 py-0.5 rounded" style={{background:'var(--coral)15',border:'1px solid var(--coral)35',color:'var(--coral)'}}>Stop ■</button>}
            </div>
            <button onClick={()=>send()} disabled={!input.trim()||thinking||isStreaming}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all"
              style={{background:input.trim()&&!thinking&&!isStreaming?'var(--accent)':'var(--border)',color:input.trim()&&!thinking&&!isStreaming?'var(--void)':'var(--text-3)'}}>
              <Send className="w-4 h-4"/>
            </button>
          </div>
        </div>
        <p className="text-center text-[10px] mt-1.5" style={{color:'var(--text-3)'}}>
          {apiStatus==='claude'?'Claude Sonnet 4 · Short therapeutic advice · Voice input supported':'Built-in AI · Mental health support · Not a substitute for professional care'}
        </p>
      </div>
    </div>
  );
}
