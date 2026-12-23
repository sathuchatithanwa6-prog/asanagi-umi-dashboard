import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
export async function POST(req:NextRequest){
 try{
  const {token}=await req.json(); const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!token||!secret)return NextResponse.json({error:'turnstile_required'},{status:400});
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret,response:token}),cache:'no-store'});
  const result=await verify.json(); if(!result.success)return NextResponse.json({error:'turnstile_failed'},{status:403});
  const state=randomBytes(24).toString('hex'); const clientId=process.env.DISCORD_CLIENT_ID||'1580528502388559954';
  const redirectUri=new URL('/api/auth/callback',req.url).toString();
  const url=new URL('https://discord.com/oauth2/authorize'); url.searchParams.set('client_id',clientId);url.searchParams.set('response_type','code');url.searchParams.set('redirect_uri',redirectUri);url.searchParams.set('scope','identify guilds email');url.searchParams.set('state',state);
  const res=NextResponse.json({url:url.toString()});res.cookies.set('umi_oauth_state',state,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:600});return res;
 }catch{return NextResponse.json({error:'login_start_failed'},{status:500});}
}
