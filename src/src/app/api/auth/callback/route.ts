import {NextRequest,NextResponse} from 'next/server';
import {createCipheriv,createHash,randomBytes} from 'node:crypto';
const REDIRECT_URI='https://asanagi-umi-dashboard-asanagi-umi.vercel.app/api/auth/callback';
function seal(value:unknown,secret:string){const iv=randomBytes(12);const key=createHash('sha256').update(secret).digest();const cipher=createCipheriv('aes-256-gcm',key,iv);const encrypted=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);return [iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),encrypted.toString('base64url')].join('.');}
const fail=(e:string)=>{const r=NextResponse.redirect(new URL('/?auth_error='+encodeURIComponent(e),REDIRECT_URI));r.cookies.delete('umi_oauth_state');return r;};
export async function GET(req:NextRequest){
 const code=req.nextUrl.searchParams.get('code'),state=req.nextUrl.searchParams.get('state'),saved=req.cookies.get('umi_oauth_state')?.value;
 const secret=process.env.DISCORD_CLIENT_SECRET,sessionSecret=process.env.SESSION_SECRET,clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
 if(!secret||!sessionSecret)return fail('missing_config');
 if(!code||!state||!saved||state.length!==saved.length||!Buffer.from(state).equals(Buffer.from(saved))){console.error('oauth_invalid_state');return fail('invalid_state');}
 try{
  const tr=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:secret,grant_type:'authorization_code',code,redirect_uri:REDIRECT_URI}),cache:'no-store'});
  if(!tr.ok){console.error('oauth_token_exchange_failed',tr.status);return fail('token_exchange')}
  const token=await tr.json();if(!token.access_token||!token.refresh_token)return fail('token_exchange');
  const session=seal({accessToken:token.access_token,refreshToken:token.refresh_token,expiresAt:Date.now()+Number(token.expires_in||604800)*1000},sessionSecret);
  const response=NextResponse.redirect(new URL('/',REDIRECT_URI));
  response.cookies.set('umi_session',session,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:604800});
  response.cookies.delete('umi_oauth_state');
  console.info('oauth_session_created');
  return response;
 }catch(error){console.error('oauth_callback_error',error instanceof Error?error.message:'unknown');return fail('callback_failed')}
}
