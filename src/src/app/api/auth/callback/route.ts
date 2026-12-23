import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
function sign(v:string){return createHmac('sha256',process.env.SESSION_SECRET||'').update(v).digest('base64url');}
const fail=(req:NextRequest,e:string)=>{const r=NextResponse.redirect(new URL('/?auth_error='+e,req.url));r.cookies.delete('umi_oauth_state');return r;};
export async function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('code'),state=req.nextUrl.searchParams.get('state'),saved=req.cookies.get('umi_oauth_state')?.value;
 const secret=process.env.DISCORD_CLIENT_SECRET,sessionSecret=process.env.SESSION_SECRET,clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
 if(!secret||!sessionSecret)return fail(req,'missing_config');
 if(!code||!state||!saved||state.length!==saved.length||!timingSafeEqual(Buffer.from(state),Buffer.from(saved)))return fail(req,'invalid_state');
 try{
 const redirectUri=new URL('/api/auth/callback',req.url).origin+'/api/auth/callback';
 const tr=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:secret,grant_type:'authorization_code',code,redirect_uri:redirectUri}),cache:'no-store'});
 if(!tr.ok)return fail(req,'token_exchange');const token=await tr.json();const headers={Authorization:'Bearer '+token.access_token};
 const [ur,gr]=await Promise.all([fetch('https://discord.com/api/users/@me',{headers,cache:'no-store'}),fetch('https://discord.com/api/users/@me/guilds',{headers,cache:'no-store'})]);
 if(!ur.ok)return fail(req,'user_fetch');const raw=await ur.json();const rawGuilds=gr.ok?await gr.json():[];
 const user={id:raw.id,username:raw.username,global_name:raw.global_name||raw.username,avatar:raw.avatar,email:raw.email||null,verified:raw.verified===true,guilds:Array.isArray(rawGuilds)?rawGuilds.map((g:any)=>({id:g.id,name:g.name,icon:g.icon,owner:g.owner===true,permissions:String(g.permissions||'0'),isOwner:g.owner===true,isAdmin:(BigInt(g.permissions||'0')&8n)===8n})):[]};
 const payload=Buffer.from(JSON.stringify({user,exp:Date.now()+604800000})).toString('base64url');const response=NextResponse.redirect(new URL('/',req.url));response.cookies.set('umi_session',payload+'.'+sign(payload),{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:604800});response.cookies.delete('umi_oauth_state');return response;
 }catch{return fail(req,'callback_failed');}
}
