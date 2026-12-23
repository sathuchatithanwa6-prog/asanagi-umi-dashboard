'use client';
import {useEffect,useState} from 'react';
import {useParams,useRouter} from 'next/navigation';
import {ArrowLeft,LayoutDashboard,SlidersHorizontal,ShieldCheck,Users,Bell,Activity,Lock,CheckCircle2,AlertCircle,RefreshCw,ExternalLink,Server,ChevronRight,Bot,Wifi,WifiOff} from 'lucide-react';

type Data={id:string;name:string;icon:string|null;owner:boolean;isAdmin:boolean;canManage:boolean};
type BotStatus={configured:boolean;connected:boolean;bot?:{id:string;username:string;avatar:string|null};error?:string};

const modules=[
 {id:'general',title:'ตั้งค่าทั่วไป',desc:'จัดการค่าพื้นฐานและข้อมูลเซิร์ฟเวอร์',icon:SlidersHorizontal,tag:'GENERAL'},
 {id:'security',title:'ความปลอดภัย',desc:'ระบบป้องกัน การตรวจสอบ และ Auto Moderation',icon:ShieldCheck,tag:'SECURITY'},
 {id:'members',title:'สมาชิกและบทบาท',desc:'ตรวจสอบสมาชิกและจัดการสิทธิ์ภายในเซิร์ฟเวอร์',icon:Users,tag:'MEMBERS'},
 {id:'welcome',title:'ต้อนรับและแจ้งเตือน',desc:'ตั้งค่าข้อความต้อนรับและการแจ้งเตือน',icon:Bell,tag:'AUTOMATION'}
];

export default function ManageServer(){
 const params=useParams<{id:string}>(),router=useRouter();
 const [server,setServer]=useState<Data|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const [bot,setBot]=useState<BotStatus|null>(null),[botLoading,setBotLoading]=useState(true),[active,setActive]=useState('overview');
 const [settings,setSettings]=useState<any>(null),[settingsLoading,setSettingsLoading]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState('');
 const [draft,setDraft]=useState<any>({});
 const connected=bot?.connected===true;
 useEffect(()=>{if(!connected||active==='overview')return;let live=true;setSettingsLoading(true);setNotice('');fetch('/api/servers/'+params.id+'/settings',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'โหลดข้อมูลไม่สำเร็จ');if(live){setSettings(d);setDraft(d.guild||{});}}).catch(e=>{if(live)setNotice(e.message||'โหลดข้อมูลไม่สำเร็จ')}).finally(()=>{if(live)setSettingsLoading(false)});return()=>{live=false}},[active,connected,params.id]);
 const saveSettings=async()=>{setSaving(true);setNotice('');try{const r=await fetch('/api/servers/'+params.id+'/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});const d=await r.json();if(!r.ok)throw new Error(d.error||'บันทึกไม่สำเร็จ');setSettings((s:any)=>({...s,guild:d.guild}));setDraft((v:any)=>({...v,...d.guild}));setNotice('บันทึกการตั้งค่าไปยัง Discord แล้ว')}catch(e){setNotice(e instanceof Error?e.message:'บันทึกไม่สำเร็จ')}finally{setSaving(false)}};
 const setField=(key:string,value:any)=>setDraft((s:any)=>({...s,[key]:value}));

 useEffect(()=>{let live=true;fetch('/api/servers/'+params.id,{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'ไม่มีสิทธิ์เข้าถึงเซิร์ฟเวอร์');if(!d.server?.canManage)throw new Error('บัญชีนี้ไม่มีสิทธิ์จัดการเซิร์ฟเวอร์');if(live)setServer(d.server)}).catch(e=>{if(live)setError(e.message||'เกิดข้อผิดพลาด')}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[params.id]);
 useEffect(()=>{let live=true;fetch('/api/servers/'+params.id+'/bot',{cache:'no-store'}).then(async r=>({ok:r.ok,data:await r.json()})).then(({data})=>{if(live)setBot(data)}).catch(()=>{if(live)setBot({configured:true,connected:false,error:'connection_check_failed'})}).finally(()=>{if(live)setBotLoading(false)});return()=>{live=false}},[params.id]);
 const role=server?.owner?'เจ้าของเซิร์ฟเวอร์':'ผู้ดูแลเซิร์ฟเวอร์';
 const botLabel=botLoading?'กำลังตรวจสอบ':!bot?.configured?'ยังไม่ได้ตั้งค่า Token':connected?(bot.bot?.username||'Asanagi Umi'):(bot?.error==='bot_not_in_server'?'บอทยังไม่ได้อยู่ในเซิร์ฟเวอร์':'ยังไม่เชื่อมต่อ');
 return <main className="control-shell">
  <aside className="control-sidebar">
   <button className="control-brand" onClick={()=>router.push('/')}><span className="control-brandmark">朝</span><span>ASANAGI UMI<small>BOT CONTROL</small></span></button>
   <div className="control-workspace"><span>WORKSPACE</span><div className="workspace-server">{server?.icon?<img src={'https://cdn.discordapp.com/icons/'+server.id+'/'+server.icon+'.png?size=96'}/>:<Server size={17}/>}<b>{server?.name||'กำลังโหลด…'}</b></div></div>
   <span className="control-navlabel">DASHBOARD</span>
   <button className={'control-nav '+(active==='overview'?'active':'')} onClick={()=>setActive('overview')}><LayoutDashboard/>ภาพรวม</button>
   <span className="control-navlabel">CONFIGURATION</span>
   {modules.map(m=><button key={m.id} className={'control-nav '+(active===m.id?'active':'')} onClick={()=>setActive(m.id)} disabled={!connected}><m.icon/>{m.title}{!connected&&<Lock className="nav-lock"/>}</button>)}
   <div className="control-sidebar-bottom"><div className="sidebar-online"><span/>Dashboard online</div><button onClick={()=>router.push('/')}><ArrowLeft/>กลับหน้ารวมเซิร์ฟเวอร์</button></div>
  </aside>
  <section className="control-main">
   <header className="control-topbar"><div><span>ASANAGI UMI</span><ChevronRight/><b>{server?.name||'SERVER CONTROL'}</b></div><button onClick={()=>router.push('/')}><ExternalLink/>ออกจากแดชบอร์ด</button></header>
   {loading?<div className="control-state">กำลังตรวจสอบสิทธิ์และเตรียมแดชบอร์ด…</div>:error?<div className="control-state control-error"><AlertCircle/>{error}<button onClick={()=>router.push('/')}>กลับหน้าหลัก</button></div>:server&&<>
    <div className="control-content">
     <div className="control-pageheading"><div><span>SERVER MANAGEMENT / {active==='overview'?'OVERVIEW':active.toUpperCase()}</span><h1>{active==='overview'?'ภาพรวมเซิร์ฟเวอร์':modules.find(m=>m.id===active)?.title}</h1><p>จัดการการทำงานของ Asanagi Umi ภายในเซิร์ฟเวอร์นี้</p></div><div className="control-role"><ShieldCheck/>{role}</div></div>
     {active==='overview' && <>
      <section className="control-serverhero"><div className="control-serveridentity"><div className="control-servericon">{server.icon?<img src={'https://cdn.discordapp.com/icons/'+server.id+'/'+server.icon+'.png?size=256'}/>:server.name.slice(0,1)}</div><div><span>SELECTED SERVER</span><h2>{server.name}</h2><p>ID: {server.id}</p></div></div><div className={'control-botstatus '+(connected?'is-connected':'is-pending')}><span className="status-dot"/><div><small>BOT CONNECTION</small><b>{botLabel}</b></div>{connected?<Wifi/>:<WifiOff/>}</div></section>
      <div className="control-statgrid"><article><span>SERVER ACCESS</span><b><CheckCircle2/>Verified</b><small>ตรวจสอบสิทธิ์ผ่าน Discord แล้ว</small></article><article><span>BOT STATUS</span><b className={connected?'green-text':'amber-text'}>{botLoading?'Checking':connected?'Connected':'Not connected'}</b><small>{bot?.configured?'ตรวจสอบผ่าน Discord API':'รอการตั้งค่า Bot Token ใน Vercel'}</small></article><article><span>CONTROL MODULES</span><b>04</b><small>{connected?'พร้อมเปิดใช้งาน':'รอเชื่อมต่อบอทเพื่อเปิดใช้'}</small></article></div>
      <section className="control-sectionhead"><div><span>MANAGEMENT MODULES</span><h2>เครื่องมือจัดการ</h2><p>เลือกหมวดหมู่เพื่อเริ่มตั้งค่าเซิร์ฟเวอร์</p></div><span className="module-count">04 MODULES</span></section>
      <div className="control-modulegrid">{modules.map(m=><button key={m.id} className="control-module" disabled={!connected} onClick={()=>setActive(m.id)}><div className="module-icon"><m.icon/></div><div className="module-copy"><small>{m.tag}</small><b>{m.title}</b><p>{m.desc}</p></div><div className="module-end">{connected?<ChevronRight/>:<Lock/>}</div></button>)}</div>
      {!connected&&<section className="control-connectnotice"><div className="notice-icon"><Bot/></div><div><b>เชื่อมต่อบอทเพื่อเปิดใช้งานเครื่องมือ</b><p>{bot?.error==='bot_not_in_server'?'เชิญบอท Asanagi Umi เข้าสู่เซิร์ฟเวอร์นี้ก่อน':'เพิ่ม DISCORD_BOT_TOKEN ใน Vercel Environment Variables และ Deploy ใหม่เพื่อให้แดชบอร์ดเชื่อมต่อบอทจริง'}</p></div><button onClick={()=>location.reload()}><RefreshCw/>ตรวจสอบอีกครั้ง</button></section>}
     </>}{active!=='overview' ? (<section className="control-settings-live">
      {settingsLoading?<div className="control-state">กำลังโหลดข้อมูลจาก Discord…</div>:!settings?<div className="control-connectnotice"><div><b>โหลดข้อมูลไม่สำเร็จ</b><p>{notice||"ตรวจสอบสิทธิ์ของบอทและลองใหม่"}</p></div><button onClick={()=>setActive(active)}>ลองอีกครั้ง</button></div>:<div>
       {active==="general"&&<div className="live-settings-grid">
        <article className="live-settings-card"><span>SERVER PROFILE</span><label>ชื่อเซิร์ฟเวอร์</label><input value={draft.name||""} maxLength={100} onChange={e=>setField("name",e.target.value)}/><label>คำอธิบาย</label><textarea value={draft.description||""} maxLength={120} onChange={e=>setField("description",e.target.value)}/></article>
        <article className="live-settings-card"><span>SAFETY & PRIVACY</span><label>ระดับการยืนยันตัวตน</label><select value={draft.verification_level??0} onChange={e=>setField("verification_level",Number(e.target.value))}>{["ไม่มี","ต่ำ","ปานกลาง","สูง","สูงสุด"].map((v,i)=><option value={i} key={i}>{v}</option>)}</select><label>ตัวกรองเนื้อหาไม่เหมาะสม</label><select value={draft.explicit_content_filter??0} onChange={e=>setField("explicit_content_filter",Number(e.target.value))}><option value={0}>ไม่กรอง</option><option value={1}>สมาชิกที่ไม่มีบทบาท</option><option value={2}>สมาชิกทุกคน</option></select><label>การแจ้งเตือนเริ่มต้น</label><select value={draft.default_message_notifications??0} onChange={e=>setField("default_message_notifications",Number(e.target.value))}><option value={0}>ทุกข้อความ</option><option value={1}>เฉพาะการกล่าวถึง</option></select></article>
        <article className="live-settings-card"><span>SERVER CHANNELS</span>{[["system_channel_id","ห้องข้อความระบบ"],["rules_channel_id","ห้องกฎเซิร์ฟเวอร์"],["public_updates_channel_id","ห้องประกาศ"],["afk_channel_id","ห้องไม่อยู่"]].map(([key,label])=><div key={key}><label>{label}</label><select value={draft[key]||""} onChange={e=>setField(key,e.target.value||null)}><option value="">ไม่กำหนด</option>{(settings.channels||[]).map((c:any)=><option key={c.id} value={c.id}># {c.name}</option>)}</select></div>)}</article>
        <article className="live-settings-card"><span>VOICE & LOCALE</span><label>เวลา AFK</label><select value={draft.afk_timeout??300} onChange={e=>setField("afk_timeout",Number(e.target.value))}><option value={60}>1 นาที</option><option value={300}>5 นาที</option><option value={900}>15 นาที</option><option value={1800}>30 นาที</option><option value={3600}>1 ชั่วโมง</option></select><label>ภาษาเซิร์ฟเวอร์</label><input value={draft.preferred_locale||"th"} onChange={e=>setField("preferred_locale",e.target.value)}/></article>
        <div className="live-settings-actions"><button disabled={saving} onClick={saveSettings}>{saving?"กำลังบันทึก…":"บันทึกการตั้งค่าเซิร์ฟเวอร์"}</button></div>
       </div>}
       {active==="security"&&<div className="live-settings-card"><span>DISCORD AUTO MODERATION</span><h2>กฎ AutoMod ของเซิร์ฟเวอร์</h2><p>ข้อมูลนี้ดึงจาก Discord โดยตรง</p>{(settings.automod||[]).length===0?<p>ยังไม่มีกฎ AutoMod ในเซิร์ฟเวอร์นี้</p>:(settings.automod||[]).map((r:any)=><div className="live-list-row" key={r.id}><div><b>{r.name}</b><small>Rule ID: {r.id}</small></div><strong className={r.enabled?"green-text":"amber-text"}>{r.enabled?"เปิดใช้งาน":"ปิดใช้งาน"}</strong></div>)}</div>}
       {active==="members"&&<div className="live-settings-card"><span>SERVER ROLES</span><h2>บทบาทในเซิร์ฟเวอร์</h2><p>รายการบทบาทจาก Discord</p>{(settings.roles||[]).sort((a:any,b:any)=>b.position-a.position).map((r:any)=><div className="live-list-row" key={r.id}><div><b>{r.name}</b><small>{r.managed?"บทบาทที่จัดการโดยแอป":"บทบาทเซิร์ฟเวอร์"} · {r.id}</small></div><strong>ตำแหน่ง {r.position}</strong></div>)}</div>}
       {active==="welcome"&&<div className="live-settings-grid"><article className="live-settings-card"><span>NOTIFICATION CHANNEL</span><h2>ช่องทางแจ้งเตือน</h2><p>เลือกห้องประกาศอัปเดตของเซิร์ฟเวอร์ ระบบจะบันทึกค่าลง Discord โดยตรง</p><label>ห้องแจ้งเตือนและประกาศ</label><select value={draft.public_updates_channel_id||""} onChange={e=>setField("public_updates_channel_id",e.target.value||null)}><option value="">ไม่กำหนด</option>{(settings.channels||[]).filter((c:any)=>c.type===0||c.type===5).map((c:any)=><option key={c.id} value={c.id}># {c.name}</option>)}</select><label>ห้องข้อความระบบ</label><select value={draft.system_channel_id||""} onChange={e=>setField("system_channel_id",e.target.value||null)}><option value="">ไม่กำหนด</option>{(settings.channels||[]).filter((c:any)=>c.type===0).map((c:any)=><option key={c.id} value={c.id}># {c.name}</option>)}</select><div className="live-settings-actions"><button disabled={saving} onClick={saveSettings}>{saving?"กำลังบันทึก…":"บันทึกการตั้งค่า"}</button></div></article><article className="live-settings-card"><span>DISCORD STATUS</span><h2>สถานะการบันทึก</h2><p>เมื่อกดบันทึก ระบบจะส่งค่าผ่านบอทไปยัง Discord และแสดงผลสำเร็จหรือข้อผิดพลาดที่นี่</p>{notice&&<div className="live-settings-notice">{notice}</div>}</article></div>}
       {notice&&<div className="live-settings-notice">{notice}</div>}
      </div>
     </section>) : null}
     <div className="control-footer"><span>ASANAGI UMI CONTROL CENTER</span><span>SECURE SERVER SESSION · {server.id}</span></div>
    </div>
   </>}
  </section>
 </main>;
}
