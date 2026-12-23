import {NextRequest,NextResponse} from 'next/server';
import {createDecipheriv,createHash} from 'node:crypto';
function open(value:string,secret:string){const [iv,tag,data]=value.split('.');if(!iv||!tag||!data)throw new Error('invalid_session');const decipher=createDecipheriv('aes-256-gcm',createHash('sha256').update(secret).digest(),Buffer.from(iv,'base64url'));decipher.setAuthTag(Buffer.from(tag,'base64url'));return JSON.parse(Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8'));}
export async function GET(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params,raw=req.cookies.get('umi_session')?.value,secret=process.env.SESSION_SECRET;
 if(!raw||!secret)return NextResponse.json({error:'unauthorized'},{status:401});
 try{
  const session=open(raw,secret);if(!session.accessToken)throw new Error('invalid_session');
  const response=await fetch('https://discord.com/api/users/@me/guilds',{headers:{Authorization:'Bearer '+session.accessToken},cache:'no-store'});
  if(!response.ok)return NextResponse.json({error:'discord_unavailable'},{status:502});
  const guilds=await response.json(),guild=guilds.find((g:any)=>g.id===id);
  if(!guild)return NextResponse.json({error:'not_a_member'},{status:403});
  const permissions=BigInt(guild.permissions||'0'),isOwner=guild.owner===true,isAdmin=(permissions&8n)===8n;
  return NextResponse.json({server:{id:guild.id,name:guild.name,icon:guild.icon,owner:isOwner,isAdmin,canManage:isOwner||isAdmin,permissions:String(guild.permissions||'0')}},{headers:{'Cache-Control':'no-store, private'}});
 }catch(e){console.error('server_access_check_failed',e instanceof Error?e.message:'unknown');return NextResponse.json({error:'invalid_session'},{status:401});}
}
