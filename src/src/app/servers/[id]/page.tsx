'use client';
import {useEffect,useState} from 'react';
import {useParams,useRouter} from 'next/navigation';
import {ArrowLeft,Compass,ShieldCheck,Server,Settings,AlertCircle} from 'lucide-react';
type Data={id:string;name:string;icon:string|null;owner:boolean;isAdmin:boolean;canManage:boolean};
export default function ExploreServer(){
 const params=useParams<{id:string}>(),router=useRouter(),[server,setServer]=useState<Data|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{fetch('/api/servers/'+params.id,{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'โหลดข้อมูลเซิร์ฟเวอร์ไม่สำเร็จ');setServer(d.server)}).catch(e=>setError(e.message||'เกิดข้อผิดพลาด')).finally(()=>setLoading(false))},[params.id]);
 return <main className="serverpage"><header className="serverpagebar"><button onClick={()=>router.push('/')}><ArrowLeft size={17}/> กลับหน้าหลัก</button><span>ASANAGI UMI / SERVER EXPLORER</span></header>{loading?<div className="serverloading">กำลังโหลดข้อมูลเซิร์ฟเวอร์…</div>:error?<div className="servererror"><AlertCircle/>{error}</div>:server&&<section className="serverhero"><div className="serverheroicon">{server.icon?<img src={'https://cdn.discordapp.com/icons/'+server.id+'/'+server.icon+'.png?size=256'}/>:server.name.slice(0,1)}</div><small>SERVER EXPLORER</small><h1>{server.name}</h1><p>สำรวจข้อมูลเซิร์ฟเวอร์ที่บัญชี Discord ของคุณเข้าร่วม</p><div className="serverdetail"><span>SERVER ID</span><b>{server.id}</b><span>สิทธิ์ของคุณ</span><b>{server.owner?'เจ้าของเซิร์ฟเวอร์':server.isAdmin?'ผู้ดูแลเซิร์ฟเวอร์':'สมาชิก'}</b></div><button className="serverprimary" disabled={!server.canManage} onClick={()=>router.push('/servers/'+server.id+'/manage')}><Settings size={17}/> จัดการเซิร์ฟเวอร์</button>{!server.canManage&&<p className="serverhint">บัญชีนี้ไม่มีสิทธิ์ Administrator หรือไม่ได้เป็นเจ้าของเซิร์ฟเวอร์</p>}</section>}</main>;
}
