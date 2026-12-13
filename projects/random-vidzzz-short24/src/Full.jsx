import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sound } from './Sound.jsx';
import { Captions } from './Captions.jsx';
import { useFontsReady } from './useFontsReady.js';
import sentenceData from '../sentence_times.json';
import './fonts.css';
const CUTS=sentenceData.cuts;
const BG='#F4F1EA',INK='#1A1A1E',SKIN='#E8B89A',PINK='#E57A8A',RED='#D62839';
const CYAN='#4FD1E8',YELLOW='#FFD43B',TEAL='#1F9D8F',CARD='#FFFFFF',DARK='#12303A',BLUE='#2B7FFF';
const FONT="'Baloo 2','Trebuchet MS',sans-serif";
const CLAMP={extrapolateLeft:'clamp',extrapolateRight:'clamp'};
const ip=(p,a,b,x,y)=>interpolate(p,[a,b],[x,y],CLAMP);
function getActiveShot(t){for(let i=0;i<CUTS.length-1;i++)if(t<CUTS[i+1])return i;return CUTS.length-2;}
function getDipOpacity(t){for(let i=1;i<CUTS.length-1;i++){const d=Math.abs(t-CUTS[i]);if(d<0.18)return 1-d/0.18;}return 0;}
const CAM_KEYS=[
 [{p:0,s:1.05,fx:320,fy:560,r:-2},{p:1,s:1.16,fx:380,fy:545,r:2}],
 [{p:0,s:1.12,fx:360,fy:500,r:0},{p:1,s:1.2,fx:360,fy:620,r:0}],
 [{p:0,s:1.0,fx:360,fy:560,r:0},{p:1,s:1.22,fx:360,fy:560,r:0}],
 [{p:0,s:1.0,fx:330,fy:560,r:0},{p:1,s:1.13,fx:390,fy:560,r:0}],
 [{p:0,s:1.1,fx:300,fy:560,r:0},{p:1,s:1.16,fx:420,fy:560,r:0}],
 [{p:0,s:1.08,fx:360,fy:560,r:0},{p:0.5,s:1.18,fx:355,fy:555,r:-1},{p:1,s:1.24,fx:365,fy:565,r:1}],
 [{p:0,s:1.24,fx:360,fy:550,r:0},{p:1,s:1.03,fx:360,fy:570,r:0}],
 [{p:0,s:1.14,fx:360,fy:630,r:0},{p:1,s:1.06,fx:360,fy:500,r:0}],
 [{p:0,s:1.16,fx:360,fy:540,r:2},{p:1,s:1.04,fx:360,fy:575,r:-1}],
];
function camParams(shot,p){const k=CAM_KEYS[shot];const f=(field)=>interpolate(p,k.map(x=>x.p),k.map(x=>x[field]),CLAMP);return{s:f('s'),fx:f('fx'),fy:f('fy'),r:f('r')};}
const easeInOut=(p)=>(p<0.5?2*p*p:1-(-2*p+2)**2/2);
const Hud=({cam,children})=>(<div style={{position:'absolute',inset:0,transformOrigin:'0 0',transform:`translate(${cam.fx}px,${cam.fy}px) scale(${1/cam.s}) rotate(${-cam.r}deg) translate(-360px,-640px)`}}>{children}</div>);
const Bg=({xray=false})=>(<div style={{position:'absolute',top:-400,left:-400,right:-400,bottom:-400,background:xray?DARK:BG}}>
 <svg width="1520" height="2080" viewBox="0 0 1520 2080" style={{display:'block',position:'absolute',inset:0}}>
  {Array.from({length:26}).map((_,i)=>(<circle key={i} cx={80+(i%6)*260} cy={120+Math.floor(i/6)*420} r={xray?5:9} fill={xray?CYAN:'#E3DCCB'} opacity={xray?0.5:0.8}/>))}
 </svg></div>);
const Title=({children,fs=40})=>(<div style={{position:'absolute',left:0,right:0,top:58,display:'flex',justifyContent:'center'}}>
 <div style={{maxWidth:650,textAlign:'center',background:INK,color:'#fff',borderRadius:18,padding:'14px 22px',fontFamily:FONT,fontWeight:800,fontSize:fs,lineHeight:1.08,boxShadow:'0 6px 0 rgba(0,0,0,0.25)'}}>{children}</div></div>);
const Chip=({p,children,bg=YELLOW})=>(<div style={{position:'absolute',left:0,right:0,top:845,display:'flex',justifyContent:'center',opacity:ip(p,0.55,0.8,0,1)}}>
 <div style={{background:bg,color:INK,border:`4px solid ${INK}`,borderRadius:14,padding:'9px 18px',fontFamily:FONT,fontWeight:800,fontSize:25,lineHeight:1.1,textAlign:'center',maxWidth:640}}>{children}</div></div>);
const Pill=({x,y,children,bg=RED,fg='#fff',fs=24})=>(<div style={{position:'absolute',left:x,top:y,background:bg,color:fg,border:`3px solid ${INK}`,borderRadius:999,padding:'6px 14px',fontFamily:FONT,fontWeight:800,fontSize:fs,lineHeight:1.1,whiteSpace:'nowrap'}}>{children}</div>);
const Drop=({x,y,s=1,dy=0})=>(<div style={{position:'absolute',left:x,top:y+dy,width:44*s,height:62*s,transform:`scale(${s})`,transformOrigin:'top left'}}>
 <svg width="44" height="62" viewBox="0 0 44 62"><path d="M22 3 C22 3,4 28,4 40 C4 52,12 59,22 59 C32 59,40 52,40 40 C40 28,22 3,22 3Z" fill={CYAN} stroke={INK} strokeWidth="4"/><ellipse cx="16" cy="42" rx="5" ry="9" fill="#fff" opacity="0.8"/></svg></div>);
// Wajah besar menguap: mulut membuka mengikuti p, mata menyipit, tetes air mata
const Face=({x=160,y=300,s=1,p=0,tears=true,calm=false})=>{
 const open=calm?0.25:0.35+0.65*Math.abs(Math.sin(p*Math.PI));
 const squeeze=calm?0.3:open;
 return(<div style={{position:'absolute',left:x,top:y,width:400*s,height:440*s,transform:`scale(${s})`,transformOrigin:'top left'}}>
  <svg width="400" height="440" viewBox="0 0 400 440" style={{display:'block',overflow:'visible'}}>
   <circle cx="200" cy="210" r="170" fill={SKIN} stroke={INK} strokeWidth="8"/>
   <path d="M40 160 Q60 30 200 34 Q340 30 360 160 Q290 96 200 100 Q110 96 40 160Z" fill={INK}/>
   <path d={`M92 ${196-squeeze*10} Q128 ${196+squeeze*26} 164 ${196-squeeze*10}`} fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round"/>
   <path d={`M236 ${196-squeeze*10} Q272 ${196+squeeze*26} 308 ${196-squeeze*10}`} fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round"/>
   <path d="M84 150 Q128 132 168 148 M232 148 Q272 132 316 150" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round"/>
   <path d="M200 220 Q188 256 204 266" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round"/>
   <ellipse cx="200" cy={330} rx={34+open*30} ry={12+open*52} fill="#7A2E35" stroke={INK} strokeWidth="7"/>
   <ellipse cx="200" cy={352+open*26} rx={24+open*18} ry={8+open*16} fill={PINK}/>
   <circle cx="86" cy="268" r="22" fill={PINK} opacity="0.7"/><circle cx="314" cy="268" r="22" fill={PINK} opacity="0.7"/>
  </svg>
  {tears&&<><Drop x={96} y={222} dy={ip(p,0.3,0.95,0,120)}/><Drop x={262} y={222} dy={ip(p,0.45,1,0,110)}/></>}
 </div>);};
// Mata besar xray dengan kelenjar lakrimal
const EyeXray=({x=110,y=350,p=0})=>{const sq=1-0.12*Math.abs(Math.sin(p*Math.PI*2));return(
 <div style={{position:'absolute',left:x,top:y,width:500,height:380}}>
  <svg width="500" height="380" viewBox="0 0 500 380" style={{display:'block',overflow:'visible'}}>
   <path d="M30 190 Q250 30 470 190 Q250 350 30 190Z" fill="#fff" stroke={CYAN} strokeWidth="9"/>
   <circle cx="250" cy="190" r="86" fill={BLUE} stroke={INK} strokeWidth="7"/>
   <circle cx="250" cy="190" r="38" fill={INK}/><circle cx="222" cy="162" r="14" fill="#fff"/>
   <g transform={`translate(392 62) scale(${sq})`}>
    <path d="M0 -44 C34 -44,52 -16,44 16 C38 42,14 56,-8 48 C-34 40,-44 8,-32 -20 C-24 -38,-14 -44,0 -44Z" fill={YELLOW} stroke={INK} strokeWidth="6"/>
   </g>
   {[0,1,2].map(i=>(<circle key={i} cx={372-i*36} cy={118+i*26} r="10" fill={CYAN} stroke="#fff" strokeWidth="3" opacity={ip(p,0.2+i*0.15,0.45+i*0.15,0,1)}/>))}
   <path d="M60 250 Q40 320 92 348" fill="none" stroke={CYAN} strokeWidth="12" strokeLinecap="round"/>
  </svg></div>);};
function Shot1({p,cam}){return(<><Face x={160} y={320} p={p}/>
 <Pill x={430} y={300}>BUKAN SEDIH!</Pill>
 <Hud cam={cam}><Title>MATA BERAIR<br/>SAAT MENGUAP?</Title><Chip p={p}>BUKAN KARENA KAMU SEDIH</Chip></Hud></>);}
function Shot2({p,cam}){return(<><Face x={160} y={320} p={p}/>
 {[0,1].map(i=>(<svg key={i} width="90" height="90" viewBox="0 0 90 90" style={{position:'absolute',left:i?520:110,top:430,transform:`rotate(${i?180:0}deg)`}}>
  <path d="M12 45 L58 45 M38 22 L62 45 L38 68" fill="none" stroke={RED} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/></svg>))}
 <Hud cam={cam}><Title fs={38}>WAJAHMU MEMERAS<br/>KELENJAR AIR MATA</Title><Chip p={p} bg={CYAN}>KELENJARMU SENDIRI YANG DIPERAS</Chip></Hud></>);}
function Shot3({p,cam}){return(<><EyeXray p={p}/>
 <Pill x={300} y={300} bg={YELLOW} fg={INK}>KELENJAR LAKRIMAL</Pill>
 <Pill x={70} y={730} bg={CARD} fg={INK}>OTOT WAJAH MENEGANG</Pill>
 <Hud cam={cam}><Title fs={38}>OTOT WAJAH + KELOPAK<br/>MENEGANG BERSAMAAN</Title><Chip p={p}>MENEKAN KELENJAR DI ATAS MATA</Chip></Hud></>);}
function Shot4({p,cam}){return(<>
 <div style={{position:'absolute',left:48,top:390,width:300,height:300,background:CARD,border:`5px solid ${INK}`,borderRadius:22,transform:'rotate(-3deg)',overflow:'hidden'}}>
  <Face x={52} y={6} s={0.48} p={p}/><div style={{position:'absolute',left:0,right:0,bottom:20,textAlign:'center',fontFamily:FONT,fontWeight:800,fontSize:28,color:INK}}>TIM MATA<br/>BERAIR</div></div>
 <div style={{position:'absolute',right:48,top:390,width:300,height:300,background:CARD,border:`5px solid ${INK}`,borderRadius:22,transform:'rotate(3deg)',overflow:'hidden'}}>
  <Face x={52} y={6} s={0.48} p={p} tears={false}/><Drop x={128} y={150} dy={ip(p,0.3,0.95,0,60)}/>
  <div style={{position:'absolute',left:0,right:0,bottom:20,textAlign:'center',fontFamily:FONT,fontWeight:800,fontSize:28,color:INK}}>TIM HIDUNG<br/>IKUT MELER</div></div>
 <div style={{position:'absolute',left:322,top:500,width:76,height:76,borderRadius:38,background:YELLOW,border:`5px solid ${INK}`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FONT,fontWeight:800,fontSize:30,color:INK}}>VS</div>
 <Hud cam={cam}><Title fs={38}>KAMU TIM YANG MANA?</Title>
  <div style={{position:'absolute',left:0,right:0,top:845,display:'flex',justifyContent:'center',opacity:ip(p,0.6,0.8,0,1)}}>
   <div style={{background:RED,color:'#fff',border:`4px solid ${INK}`,borderRadius:14,padding:'10px 22px',fontFamily:FONT,fontWeight:800,fontSize:28}}>YANG TIM BERAIR, SUBSCRIBE YA!</div></div></Hud></>);}
function Shot5({p,cam}){return(<><EyeXray p={p}/>
 {[0,1,2,3].map(i=>(<Drop key={i} x={150+i*110} y={640} dy={ip(p,0.15+i*0.15,0.8,0,90)}/>))}
 <Hud cam={cam}><Title>AIR MATA TERDORONG KELUAR</Title><Chip p={p} bg={CYAN}>LEBIH BANYAK DARI BIASANYA</Chip></Hud></>);}
function Shot6({p,cam}){return(<>
 <svg width="720" height="560" viewBox="0 0 720 560" style={{position:'absolute',left:0,top:280}}>
  <path d="M120 120 Q360 40 600 120 Q560 300 360 330 Q160 300 120 120Z" fill="#fff" stroke={INK} strokeWidth="8"/>
  <circle cx="360" cy="190" r="76" fill={BLUE} stroke={INK} strokeWidth="7"/><circle cx="360" cy="190" r="34" fill={INK}/><circle cx="336" cy="166" r="12" fill="#fff"/>
  <path d="M150 300 Q130 420 220 470" fill="none" stroke={CYAN} strokeWidth="20" strokeLinecap="round"/>
  <path d="M118 392 L226 392 M172 356 L172 428" stroke={RED} strokeWidth="16" strokeLinecap="round"/>
  {[0,1,2].map(i=>(<circle key={i} cx={210+i*70} cy={330+((p*2+i*0.33)%1)*60} r="13" fill={CYAN} stroke={INK} strokeWidth="4"/>))}
 </svg>
 <Pill x={70} y={720} bg={RED}>SALURAN TERTEKAN</Pill>
 <Hud cam={cam}><Title fs={38}>SALURAN PEMBUANG<br/>IKUT TERTEKAN</Title><Chip p={p}>AIR MATA TIDAK SEMPAT PERGI</Chip></Hud></>);}
function Shot7({p,cam}){return(<><Face x={160} y={320} p={p}/>
 <Drop x={210} y={560} s={1.3} dy={ip(p,0.2,0.9,0,140)}/><Drop x={460} y={560} s={1.3} dy={ip(p,0.35,1,0,130)}/>
 <Hud cam={cam}><Title>AIR MATA MELUAP + MENETES</Title><Chip p={p} bg={CYAN}>SEPERTI HABIS MENANGIS, PADAHAL MENGUAP</Chip></Hud></>);}
function Shot8({p,cam}){return(<><Face x={160} y={320} p={p} calm tears={false}/>
 <Pill x={78} y={400} bg={CARD} fg={INK}>EFEK PERASAN OTOT</Pill>
 <Hud cam={cam}><Title fs={38}>CUMA EFEK PERASAN<br/>OTOT WAJAH</Title><Chip p={p} bg={TEAL}><span style={{color:'#fff'}}>BUKAN TANDA KAMU CENGENG</span></Chip></Hud></>);}
function Shot9({p,cam}){return(<>
 <div style={{position:'absolute',left:52,top:420,width:292,height:250,background:CARD,border:`5px solid ${INK}`,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',padding:18,fontFamily:FONT,fontWeight:800,fontSize:31,color:INK,lineHeight:1.15}}>TIM MATA BERAIR ITU MENGGANGGU</div>
 <div style={{position:'absolute',right:52,top:420,width:292,height:250,background:YELLOW,border:`5px solid ${INK}`,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',padding:18,fontFamily:FONT,fontWeight:800,fontSize:31,color:INK,lineHeight:1.15}}>TIM ITU TANDA NGANTUK BERAT</div>
 <Hud cam={cam}><Title fs={38}>KAMU TIM YANG MANA?</Title>
  <div style={{position:'absolute',left:0,right:0,top:760,display:'flex',justifyContent:'center',opacity:ip(p,0.45,0.65,0,1)}}>
   <div style={{background:RED,color:'#fff',border:`4px solid ${INK}`,borderRadius:14,padding:'12px 26px',fontFamily:FONT,fontWeight:800,fontSize:34}}>TULIS DI KOMENTAR!</div></div></Hud></>);}
const SHOTS=[Shot1,Shot2,Shot3,Shot4,Shot5,Shot6,Shot7,Shot8,Shot9];
export const Full=()=>{
 const frame=useCurrentFrame();const{fps}=useVideoConfig();const fontsReady=useFontsReady();
 const t=frame/fps;const dip=getDipOpacity(t);const shot=getActiveShot(t);
 const p=Math.min(1,Math.max(0,(t-CUTS[shot])/(CUTS[shot+1]-CUTS[shot])));
 const cam=camParams(shot,easeInOut(p));const Shot=SHOTS[shot];
 if(!fontsReady)return<AbsoluteFill style={{backgroundColor:BG}}/>;
 return(<AbsoluteFill style={{backgroundColor:BG}}>
  <Sound/>
  <div style={{position:'absolute',inset:0,transformOrigin:'0 0',transform:`translate(360px,640px) rotate(${cam.r}deg) scale(${cam.s}) translate(${-cam.fx}px,${-cam.fy}px)`}}>
   <Bg xray={shot===2||shot===4}/><Shot p={p} cam={cam}/>
  </div>
  <div style={{position:'absolute',left:0,right:0,bottom:30,display:'flex',justifyContent:'center',gap:6}}>
   {Array.from({length:9}).map((_,i)=>(<div key={i} style={{width:56,height:8,borderRadius:4,background:i===shot?RED:'rgba(26,26,30,0.28)'}}/>))}
  </div>
  <Captions dip={dip}/>
  {dip>0&&<div style={{position:'absolute',inset:0,backgroundColor:BG,opacity:dip,pointerEvents:'none'}}/>}
 </AbsoluteFill>);};
