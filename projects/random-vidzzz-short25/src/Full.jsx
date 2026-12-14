import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sound } from './Sound.jsx';
import { Captions } from './Captions.jsx';
import { useFontsReady } from './useFontsReady.js';
import sentenceData from '../sentence_times.json';
import './fonts.css';
const CUTS=sentenceData.cuts;
const BG='#2A0E14',INK='#1A1A1E',SKIN='#E8B89A',PINK='#E57A8A',RED='#D62839';
const CYAN='#4FD1E8',YELLOW='#FFD43B',CARD='#FFFFFF',CREAM='#F4F1EA';
const FONT="'Baloo 2','Trebuchet MS',sans-serif";
const CLAMP={extrapolateLeft:'clamp',extrapolateRight:'clamp'};
const ip=(p,a,b,x,y)=>interpolate(p,[a,b],[x,y],CLAMP);
function getActiveShot(t){for(let i=0;i<CUTS.length-1;i++)if(t<CUTS[i+1])return i;return CUTS.length-2;}
function getDipOpacity(t){for(let i=1;i<CUTS.length-1;i++){const d=Math.abs(t-CUTS[i]);if(d<0.18)return 1-d/0.18;}return 0;}
const CAM_KEYS=[
 [{p:0,s:0.92,fx:360,fy:600,r:-4},{p:1,s:1.18,fx:360,fy:560,r:3}],
 [{p:0,s:1.1,fx:280,fy:560,r:0},{p:1,s:1.14,fx:450,fy:560,r:0}],
 [{p:0,s:1.08,fx:300,fy:540,r:-3},{p:0.5,s:1.2,fx:360,fy:560,r:0},{p:1,s:1.1,fx:430,fy:580,r:3}],
 [{p:0,s:1.0,fx:320,fy:560,r:0},{p:1,s:1.12,fx:400,fy:560,r:0}],
 [{p:0,s:1.12,fx:360,fy:480,r:0},{p:1,s:1.16,fx:360,fy:650,r:0}],
 [{p:0,s:0.98,fx:360,fy:560,r:0},{p:0.55,s:1.02,fx:360,fy:560,r:0},{p:1,s:1.26,fx:360,fy:540,r:-2}],
 [{p:0,s:1.22,fx:360,fy:550,r:0},{p:1,s:1.0,fx:360,fy:580,r:0}],
 [{p:0,s:1.0,fx:360,fy:580,r:0},{p:1,s:1.18,fx:360,fy:550,r:0}],
 [{p:0,s:1.14,fx:360,fy:540,r:3},{p:1,s:1.02,fx:360,fy:580,r:-3}],
];
function camParams(shot,p){const k=CAM_KEYS[shot];const f=(field)=>interpolate(p,k.map(x=>x.p),k.map(x=>x[field]),CLAMP);return{s:f('s'),fx:f('fx'),fy:f('fy'),r:f('r')};}
const easeInOut=(p)=>(p<0.5?2*p*p:1-(-2*p+2)**2/2);
const Hud=({cam,children})=>(<div style={{position:'absolute',inset:0,transformOrigin:'0 0',transform:`translate(${cam.fx}px,${cam.fy}px) scale(${1/cam.s}) rotate(${-cam.r}deg) translate(-360px,-640px)`}}>{children}</div>);
const Bg=()=>(<div style={{position:'absolute',top:-400,left:-400,right:-400,bottom:-400,background:BG}}>
 <svg width="1520" height="2080" viewBox="0 0 1520 2080" style={{display:'block',position:'absolute',inset:0}}>
  {Array.from({length:30}).map((_,i)=>(<circle key={i} cx={80+(i%6)*260} cy={100+Math.floor(i/6)*400} r={i%3?5:9} fill={i%2?CYAN:PINK} opacity="0.35"/>))}
 </svg></div>);
const Title=({children,fs=40})=>(<div style={{position:'absolute',left:0,right:0,top:52,display:'flex',justifyContent:'center'}}>
 <div style={{maxWidth:650,textAlign:'center',background:INK,color:'#fff',border:`3px solid ${CYAN}`,borderRadius:18,padding:'13px 22px',fontFamily:FONT,fontWeight:800,fontSize:fs,lineHeight:1.08}}>{children}</div></div>);
const Chip=({p,children,bg=YELLOW})=>(<div style={{position:'absolute',left:0,right:0,top:855,display:'flex',justifyContent:'center',opacity:ip(p,0.5,0.75,0,1)}}>
 <div style={{background:bg,color:INK,border:`4px solid ${INK}`,borderRadius:14,padding:'9px 18px',fontFamily:FONT,fontWeight:800,fontSize:25,lineHeight:1.1,textAlign:'center',maxWidth:640}}>{children}</div></div>);
const Pill=({x,y,children,bg=RED,fg='#fff',fs=24})=>(<div style={{position:'absolute',left:x,top:y,background:bg,color:fg,border:`3px solid ${INK}`,borderRadius:999,padding:'6px 14px',fontFamily:FONT,fontWeight:800,fontSize:fs,lineHeight:1.1,whiteSpace:'nowrap'}}>{children}</div>);
const Num=({n})=>(<div style={{position:'absolute',left:44,top:215,width:74,height:74,borderRadius:37,background:YELLOW,border:`5px solid ${INK}`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FONT,fontWeight:800,fontSize:42,color:INK}}>{n}</div>);
const Waves=({x,y,p,color=CYAN,s=1})=>(<svg width={180*s} height={120*s} viewBox="0 0 180 120" style={{position:'absolute',left:x,top:y,overflow:'visible'}}>
 {[0,1,2].map(i=>(<path key={i} d={`M${20+i*34} 20 Q${52+i*34} 60 ${20+i*34} 100`} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" opacity={0.35+0.65*Math.abs(Math.sin(p*Math.PI*2-i*0.7))}/>))}
</svg>);
const Body=({x=235,y=270,s=1})=>(<div style={{position:'absolute',left:x,top:y,width:250*s,height:560*s,transform:`scale(${s})`,transformOrigin:'top left'}}>
 <svg width="250" height="560" viewBox="0 0 250 560" style={{display:'block',overflow:'visible'}}>
  <circle cx="125" cy="62" r="52" fill="none" stroke={CYAN} strokeWidth="9"/>
  <path d="M125 118 L125 330 M125 165 L38 270 M125 165 L212 270 M125 330 L70 535 M125 330 L180 535" fill="none" stroke={CYAN} strokeWidth="26" strokeLinecap="round"/>
  <ellipse cx="125" cy="245" rx="58" ry="78" fill={PINK} opacity="0.85"/>
  <circle cx="125" cy="205" r="24" fill={RED}/>
 </svg></div>);
function Shot1({p,cam}){const labels=['KERONCONGAN','KREK','HIK!','HACHI!','NGOROK'];return(<><Body/>
 <Waves x={430} y={330} p={p}/><Waves x={110} y={470} p={p} color={YELLOW} s={0.8}/>
 {labels.map((l,i)=>(<Pill key={l} x={i%2?430:44} y={300+i*105} bg={i%2?YELLOW:CARD} fg={INK} fs={23}>{l}</Pill>))}
 <Hud cam={cam}><Title>5 BUNYI TUBUH<br/>DAN ARTINYA</Title><Chip p={p}>BUKAN RUSAK — MESINMU BEKERJA</Chip></Hud></>);}
function Shot2({p,cam}){return(<><Num n={1}/>
 <svg width="640" height="430" viewBox="0 0 640 430" style={{position:'absolute',left:40,top:360}}>
  <path d="M70 90 Q220 10 330 90 Q450 175 570 90 L570 210 Q450 295 330 210 Q210 125 70 210 Z" fill={PINK} stroke={INK} strokeWidth="8"/>
  <path d="M90 300 Q200 240 320 300 Q440 360 550 300" fill="none" stroke={CYAN} strokeWidth="34" strokeLinecap="round"/>
  {[0,1,2,3,4].map(i=>(<circle key={i} cx={110+((p*520+i*115)%480)} cy={120+((i*37)%70)} r={15+(i%3)*7} fill={YELLOW} stroke={INK} strokeWidth="4"/>))}
 </svg>
 <Waves x={500} y={300} p={p} color={YELLOW} s={0.9}/>
 <Pill x={180} y={795} bg={CARD} fg={INK}>GAS + CAIRAN DIDORONG USUS</Pill>
 <Hud cam={cam}><Title>PERUT KERONCONGAN</Title><Chip p={p} bg={CYAN}>BUKAN SELALU TANDA LAPAR</Chip></Hud></>);}
function Shot3({p,cam}){const pop=ip(p,0.45,0.6,0,1);return(<><Num n={2}/>
 <svg width="620" height="520" viewBox="0 0 620 520" style={{position:'absolute',left:50,top:300}}>
  <path d="M180 30 L260 215 Q275 255 320 255 L430 255" fill="none" stroke={CREAM} strokeWidth="86" strokeLinecap="round"/>
  <path d="M200 490 L285 310 Q300 275 345 275 L455 275" fill="none" stroke={CREAM} strokeWidth="86" strokeLinecap="round"/>
  <ellipse cx="330" cy="265" rx="105" ry="58" fill={CYAN} opacity="0.75"/>
  {[0,1,2,3].map(i=>(<circle key={i} cx={275+i*38} cy={245+(i%2)*38} r={12+pop*10} fill="#fff" stroke={INK} strokeWidth="4"/>))}
 </svg>
 <div style={{position:'absolute',left:440,top:330,fontFamily:FONT,fontWeight:800,fontSize:62,color:YELLOW,transform:`rotate(-8deg) scale(${0.6+pop*0.6})`,opacity:pop}}>KREK!</div>
 <Pill x={130} y={800} bg={CARD} fg={INK}>GELEMBUNG GAS DI CAIRAN SENDI</Pill>
 <Hud cam={cam}><Title>SENDI BERBUNYI KREK</Title><Chip p={p}>TEKANAN BERUBAH SAAT BERGERAK</Chip></Hud></>);}
function Shot4({p,cam}){return(<>
 <div style={{position:'absolute',left:44,top:400,width:302,height:300,background:CARD,border:`5px solid ${INK}`,borderRadius:22,transform:'rotate(-3deg)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14}}>
  <div style={{fontFamily:FONT,fontWeight:800,fontSize:64,color:RED}}>GRRR</div><div style={{textAlign:'center',fontFamily:FONT,fontWeight:800,fontSize:29,color:INK,lineHeight:1.15}}>TIM PERUT<br/>KERONCONGAN</div></div>
 <div style={{position:'absolute',right:44,top:400,width:302,height:300,background:YELLOW,border:`5px solid ${INK}`,borderRadius:22,transform:'rotate(3deg)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14}}>
  <div style={{fontFamily:FONT,fontWeight:800,fontSize:64,color:INK}}>KREK</div><div style={{textAlign:'center',fontFamily:FONT,fontWeight:800,fontSize:29,color:INK,lineHeight:1.15}}>TIM SENDI<br/>KREK-KREK</div></div>
 <div style={{position:'absolute',left:322,top:512,width:76,height:76,borderRadius:38,background:RED,border:`5px solid ${INK}`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FONT,fontWeight:800,fontSize:30,color:'#fff'}}>VS</div>
 <Hud cam={cam}><Title>KAMU TIM YANG MANA?</Title>
  <div style={{position:'absolute',left:0,right:0,top:855,display:'flex',justifyContent:'center',opacity:ip(p,0.6,0.8,0,1)}}>
   <div style={{background:RED,color:'#fff',border:`4px solid ${INK}`,borderRadius:14,padding:'10px 18px',fontFamily:FONT,fontWeight:800,fontSize:25}}>YANG TIM KERONCONGAN, SUBSCRIBE YA!</div></div></Hud></>);}
function Shot5({p,cam}){const jump=Math.abs(Math.sin(p*Math.PI*3))*36;return(<><Num n={3}/>
 <svg width="600" height="500" viewBox="0 0 600 500" style={{position:'absolute',left:60,top:310-jump}}>
  <path d="M300 40 L300 150" stroke={CYAN} strokeWidth="30" strokeLinecap="round"/>
  <ellipse cx="205" cy="265" rx="105" ry="150" fill={PINK} stroke={INK} strokeWidth="7"/>
  <ellipse cx="395" cy="265" rx="105" ry="150" fill={PINK} stroke={INK} strokeWidth="7"/>
  <path d="M90 445 Q300 360 510 445" fill="none" stroke={YELLOW} strokeWidth="30" strokeLinecap="round"/>
 </svg>
 <div style={{position:'absolute',left:465,top:300-jump,fontFamily:FONT,fontWeight:800,fontSize:56,color:YELLOW,transform:'rotate(6deg)'}}>HIK!</div>
 <Pill x={165} y={800} bg={CARD} fg={INK}>DIAFRAGMA BERKONTRAKSI TIBA-TIBA</Pill>
 <Hud cam={cam}><Title>CEGUKAN</Title><Chip p={p} bg={CYAN}>PITA SUARA MENUTUP = BUNYI HIK</Chip></Hud></>);}
function Shot6({p,cam}){const blast=ip(p,0.45,0.75,0,1);return(<><Num n={4}/>
 <svg width="560" height="520" viewBox="0 0 560 520" style={{position:'absolute',left:80,top:300}}>
  <circle cx="280" cy="230" r="175" fill={SKIN} stroke={INK} strokeWidth="8"/>
  <path d="M105 180 Q130 45 280 48 Q430 45 455 180 Q365 105 280 108 Q195 105 105 180Z" fill={INK}/>
  <path d="M165 225 Q200 245 235 225 M325 225 Q360 245 395 225" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round"/>
  <path d="M280 240 Q258 305 288 322" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round"/>
  <ellipse cx="280" cy="385" rx={30+blast*34} ry={14+blast*30} fill="#7A2E35" stroke={INK} strokeWidth="7"/>
 </svg>
 {[0,1,2,3,4,5].map(i=>(<circle key={i} cx={360+blast*(80+i*26)} cy={640+((i*53)%90)-40} r={10+(i%3)*6} fill={CYAN} opacity={blast}/>))}
 <div style={{position:'absolute',left:410,top:330,fontFamily:FONT,fontWeight:800,fontSize:50,color:YELLOW,transform:`rotate(-7deg) scale(${0.5+blast*0.7})`,opacity:blast}}>HACHI!</div>
 <Hud cam={cam}><Title>BERSIN</Title><Chip p={p}>UDARA MENGUSIR DEBU + IRITAN</Chip></Hud></>);}
function Shot7({p,cam}){const vib=Math.sin(p*Math.PI*10)*5;return(<><Num n={5}/>
 <svg width="620" height="480" viewBox="0 0 620 480" style={{position:'absolute',left:50,top:330}}>
  <circle cx="175" cy="185" r="118" fill={SKIN} stroke={INK} strokeWidth="8"/>
  <path d="M70 150 Q95 55 190 60 Q285 58 292 150 Q220 98 175 100 Q120 98 70 150Z" fill={INK}/>
  <path d="M120 185 Q150 200 180 185" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round"/>
  <path d={`M285 ${235+vib} Q400 ${200-vib} 545 ${245+vib}`} fill="none" stroke={PINK} strokeWidth="58" strokeLinecap="round"/>
  <path d={`M285 ${235+vib} Q400 ${200-vib} 545 ${245+vib}`} fill="none" stroke={CYAN} strokeWidth="14" strokeLinecap="round" strokeDasharray="26 22"/>
 </svg>
 <div style={{position:'absolute',left:480,top:300,fontFamily:FONT,fontWeight:800,fontSize:54,color:CYAN}}>Zzz</div>
 <Pill x={130} y={800} bg={CARD} fg={INK}>JARINGAN TENGGOROKAN BERGETAR</Pill>
 <Hud cam={cam}><Title>NGOROK</Title><Chip p={p} bg={CYAN}>JARINGAN RILEKS DILEWATI UDARA</Chip></Hud></>);}
function Shot8({p,cam}){return(<>
 <div style={{position:'absolute',left:285,top:295,width:150,height:150,borderRadius:75,background:YELLOW,border:`6px solid ${INK}`,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FONT,fontWeight:800,fontSize:92,color:RED}}>!</div>
 {['NYERI','BENGKAK','HENTI NAPAS SAAT TIDUR'].map((l,i)=>(<div key={l} style={{position:'absolute',left:110,right:110,top:505+i*105,background:CARD,border:`5px solid ${RED}`,borderRadius:16,padding:'14px 10px',textAlign:'center',fontFamily:FONT,fontWeight:800,fontSize:30,color:INK,opacity:ip(p,0.2+i*0.2,0.45+i*0.2,0,1)}}>{l}</div>))}
 <Hud cam={cam}><Title fs={38}>KEBANYAKAN NORMAL,<br/>TAPI WASPADA BILA...</Title></Hud></>);}
function Shot9({p,cam}){return(<>
 <div style={{position:'absolute',left:52,top:420,width:292,height:250,background:CARD,border:`5px solid ${INK}`,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',padding:18,fontFamily:FONT,fontWeight:800,fontSize:31,color:INK,lineHeight:1.15}}>TIM BUNYI TUBUH ITU LUCU</div>
 <div style={{position:'absolute',right:52,top:420,width:292,height:250,background:YELLOW,border:`5px solid ${INK}`,borderRadius:22,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',padding:18,fontFamily:FONT,fontWeight:800,fontSize:31,color:INK,lineHeight:1.15}}>TIM ITU BIKIN WASWAS</div>
 <Hud cam={cam}><Title>KAMU TIM YANG MANA?</Title>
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
   <Bg/><Shot p={p} cam={cam}/>
  </div>
  <div style={{position:'absolute',left:0,right:0,bottom:30,display:'flex',justifyContent:'center',gap:6}}>
   {Array.from({length:9}).map((_,i)=>(<div key={i} style={{width:56,height:8,borderRadius:4,background:i===shot?YELLOW:'rgba(255,255,255,0.3)'}}/>))}
  </div>
  <Captions dip={dip}/>
  {dip>0&&<div style={{position:'absolute',inset:0,backgroundColor:BG,opacity:dip,pointerEvents:'none'}}/>}
 </AbsoluteFill>);};
