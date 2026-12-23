import {NextRequest,NextResponse} from 'next/server';
import {createDecipheriv,createHash} from 'node:crypto';

function open(value:string,secret:string){
 const [iv,tag,data]=value.split('.');
 if(!iv||!tag||!data)throw new Error('invalid_session');
 const decipher=createDecipheriv('aes-256-gcm',createHash('sha256').update(secret).digest(),Buffer.from(iv,'base64url'));
 decipher.setAuthTag(Buffer.from(tag,'base64url'));
 return JSON.parse(Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8'));
}
async function authorize(req:NextRequest,id:string){
 const raw=req.cookies.get('umi_session')?.value,secret=process.env.SESSION_SECRET,token=process.env.DISCORD_BOT_TOKEN;
 if(!raw||!secret||!token)throw new Error('not_configured');
 const session=open(raw,secret);
 const userGuilds=await fetch('https://discord.com/api/v10/users/@me/guilds',{headers:{Authorization:'Bearer '+session.accessToken},cache:'no-store'});
 if(!userGuilds.ok)throw new Error('session_expired');
 const guilds=await userGuilds.json(),guild=guilds.find((g:any)=>g.id===id);
 if(!guild)throw new Error('not_a_member');
 const perms=BigInt(guild.permissions||'0');
 if(guild.owner!==true&&(perms&8n)!==8n)throw new Error('forbidden');
 const botGuild=await fetch('https://discord.com/api/v10/guilds/'+encodeURIComponent(id),{headers:{Authorization:'Bot '+token},cache:'no-store'});
 if(botGuild.status===404)throw new Error('bot_not_in_server');
 if(!botGuild.ok)throw new Error('bot_access_check_failed');
 return {token};
}
const api=(id:string,path:string,token:string,init?:RequestInit)=>fetch('https://discord.com/api/v10/guilds/'+encodeURIComponent(id)+path,{...init,headers:{Authorization:'Bot '+token,'Content-Type':'application/json',...(init?.headers||{})},cache:'no-store'});
export async function GET(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 try{
  const {token}=await authorize(req,id);
  const [guildRes,channelsRes,rolesRes,autoRes]=await Promise.all([api(id,'',token),api(id,'/channels',token),api(id,'/roles',token),api(id,'/auto-moderation/rules',token)]);
  if(!guildRes.ok)return NextResponse.json({error:guildRes.status===404?'bot_not_in_server':'discord_guild_read_failed'},{status:guildRes.status===404?404:502});
  const [guild,channels,roles,automod]=await Promise.all([guildRes.json(),channelsRes.ok?channelsRes.json():[],rolesRes.ok?rolesRes.json():[],autoRes.ok?autoRes.json():[]]);
  return NextResponse.json({guild:{id:guild.id,name:guild.name,description:guild.description,verification_level:guild.verification_level,default_message_notifications:guild.default_message_notifications,explicit_content_filter:guild.explicit_content_filter,preferred_locale:guild.preferred_locale,system_channel_id:guild.system_channel_id,rules_channel_id:guild.rules_channel_id,public_updates_channel_id:guild.public_updates_channel_id,afk_channel_id:guild.afk_channel_id,afk_timeout:guild.afk_timeout},channels:channels.filter((c:any)=>[0,5, announcementType()].includes(c.type)).map((c:any)=>({id:c.id,name:c.name,type:c.type})),roles:roles.map((r:any)=>({id:r.id,name:r.name,position:r.position,managed:r.managed})),automod:Array.isArray(automod)?automod.map((r:any)=>({id:r.id,name:r.name,event_type:r.event_type,trigger_type:r.trigger_type,enabled:r.enabled,actions:r.actions})):[]},{headers:{'Cache-Control':'no-store, private'}});
 }catch(e){const code=e instanceof Error?e.message:'unknown';return NextResponse.json({error:code},{status:code==='forbidden'?403:code==='not_a_member'?403:code==='not_configured'?503:401});}
}
function announcementType(){return 5;}
export async function PATCH(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 try{
  const {token}=await authorize(req,id),body=await req.json();
  const allowed=['name','description','verification_level','default_message_notifications','explicit_content_filter','preferred_locale','system_channel_id','rules_channel_id','public_updates_channel_id','afk_channel_id','afk_timeout'];
  const patch:Record<string,unknown>={};
  for(const key of allowed)if(Object.prototype.hasOwnProperty.call(body,key))patch[key]=body[key];
  if(!Object.keys(patch).length)return NextResponse.json({error:'no_valid_changes'},{status:400});
  if(typeof patch.name==='string'&&(patch.name.length<2||patch.name.length>100))return NextResponse.json({error:'invalid_name'},{status:400});
  for(const key of ['system_channel_id','rules_channel_id','public_updates_channel_id','afk_channel_id'])if(patch[key]!==undefined&&patch[key]!==null&&typeof patch[key]!=='string')return NextResponse.json({error:'invalid_channel'},{status:400});
  const response=await api(id,'',token,{method:'PATCH',body:JSON.stringify(patch)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)return NextResponse.json({error:result.message||'discord_update_failed',discordCode:result.code},{status:response.status===403?403:502});
  return NextResponse.json({ok:true,guild:{id:result.id,name:result.name,verification_level:result.verification_level,default_message_notifications:result.default_message_notifications,explicit_content_filter:result.explicit_content_filter,preferred_locale:result.preferred_locale,system_channel_id:result.system_channel_id,rules_channel_id:result.rules_channel_id,public_updates_channel_id:result.public_updates_channel_id,afk_channel_id:result.afk_channel_id,afk_timeout:result.afk_timeout}},{headers:{'Cache-Control':'no-store, private'}});
 }catch(e){const code=e instanceof Error?e.message:'unknown';return NextResponse.json({error:code},{status:code==='forbidden'?403:code==='not_a_member'?403:code==='not_configured'?503:401});}
}
