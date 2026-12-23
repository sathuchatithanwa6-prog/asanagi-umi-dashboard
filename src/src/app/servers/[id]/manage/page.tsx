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
 useEffect(()=>{let live=true;fetch('/api/servers/'+params.id,{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'ไม่มีสิทธิ์เข้าถึงเซิร์ฟเวอร์');if(!d.server?.canManage)throw new Error('บัญชีนี้ไม่มีสิทธิ์จัดการเซิร์ฟเวอร์');if(live)setServer(d.server)}).catch(e=>{if(live)setError(e.message||'เกิดข้อผิดพลาด')}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[params.id]);
 useEffect(()=>{let live=true;fetch('/api/servers/'+params.id+'/bot',{cache:'no-store'}).then(async r=>({ok:r.ok,data:await r.json()})).then(({data})=>{if(live)setBot(data)}).catch(()=>{if(live)setBot({configured:true,connected:false,error:'connection_check_failed'})}).finally(()=>{if(live)setBotLoading(false)});return()=>{live=false}},[params.id]);
 const connected=bot?.connected===true;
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
     {active==='overview'?<>
      <section className="control-serverhero"><div className="control-serveridentity"><div className="control-servericon">{server.icon?<img src={'https://cdn.discordapp.com/icons/'+server.id+'/'+server.icon+'.png?size=256'}/>:server.name.slice(0,1)}</div><div><span>SELECTED SERVER</span><h2>{server.name}</h2><p>ID: {server.id}</p></div></div><div className={'control-botstatus '+(connected?'is-connected':'is-pending')}><span className="status-dot"/><div><small>BOT CONNECTION</small><b>{botLabel}</b></div>{connected?<Wifi/>:<WifiOff/>}</div></section>
      <div className="control-statgrid"><article><span>SERVER ACCESS</span><b><CheckCircle2/>Verified</b><small>ตรวจสอบสิทธิ์ผ่าน Discord แล้ว</small></article><article><span>BOT STATUS</span><b className={connected?'green-text':'amber-text'}>{botLoading?'Checking':connected?'Connected':'Not connected'}</b><small>{bot?.configured?'ตรวจสอบผ่าน Discord API':'รอการตั้งค่า Bot Token ใน Vercel'}</small></article><article><span>CONTROL MODULES</span><b>04</b><small>{connected?'พร้อมเปิดใช้งาน':'รอเชื่อมต่อบอทเพื่อเปิดใช้'}</small></article></div>
      <section className="control-sectionhead"><div><span>MANAGEMENT MODULES</span><h2>เครื่องมือจัดการ</h2><p>เลือกหมวดหมู่เพื่อเริ่มตั้งค่าเซิร์ฟเวอร์</p></div><span className="module-count">04 MODULES</span></section>
      <div className="control-modulegrid">{modules.map(m=><button key={m.id} className="control-module" disabled={!connected} onClick={()=>setActive(m.id)}><div className="module-icon"><m.icon/></div><div className="module-copy"><small>{m.tag}</small><b>{m.title}</b><p>{m.desc}</p></div><div className="module-end">{connected?<ChevronRight/>:<Lock/>}</div></button>)}</div>
      {!connected&&<section className="control-connectnotice"><div className="notice-icon"><Bot/></div><div><b>เชื่อมต่อบอทเพื่อเปิดใช้งานเครื่องมือ</b><p>{bot?.error==='bot_not_in_server'?'เชิญบอท Asanagi Umi เข้าสู่เซิร์ฟเวอร์นี้ก่อน':'เพิ่ม DISCORD_BOT_TOKEN ใน Vercel Environment Variables และ Deploy ใหม่เพื่อให้แดชบอร์ดเชื่อมต่อบอทจริง'}</p></div><button onClick={()=>setBotLoading(true)}><RefreshCw/>ตรวจสอบอีกครั้ง</button></section>}
     </>:<section className="control-lockedpage"><div className="locked-icon"><Lock/></div><span>MODULE LOCKED</span><h2>{modules.find(m=>m.id===active)?.title}</h2><p>หมวดหมู่นี้จะเปิดใช้งานเมื่อ Asanagi Umi เชื่อมต่อกับเซิร์ฟเวอร์สำเร็จ</p><button onClick={()=>setActive('overview')}>กลับไปภาพรวม</button></section>}
     <footer className="control-footer"><span>ASANAGI UMI CONTROL CENTER</span><span>SECURE SERVER SESSION · {server.id}</span></footer>
    </div>
   </>}
  </section>
 </main>;
}
