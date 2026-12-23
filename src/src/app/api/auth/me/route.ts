import {NextRequest,NextResponse} from 'next/server';
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
const clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
function key(secret:string){return createHash('sha256').update(secret).digest();}
function open(value:string,secret:string){const [iv,tag,data]=value.split('.');if(!iv||!tag||!data)throw new Error('invalid_session');const decipher=createDecipheriv('aes-256-gcm',key(secret),Buffer.from(iv,'base64url'));decipher.setAuthTag(Buffer.from(tag,'base64url'));return JSON.parse(Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8'));}
function seal(value:unknown,secret:string){const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key(secret),iv);const encrypted=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);return [iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),encrypted.toString('base64url')].join('.');}
export async function GET(req:NextRequest){
 const raw=req.cookies.get('umi_session')?.value,secret=process.env.SESSION_SECRET;
 if(!raw||!secret)return NextResponse.json({user:null},{status:401});
 try{
  let session=open(raw,secret);let refreshed=false;
  if(!session.accessToken||!session.refreshToken)throw new Error('invalid_session');
  if(Number(session.expiresAt)<Date.now()+60000){
   const refresh=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:process.env.DISCORD_CLIENT_SECRET||'',grant_type:'refresh_token',refresh_token:session.refreshToken}),cache:'no-store'});
   if(!refresh.ok)throw new Error('session_expired');
   const next=await refresh.json();session={accessToken:next.access_token,refreshToken:next.refresh_token||session.refreshToken,expiresAt:Date.now()+Number(next.expires_in||604800)*1000};refreshed=true;
  }
  const headers={Authorization:'Bearer '+session.accessToken};
  const [ur,gr]=await Promise.all([fetch('https://discord.com/api/users/@me',{headers,cache:'no-store'}),fetch('https://discord.com/api/users/@me/guilds',{headers,cache:'no-store'})]);
  if(!ur.ok)throw new Error('discord_user_fetch_failed');
  const rawUser=await ur.json(),rawGuilds=gr.ok?await gr.json():[];
  const botToken=process.env.DISCORD_BOT_TOKEN||'';
  const manageable=Array.isArray(rawGuilds)?rawGuilds.filter((g:any)=>g.owner===true||(BigInt(g.permissions||'0')&8n)===8n):[];
  const botGuilds=botToken?await Promise.all(manageable.map(async(g:any)=>{
   try{const check=await fetch('https://discord.com/api/v10/guilds/'+g.id,{headers:{Authorization:'Bot '+botToken},cache:'no-store'});return check.ok?g:null}catch{return null}
  })): [];
  const user={id:rawUser.id,username:rawUser.username,global_name:rawUser.global_name||rawUser.username,avatar:rawUser.avatar,email:rawUser.email||null,verified:rawUser.verified===true,guilds:botGuilds.filter(Boolean).map((g:any)=>({id:g.id,name:g.name,icon:g.icon,owner:g.owner===true,permissions:String(g.permissions||'0'),isOwner:g.owner===true,isAdmin:(BigInt(g.permissions||'0')&8n)===8n}))};
  const out=NextResponse.json({user},{headers:{'Cache-Control':'no-store, private'}});
  if(refreshed)out.cookies.set('umi_session',seal(session,secret),{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:604800});
  return out;
 }catch(error){console.error('session_read_failed',error instanceof Error?error.message:'unknown');const out=NextResponse.json({user:null},{status:401});out.cookies.delete('umi_session');return out;}
}
