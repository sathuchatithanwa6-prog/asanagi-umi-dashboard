import {NextRequest,NextResponse} from 'next/server';

export async function GET(_req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const token=process.env.DISCORD_BOT_TOKEN;
 if(!token)return NextResponse.json({configured:false,connected:false,error:'bot_token_not_configured'},{status:503,headers:{'Cache-Control':'no-store'}});
 try{
  const headers={Authorization:'Bot '+token};
  const me=await fetch('https://discord.com/api/v10/users/@me',{headers,cache:'no-store'});
  if(!me.ok)return NextResponse.json({configured:true,connected:false,error:'bot_auth_failed'},{status:502,headers:{'Cache-Control':'no-store'}});
  const bot=await me.json();
  const guild=await fetch('https://discord.com/api/v10/guilds/'+encodeURIComponent(id),{headers,cache:'no-store'});
  if(guild.status===404)return NextResponse.json({configured:true,connected:false,error:'bot_not_in_server',bot:{id:bot.id,username:bot.username,avatar:bot.avatar}},{headers:{'Cache-Control':'no-store'}});
  if(!guild.ok)return NextResponse.json({configured:true,connected:false,error:'discord_api_unavailable'},{status:502,headers:{'Cache-Control':'no-store'}});
  return NextResponse.json({configured:true,connected:true,bot:{id:bot.id,username:bot.username,avatar:bot.avatar}},{headers:{'Cache-Control':'no-store, private'}});
 }catch(error){
  console.error('bot_connection_check_failed',error instanceof Error?error.message:'unknown');
  return NextResponse.json({configured:true,connected:false,error:'connection_check_failed'},{status:502,headers:{'Cache-Control':'no-store'}});
 }
}
