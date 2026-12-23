import {NextRequest,NextResponse} from 'next/server';
import {createHmac,timingSafeEqual} from 'node:crypto';
const REDIRECT_URI=process.env.DISCORD_REDIRECT_URI||'https://asanagi-umi-dashboard-asanagi-umi.vercel.app/api/auth/callback';
function sign(v:string){return createHmac('sha256',process.env.SESSION_SECRET||'').update(v).digest('base64url');}
const fail=(req:NextRequest,e:string)=>{const r=NextResponse.redirect(new URL('/?auth_error='+encodeURIComponent(e),REDIRECT_URI));r.cookies.delete('umi_oauth_state');return r;};
export async function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('code'),state=req.nextUrl.searchParams.get('state'),saved=req.cookies.get('umi_oauth_state')?.value;
 const secret=process.env.DISCORD_CLIENT_SECRET,sessionSecret=process.env.SESSION_SECRET,clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
 if(!secret||!sessionSecret)return fail(req,'missing_config');
 if(!code||!state||!saved||state.length!==saved.length||!timingSafeEqual(Buffer.from(state),Buffer.from(saved)))return fail(req,'invalid_state');
 try{
  const tr=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:secret,grant_type:'authorization_code',code,redirect_uri:REDIRECT_URI}),cache:'no-store'});
  if(!tr.ok){console.error('oauth_token_exchange_failed',tr.status);return fail(req,'token_exchange')}
  const token=await tr.json();if(!token.access_token)return fail(req,'token_exchange');
  const headers={Authorization:'Bearer '+token.access_token};
  const [ur,gr]=await Promise.all([fetch('https://discord.com/api/users/@me',{headers,cache:'no-store'}),fetch('https://discord.com/api/users/@me/guilds',{headers,cache:'no-store'})]);
  if(!ur.ok){console.error('oauth_user_fetch_failed',ur.status);return fail(req,'user_fetch')}
  const raw=await ur.json();const rawGuilds=gr.ok?await gr.json():[];
  const user={id:raw.id,username:raw.username,global_name:raw.global_name||raw.username,avatar:raw.avatar,email:raw.email||null,verified:raw.verified===true,guilds:Array.isArray(rawGuilds)?rawGuilds.map((g:any)=>({id:g.id,name:g.name,icon:g.icon,owner:g.owner===true,permissions:String(g.permissions||'0'),isOwner:g.owner===true,isAdmin:(BigInt(g.permissions||'0')&8n)===8n})):[]};
  const payload=Buffer.from(JSON.stringify({user,exp:Date.now()+604800000})).toString('base64url');const response=NextResponse.redirect(new URL('/',REDIRECT_URI));response.cookies.set('umi_session',payload+'.'+sign(payload),{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:604800});response.cookies.delete('umi_oauth_state');return response;
 }catch(error){console.error('oauth_callback_error',error instanceof Error?error.message:'unknown');return fail(req,'callback_failed')}
}
