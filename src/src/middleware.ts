import {NextRequest,NextResponse} from 'next/server';
const CANONICAL_HOST='asanagi-umi-dashboard-asanagi-umi.vercel.app';
export function middleware(req:NextRequest){
 const host=req.headers.get('host')?.split(':')[0]?.toLowerCase();
 if(host&&host.endsWith('.vercel.app')&&host!==CANONICAL_HOST){
  const url=req.nextUrl.clone();url.host=CANONICAL_HOST;url.protocol='https:';return NextResponse.redirect(url,308);
 }
 return NextResponse.next();
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
