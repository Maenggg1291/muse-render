import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
// Sketsa #28 Les Online Adik — variasi bola, muted, 720x1280 30fps
export const LES_TOTAL = 1570;
const STARTS=[0,245,442,590,832,1026,1186];
const DURS=[245,197,148,242,194,160,384];
const FONT="'Baloo 2','Trebuchet MS',sans-serif";
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(t:number)=>{t=clamp(t);return 1-Math.pow(1-t,3)};
const CAPTIONS=[
"Sore ini Budi ditugasi Emak mendampingi adiknya les online. Kata Budi sih gampang, tinggal duduk manis di sebelahnya!",
"Tenang, Mak! Budi yang awasi. Adik fokus belajar, Budi fokus mengawasi, beres!",
"Bagus. Tapi ingat, jangan sampai yang belajar malah kamu, Bud!",
"Lima menit kemudian, guru bertanya soal matematika yang susah. Adiknya diam saja... Budi yang langsung angkat tangan!",
"Jawabannya empat puluh dua, Bu Guru! Eh, maksud saya... adik saya yang jawab itu tadi.",
"Tuh kan! Itu PR siapa yang ngerjain? Adikmu malah main gim dari tadi!",
"Akhirnya Budi dapat nilai seratus dari les online adiknya, sedangkan adiknya dapat skor gim tertinggi. Di rumah kalian, siapa yang paling sering kebalik begini? Ceritain di komentar!"];

const Budi:React.FC<{x:number;y:number;s?:number;talk?:boolean;f:number;look?:number;mood?:string;arm?:number}> =({x,y,s=1,talk,f,look=0,mood="happy",arm=0})=>{
 const bob=Math.sin(f/9)*4, mouth=talk?8+Math.abs(Math.sin(f/3))*14:(mood==="shock"?18:mood==="shy"?6:10);
 return <div style={{position:"absolute",left:x-110*s,top:y-110*s+bob,width:220*s,height:220*s}}>
  {arm!==0&&<div style={{position:"absolute",right:-58*s,top:20*s,width:90*s,height:22*s,background:"#2563eb",borderRadius:12,transform:`rotate(${arm}deg)`,transformOrigin:"left center"}}><div style={{position:"absolute",right:-18*s,top:-8*s,width:38*s,height:38*s,borderRadius:"50%",background:"#fbbf24",border:`3px solid #92400e`}}/></div>}
  <div style={{position:"absolute",inset:0,borderRadius:"50%",background:"radial-gradient(circle at 35% 30%,#93c5fd,#2563eb 65%,#1e40af)",border:`6px solid #172554`,boxShadow:"0 18px 24px rgba(0,0,0,.25)"}}/>
  <div style={{position:"absolute",left:28*s,top:-28*s,width:150*s,height:62*s,background:"#dc2626",border:`5px solid #7f1d1d`,borderRadius:"80px 80px 12px 12px",transform:"rotate(-7deg)"}}/>
  <div style={{position:"absolute",left:-32*s,top:12*s,width:86*s,height:20*s,background:"#b91c1c",borderRadius:12,transform:"rotate(16deg)"}}/>
  {[62,122].map((lx,i)=><div key={i} style={{position:"absolute",left:lx*s,top:78*s,width:44*s,height:54*s,background:"#fff",borderRadius:"50%",border:`3px solid #172554`}}><div style={{position:"absolute",left:(12+look*8)*s,top:18*s,width:18*s,height:22*s,background:"#111827",borderRadius:"50%"}}/></div>)}
  <div style={{position:"absolute",left:88*s,top:150*s,width:44*s,height:mouth*s,background:"#7f1d1d",borderRadius:"50%",border:`3px solid #450a0a`}}/>
  <div style={{position:"absolute",left:22*s,top:138*s,width:34*s,height:20*s,background:"rgba(248,113,113,.65)",borderRadius:"50%"}}/>
  <div style={{position:"absolute",right:22*s,top:138*s,width:34*s,height:20*s,background:"rgba(248,113,113,.65)",borderRadius:"50%"}}/>
  {mood==="sweat"&&<div style={{position:"absolute",right:6*s,top:58*s,fontSize:42*s}}>💧</div>}
 </div>};
const Emak:React.FC<{x:number;y:number;s?:number;talk?:boolean;f:number;point?:boolean}> =({x,y,s=1,talk,f,point})=>{
 const bob=Math.sin(f/10+2)*3, mouth=talk?8+Math.abs(Math.sin(f/3))*13:9;
 return <div style={{position:"absolute",left:x-110*s,top:y-110*s+bob,width:220*s,height:220*s}}>
  {point&&<div style={{position:"absolute",left:-72*s,top:78*s,width:92*s,height:22*s,background:"#ec4899",borderRadius:12,transform:"rotate(-18deg)",transformOrigin:"right center"}}><div style={{position:"absolute",left:-18*s,top:-8*s,width:38*s,height:38*s,borderRadius:"50%",background:"#fde68a",border:"3px solid #92400e"}}/></div>}
  <div style={{position:"absolute",inset:0,borderRadius:"50%",background:"radial-gradient(circle at 35% 30%,#fbcfe8,#ec4899 65%,#be185d)",border:"6px solid #500724",boxShadow:"0 18px 24px rgba(0,0,0,.25)"}}/>
  <div style={{position:"absolute",left:-6*s,top:-18*s,width:232*s,height:150*s,background:"#7c3aed",border:"5px solid #4c1d95",borderRadius:"120px 120px 70px 70px"}}/>
  <div style={{position:"absolute",left:38*s,top:28*s,width:144*s,height:132*s,background:"#fbcfe8",borderRadius:"50%"}}/>
  {[66,118].map((lx,i)=><div key={i} style={{position:"absolute",left:lx*s,top:74*s,width:38*s,height:48*s,background:"#fff",borderRadius:"50%",border:"3px solid #500724"}}><div style={{position:"absolute",left:11*s,top:16*s,width:16*s,height:20*s,background:"#111827",borderRadius:"50%"}}/></div>)}
  <div style={{position:"absolute",left:62*s,top:62*s,width:42*s,height:8*s,background:"#4c1d95",borderRadius:6,transform:"rotate(-14deg)"}}/>
  <div style={{position:"absolute",left:116*s,top:62*s,width:42*s,height:8*s,background:"#4c1d95",borderRadius:6,transform:"rotate(14deg)"}}/>
  <div style={{position:"absolute",left:90*s,top:138*s,width:40*s,height:mouth*s,background:"#831843",borderRadius:"50%"}}/>
  <div style={{position:"absolute",left:18*s,bottom:8*s,width:184*s,height:58*s,background:"#f59e0b",borderRadius:"0 0 100px 100px",opacity:.95,fontSize:24*s,textAlign:"center",letterSpacing:8}}>🌸🌸🌸</div>
 </div>};
const Adik:React.FC<{x:number;y:number;s?:number;f:number;phone?:boolean}> =({x,y,s=1,f,phone})=>{
 const bob=Math.sin(f/8+4)*3;
 return <div style={{position:"absolute",left:x-80*s,top:y-80*s+bob,width:160*s,height:160*s}}>
  <div style={{position:"absolute",inset:0,borderRadius:"50%",background:"radial-gradient(circle at 35% 30%,#bbf7d0,#22c55e 65%,#15803d)",border:"5px solid #052e16"}}/>
  <div style={{position:"absolute",left:22*s,top:-20*s,width:112*s,height:48*s,background:"#facc15",border:"4px solid #854d0e",borderRadius:"60px 60px 10px 10px"}}/>
  {[42,90].map((lx,i)=><div key={i} style={{position:"absolute",left:lx*s,top:58*s,width:34*s,height:42*s,background:"#fff",borderRadius:"50%",border:"3px solid #052e16"}}><div style={{position:"absolute",left:(phone?10:8)*s,top:(phone?18:14)*s,width:14*s,height:17*s,background:"#111827",borderRadius:"50%"}}/></div>)}
  <div style={{position:"absolute",left:64*s,top:112*s,width:32*s,height:12*s,background:"#14532d",borderRadius:"50%"}}/>
  {phone&&<div style={{position:"absolute",left:38*s,bottom:-34*s,width:86*s,height:118*s,background:"#111827",borderRadius:16,border:"4px solid #374151",color:"#4ade80",fontFamily:FONT,fontWeight:900,fontSize:20*s,textAlign:"center",paddingTop:14*s,transform:"rotate(-6deg)"}}>🎮<br/>9999</div>}
 </div>};
const Room:React.FC<{f:number;slow?:boolean}> =({f,slow})=>{
 const tx=slow?Math.sin(f/90)*10:0;
 return <div style={{position:"absolute",inset:0,background:"linear-gradient(#fde68a 0 58%,#b45309 58% 100%)",transform:`translateX(${tx}px) scale(1.04)`}}>
  <div style={{position:"absolute",left:40,top:120,width:190,height:240,background:"#bae6fd",border:"10px solid #92400e",borderRadius:18}}><div style={{fontSize:54,textAlign:"center",marginTop:24}}>☀️</div></div>
  <div style={{position:"absolute",right:44,top:130,width:180,height:120,background:"#fff7ed",border:"6px solid #92400e",borderRadius:14,fontFamily:FONT,fontWeight:900,color:"#9a3412",fontSize:30,textAlign:"center",paddingTop:14}}>RAJIN<br/>BELAJAR</div>
  <div style={{position:"absolute",left:0,right:0,top:742,height:18,background:"#92400e"}}/>
  {[0,1,2,3,4,5].map(i=><div key={i} style={{position:"absolute",left:i*130,top:760,width:110,height:520,background:i%2?"rgba(120,53,15,.18)":"transparent"}}/>)}
 </div>};
const Laptop:React.FC<{x:number;y:number;screen:React.ReactNode;s?:number}> =({x,y,screen,s=1})=>
 <div style={{position:"absolute",left:x-190*s,top:y-150*s,width:380*s,height:300*s}}>
  <div style={{position:"absolute",inset:0,background:"#111827",borderRadius:24,border:"6px solid #374151",padding:16*s,boxSizing:"border-box"}}>
   <div style={{width:"100%",height:"100%",background:"#eff6ff",borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:FONT,fontWeight:900,color:"#1d4ed8",textAlign:"center"}}>{screen}</div></div>
  <div style={{position:"absolute",left:-28*s,right:-28*s,bottom:-30*s,height:34*s,background:"#4b5563",borderRadius:"0 0 22px 22px"}}/>
 </div>;
const Caption:React.FC<{text:string}> =({text})=>
 <div style={{position:"absolute",left:28,right:28,bottom:34,background:"rgba(0,0,0,.72)",borderRadius:22,padding:"18px 22px",fontFamily:FONT,fontWeight:800,fontSize:35,lineHeight:1.22,color:"#fff",textAlign:"center",textShadow:"2px 2px 0 #000"}}>{text}</div>;
const Badge:React.FC<{speaker?:string}> =({speaker})=>
 <div style={{position:"absolute",top:28,left:28,right:28,display:"flex",justifyContent:"space-between",fontFamily:FONT,fontWeight:900}}>
  <div style={{background:"#dc2626",color:"#fff",fontSize:30,padding:"8px 18px",borderRadius:999,border:"3px solid #fff"}}>Sketsa #28</div>
  {speaker&&<div style={{background:"#111827",color:"#facc15",fontSize:30,padding:"8px 18px",borderRadius:999,border:"3px solid #fff"}}>{speaker}</div>}
 </div>;

const Scene:React.FC<{i:number;f:number}> =({i,f})=>{
 const local=f-STARTS[i];
 if(i===0){const inn=ease(local/30);return <AbsoluteFill><Room f={f} slow/><Laptop x={360} y={520} screen={<div style={{fontSize:54}}>LES<br/>ONLINE 💻</div>}/><div style={{opacity:inn}}><Budi x={190} y={880} s={1.05} f={f} look={1}/><Adik x={520} y={900} s={1.05} f={f}/><Emak x={610} y={360} s={.72} f={f}/></div><Badge/><Caption text={CAPTIONS[0]}/></AbsoluteFill>}
 if(i===1)return <AbsoluteFill><Room f={f}/><Laptop x={535} y={500} s={.78} screen={<div style={{fontSize:44}}>LES ONLINE</div>}/><Budi x={240} y={760} s={1.35} f={f} talk arm={-38}/><Adik x={560} y={900} s={.95} f={f}/><Badge speaker="BUDI"/><Caption text={CAPTIONS[1]}/></AbsoluteFill>;
 if(i===2)return <AbsoluteFill><Room f={f}/><Emak x={250} y={730} s={1.35} f={f} talk point/><Budi x={540} y={820} s={1.0} f={f} mood="shy"/><Badge speaker="EMAK"/><Caption text={CAPTIONS[2]}/></AbsoluteFill>;
 if(i===3){const jump=Math.abs(Math.sin(local/7))*36;return <AbsoluteFill><Room f={f} slow/><Laptop x={360} y={470} s={1.08} screen={<div style={{fontSize:76}}>7 × 6 = ?</div>}/><Adik x={180} y={920} s={1.0} f={f}/><div style={{transform:`translateY(${-jump}px)`}}><Budi x={520} y={880} s={1.15} f={f} mood="shock" arm={-72}/></div><div style={{position:"absolute",right:54,top:660,fontSize:92}}>❗</div><Badge/><Caption text={CAPTIONS[3]}/></AbsoluteFill>}
 if(i===4)return <AbsoluteFill><Room f={f}/><Laptop x={520} y={520} s={.85} screen={<div style={{fontSize:58}}>42 ✅</div>}/><Budi x={250} y={740} s={1.35} f={f} talk arm={local<90?-70:-15} mood={local<90?"happy":"shy"}/><Adik x={570} y={930} s={.9} f={f}/><Badge speaker="BUDI"/><Caption text={CAPTIONS[4]}/></AbsoluteFill>;
 if(i===5)return <AbsoluteFill><Room f={f}/><Emak x={230} y={720} s={1.3} f={f} talk point/><Budi x={520} y={800} s={1.0} f={f} mood="sweat"/><Adik x={560} y={1010} s={.82} f={f} phone/><Badge speaker="EMAK"/><Caption text={CAPTIONS[5]}/></AbsoluteFill>;
 const card=local>DURS[6]-62;
 return <AbsoluteFill><Room f={f} slow/>
  {!card?<>
   <Budi x={190} y={800} s={1.15} f={f} arm={-40}/>
   <div style={{position:"absolute",left:250,top:560,width:170,height:220,background:"#fff",border:"6px solid #dc2626",borderRadius:16,transform:"rotate(7deg)",fontFamily:FONT,textAlign:"center",color:"#dc2626",fontWeight:900}}><div style={{fontSize:34,marginTop:22}}>NILAI</div><div style={{fontSize:88}}>100</div></div>
   <Adik x={540} y={880} s={1.0} f={f} phone/>
   <Emak x={575} y={455} s={.92} f={f}/>
   <div style={{position:"absolute",top:210,left:0,right:0,textAlign:"center",fontSize:52,letterSpacing:16}}>🎉 ✨ 🎉</div>
  </>:<div style={{position:"absolute",inset:0,background:"linear-gradient(160deg,#1e3a8a,#7c3aed)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:FONT,color:"#fff",textAlign:"center",padding:50}}>
    <div style={{fontSize:44,fontWeight:800}}>Besok:</div><div style={{fontSize:76,fontWeight:900,lineHeight:1.1,marginTop:18}}>Emak Belanja Online</div><div style={{fontSize:80,marginTop:28}}>🛒📦</div></div>}
  <Badge/><Caption text={CAPTIONS[6]}/></AbsoluteFill>;
};
export const KomediLesOnline:React.FC=()=>{
 const f=useCurrentFrame();
 return <AbsoluteFill style={{background:"#fde68a",overflow:"hidden",fontFamily:FONT}}>
  {STARTS.map((st,i)=>{
   const end=st+DURS[i];
   let op=0;
   if(f>=st-13&&f<st)op=(f-(st-13))/13;
   else if(f>=st&&f<end)op=1;
   else if(f>=end&&f<end+13)op=1-(f-end)/13;
   if(i===0&&f<end)op=1;
   if(op<=0)return null;
   return <div key={i} style={{position:"absolute",inset:0,opacity:clamp(op)}}><Scene i={i} f={f}/></div>})}
 </AbsoluteFill>};
