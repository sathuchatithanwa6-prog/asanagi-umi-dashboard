import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
const REDIRECT_URI=process.env.DISCORD_REDIRECT_URI||'https://asanagi-umi-dashboard-asanagi-umi.vercel.app/api/auth/callback';
export async function POST(req:NextRequest){
 try{
  const body=await req.json();const token=body?.token;const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!token||!secret)return NextResponse.json({error:!secret?'turnstile_secret_missing':'turnstile_required'},{status:400});
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret,response:token}),cache:'no-store'});
  if(!verify.ok)return NextResponse.json({error:'turnstile_service_unavailable'},{status:502});
  const result=await verify.json();
  if(!result.success)return NextResponse.json({error:'turnstile_failed',codes:result['error-codes']||[]},{status:403});
  const state=randomBytes(24).toString('hex');const clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
  const url=new URL('https://discord.com/oauth2/authorize');url.searchParams.set('client_id',clientId);url.searchParams.set('response_type','code');url.searchParams.set('redirect_uri',REDIRECT_URI);url.searchParams.set('scope','identify guilds email');url.searchParams.set('state',state);
  const res=NextResponse.json({url:url.toString()});res.cookies.set('umi_oauth_state',state,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:600});return res;
 }catch(error){console.error('oauth_start_error',error instanceof Error?error.message:'unknown');return NextResponse.json({error:'login_start_failed'},{status:500});}
}
