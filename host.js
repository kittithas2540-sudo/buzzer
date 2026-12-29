import { db, login, roomRef, byId, showError, fileCsv } from './shared.js';
import { ref, get, set, remove, onValue } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';
const ui={notice:byId('notice'),roomCode:byId('roomCode'),roomDesc:byId('roomDesc'),round:byId('round'),count:byId('count'),title:byId('stageTitle'),detail:byId('stageDetail'),players:byId('players'),qr:byId('qr'),joinLink:byId('joinLink')};
const btn=id=>byId(id);
let uid='',code='',room=null,off=null,pending=false,qrRetry=null;
function info(msg,type=''){ui.notice.textContent=msg;ui.notice.className='status '+type;}
function code6(){const x=new Uint32Array(1);crypto.getRandomValues(x);return String(100000+(x[0]%900000));}
function joinURL(){return new URL('player.html?room='+code,location.href).href;}
function qrRender(){
 if(!code)return;
 ui.qr.replaceChildren();
 const url=joinURL();
 ui.joinLink.textContent=url;ui.joinLink.href=url;
 if(typeof window.QRCode==='function'){
   new window.QRCode(ui.qr,{text:url,width:184,height:184,colorDark:'#6b4761',colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M});
   return;
 }
 const s=document.createElement('span');s.className='small';s.textContent='หาก QR Code ไม่แสดง ให้ใช้ลิงก์ด้านล่าง';ui.qr.append(s);
 if(!qrRetry)qrRetry=setTimeout(()=>{qrRetry=null;if(typeof window.QRCode==='function')qrRender();},1300);
}
function buttons(){
 const has=!!room,hasWinner=!!room?.winner,isOpen=room?.status==='open';
 btn('newRoom').disabled=pending||!uid;
 btn('copyLink').disabled=!code;
 btn('open').disabled=pending||!has||isOpen||hasWinner;
 btn('close').disabled=pending||!has||!isOpen;
 btn('next').disabled=pending||!has;
 btn('correct').disabled=pending||!hasWinner||room?.result==='correct';
 btn('wrong').disabled=pending||!hasWinner||room?.result==='correct';
 btn('export').disabled=!has||!Object.keys(room?.players||{}).length;
 btn('clearScore').disabled=pending||!Object.keys(room?.players||{}).length;
}
function render(){
 ui.roomCode.textContent=code||'------';
 ui.roomDesc.textContent=code?'ส่งรหัสนี้ให้ผู้เล่น':'กดสร้างห้องเพื่อเริ่ม';
 ui.round.textContent='รอบที่ '+(room?.round||0);
 const users=Object.entries(room?.players||{});
 ui.count.textContent='ผู้เล่น '+users.length+' คน';
 const winner=room?.winner&&room.players?.[room.winner];
 if(!room){
  ui.title.textContent='พร้อมเริ่มหรือยัง?';
  ui.detail.textContent='สร้างห้อง แล้วรอผู้เล่นสแกน QR Code';
  info('กดสร้างห้องเพื่อเริ่มเกม');
 }else if(winner){
  ui.title.textContent='🏆 '+winner.name;
  ui.detail.textContent=room.result==='correct'?'ตอบถูกแล้ว! กดคำถามถัดไป':'กดตอบถูกหรือตอบผิด เพื่อดำเนินเกม';
  info(room.result==='correct'?'✅ บันทึกคะแนนแล้ว':'มีผู้ชิงสิทธิ์สำเร็จแล้ว!','win');
 }else if(room.status==='open'){
  ui.title.textContent='🟢 เปิดรับคำตอบ!';
  ui.detail.textContent='ผู้เล่นสามารถกดปุ่มชิงสิทธิ์ได้แล้ว';info('กำลังเปิดรับการกดชิงสิทธิ์','open');
 }else{
  ui.title.textContent='⏳ รอพิธีกรเปิดรอบ';
  ui.detail.textContent='อ่านคำถาม แล้วกด “เปิดให้กด”';info('ปิดรับคำตอบอยู่');
 }
 ui.players.replaceChildren();
 const sorted=users.sort((a,b)=>(b[1].score||0)-(a[1].score||0)||a[1].name.localeCompare(b[1].name,'th'));
 if(!sorted.length){const li=document.createElement('li');li.textContent='ยังไม่มีผู้เล่น';ui.players.append(li);}
 sorted.forEach(([id,p],idx)=>{
  const li=document.createElement('li');
  const left=document.createElement('strong');left.textContent=(idx===0?'🥇':idx===1?'🥈':idx===2?'🥉':'🎈')+' '+p.name;
  const tools=document.createElement('span');tools.className='scorebuttons';
  const minus=document.createElement('button');minus.textContent='−';minus.className='secondary';minus.title='ลดคะแนน 10';minus.disabled=pending;minus.addEventListener('click',()=>adjust(id,-10));
  const score=document.createElement('span');score.className='score';score.textContent=String(p.score||0);
  const plus=document.createElement('button');plus.textContent='+';plus.className='mint';plus.title='เพิ่มคะแนน 10';plus.disabled=pending;plus.addEventListener('click',()=>adjust(id,10));
  tools.append(minus,score,plus);li.append(left,tools);ui.players.append(li);
 });
 buttons();
}
function subscribe(c){
 off?.();code=c;room=null;ui.joinLink.textContent='—';ui.joinLink.removeAttribute('href');qrRender();
 off=onValue(ref(db,roomRef(code)),snap=>{
  room=snap.val();
  if(!room||room.hostUid!==uid){room=null;render();info('ไม่พบห้อง หรือบัญชีนี้ไม่มีสิทธิ์พิธีกร','error');return;}
  render();
 },err=>info('เชื่อมต่อห้องไม่สำเร็จ: '+err.message,'error'));
}
async function task(fn){
 if(pending)return;
 pending=true;buttons();
 try{await fn();}
 catch(e){showError(ui.notice,e);ui.notice.className='status error';}
 finally{pending=false;buttons();}
}
async function makeRoom(){
 await task(async()=>{
  for(let i=0;i<8;i++){
   const c=code6();
   try{
    await set(ref(db,roomRef(c)),{hostUid:uid,status:'closed',round:0,createdAt:Date.now()});
    localStorage.setItem('buzzer2027_host',c);subscribe(c);return;
   }catch(e){
    if(e.code==='PERMISSION_DENIED'||e.code==='permission-denied'){
     const snap=await get(ref(db,roomRef(c)));
     if(snap.exists())continue;
    }
    throw e;
   }
  }
  throw Error('ไม่สามารถสร้างรหัสห้องที่ว่างได้ ลองใหม่อีกครั้ง');
 });
}
async function hostSet(path,value){await set(ref(db,roomRef(code)+'/'+path),value);}
async function adjust(id,step){
 await task(async()=>{
  const current=room?.players?.[id]?.score||0;
  await hostSet('players/'+id+'/score',Math.max(0,Math.min(100000,current+step)));
 });
}
btn('newRoom').addEventListener('click',()=>{
 if(code&&!confirm('สร้างห้องใหม่? ห้องเดิมจะยังอยู่ แต่ต้องใช้รหัสเดิมเพื่อกลับไป'))return;
 makeRoom();
});
btn('open').addEventListener('click',()=>task(async()=>{
 if(!room?.round)await hostSet('round',1);
 await hostSet('status','open');
}));
btn('close').addEventListener('click',()=>task(()=>hostSet('status','closed')));
btn('next').addEventListener('click',()=>task(async()=>{
 await hostSet('status','closed');
 await remove(ref(db,roomRef(code)+'/winner'));
 await remove(ref(db,roomRef(code)+'/blocked'));
 await remove(ref(db,roomRef(code)+'/result'));
 await hostSet('round',(room?.round||0)+1);
 await hostSet('status','open');
}));
btn('correct').addEventListener('click',()=>task(async()=>{
 const w=room?.winner;
 if(!w||!room.players?.[w]||room.result==='correct')return;
 await hostSet('status','closed');
 await hostSet('result','correct');
 await hostSet('players/'+w+'/score',Math.min(100000,(room.players[w].score||0)+10));
}));
btn('wrong').addEventListener('click',()=>task(async()=>{
 const w=room?.winner;
 if(!w||room.result==='correct')return;
 await hostSet('status','closed');
 await hostSet('blocked/'+w,true);
 await remove(ref(db,roomRef(code)+'/winner'));
 await hostSet('status','open');
}));
btn('clearScore').addEventListener('click',()=>{
 if(!confirm('ยืนยันล้างคะแนนผู้เล่นทุกคน?'))return;
 task(async()=>{
  await hostSet('status','closed');
  for(const id of Object.keys(room?.players||{}))await hostSet('players/'+id+'/score',0);
 });
});
btn('export').addEventListener('click',()=>{
 const users=Object.values(room?.players||{}).sort((a,b)=>b.score-a.score);
 fileCsv('buzzer-2027-'+code+'.csv',[['อันดับ','ชื่อผู้เล่น','คะแนน','รหัสห้อง'],...users.map((p,i)=>[i+1,p.name,p.score||0,code])]);
});
btn('copyLink').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(joinURL());info('คัดลอกลิงก์เข้าร่วมเรียบร้อย','open');}
 catch{prompt('คัดลอกลิงก์นี้',joinURL());}
});
btn('present').addEventListener('click',()=>{
 document.body.classList.toggle('mode-present');
 btn('present').textContent=document.body.classList.contains('mode-present')?'↩️ กลับหน้าควบคุม':'📽️ โหมดฉายจอ';
});
btn('fullscreen').addEventListener('click',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
 catch(e){info('เบราว์เซอร์ไม่อนุญาตให้เปิดเต็มจอ','error');}
});
(async()=>{
 try{
  const user=await login();uid=user.uid;
  const old=localStorage.getItem('buzzer2027_host');
  if(old&&/^\d{6}$/.test(old)){
   const snap=await get(ref(db,roomRef(old)));
   if(snap.exists()&&snap.val().hostUid===uid){subscribe(old);return;}
  }
  info('พร้อมใช้งาน! กดสร้างห้องใหม่');buttons();
 }catch(e){showError(ui.notice,e);ui.notice.className='status error';}
})();