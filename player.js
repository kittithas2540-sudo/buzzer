import { db, login, roomRef, byId, showError, formatRoom } from './shared.js';
import { ref, get, set, onValue, runTransaction } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';
const notice=byId('notice'),joinPane=byId('joinPane'),playPane=byId('playPane');
let uid='',code='',room=null,off=null,pending=false;
function info(text,state=''){notice.textContent=text;notice.className='status '+state;}
function message(title,hint){byId('playMessage').textContent=title;byId('playHint').textContent=hint;}
function render(){
 if(!room){message('ห้องปิดแล้ว','ติดต่อพิธีกร');byId('buzz').disabled=true;return;}
 const player=room.players?.[uid];
 byId('myScore').textContent='คะแนน '+(player?.score||0);
 byId('playRound').textContent='รอบที่ '+(room.round||0);
 const button=byId('buzz');
 const winner=room.winner,mine=winner===uid,blocked=!!room.blocked?.[uid];
 const active=room.status==='open'&&room.round>0&&!winner&&!blocked;
 button.disabled=!active||pending;
 button.textContent=pending?'⏳ กำลังตรวจสอบ…':active?'🔔 กดชิงสิทธิ์!':mine?'🏆 คุณกดได้ก่อน!':blocked?'❌ รอรอบถัดไป':'🔔 รอรอบถัดไป';
 if(mine){message('🏆 คุณได้สิทธิ์ตอบ!','ตอบคำถามพิธีกรได้เลย');info('คุณกดได้ก่อน!','win');}
 else if(winner){message('🏆 '+(room.players?.[winner]?.name||'มีผู้เล่น')+' ได้ตอบ','รอพิธีกรตัดสินผล');info('มีผู้กดได้สิทธิ์ก่อนแล้ว');}
 else if(blocked){message('รอคำถามถัดไป','คุณตอบผิดในรอบนี้');info('รอรอบใหม่');}
 else if(active){message('พร้อมแล้ว!','กดปุ่มด้านล่างให้เร็วที่สุด');info('🟢 เปิดรับคำตอบแล้ว','open');}
 else{message('เตรียมตัว…','พิธีกรกำลังเตรียมคำถาม');info('รอพิธีกรเปิดรับคำตอบ');}
}
function subscribe(){
 off?.();
 off=onValue(ref(db,roomRef(code)),snap=>{room=snap.val();render();},err=>info('อ่านข้อมูลห้องไม่ได้: '+err.message,'error'));
}
function enter(c){
 code=c;
 byId('playRoom').textContent=code;
 joinPane.classList.add('hide');
 playPane.classList.remove('hide');
 subscribe();
}
byId('joinForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(pending||!uid)return;
 const c=formatRoom(byId('room').value),name=byId('name').value.trim();
 if(c.length!==6||name.length<1||name.length>24){info('กรอกรหัสห้อง 6 หลัก และชื่อไม่เกิน 24 ตัวอักษร','error');return;}
 pending=true;byId('join').disabled=true;
 try{
  const roomSnap=await get(ref(db,roomRef(c)));
  if(!roomSnap.exists())throw Error('ไม่พบรหัสห้องนี้');
  const players=roomSnap.val().players||{};
  if(players[uid]){byId('myName').textContent=players[uid].name;enter(c);return;}
  await set(ref(db,roomRef(c)+'/players/'+uid),{name,score:0});
  byId('myName').textContent=name;enter(c);
 }catch(err){showError(notice,err);notice.className='status error';}
 finally{pending=false;byId('join').disabled=false;}
});
byId('buzz').addEventListener('click',async()=>{
 if(pending||!uid||!room||room.status!=='open'||room.winner||room.blocked?.[uid])return;
 pending=true;byId('buzz').disabled=true;
 try{
  const target=ref(db,roomRef(code)+'/winner');
  const result=await runTransaction(target,current=>current===null?uid:undefined,{applyLocally:false});
  if(!result.committed)info('มีผู้กดได้ก่อนแล้ว รอรอบถัดไป','win');
 }catch(e){showError(notice,e);notice.className='status error';}
 finally{pending=false;render();}
});
(async()=>{
 const q=new URLSearchParams(location.search).get('room');
 if(q)byId('room').value=formatRoom(q);
 try{const user=await login();uid=user.uid;byId('join').disabled=false;info('พร้อมเข้าร่วมเกม! กรอกรหัสห้องและชื่อ');}
 catch(e){showError(notice,e);notice.className='status error';}
})();