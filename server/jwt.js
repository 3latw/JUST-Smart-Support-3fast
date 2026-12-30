import {createHmac,randomBytes,timingSafeEqual,randomUUID} from 'node:crypto';

// Fixed HS256, fixed issuer/audience, no caller-selected algorithms or key URLs.
// The API additionally checks the token digest in the revocation table.
const ISS='just-smart-support',AUD='just-smart-support-web';
export const JWT_TTL_SECONDS=7*24*60*60;
const encode=value=>Buffer.from(JSON.stringify(value),'utf8').toString('base64url');
const decode=part=>{
 if(!/^[A-Za-z0-9_-]+$/.test(part))throw Error('Invalid JWT encoding');
 const bytes=Buffer.from(part,'base64url');
 if(bytes.toString('base64url')!==part)throw Error('Invalid JWT encoding');
 return JSON.parse(bytes.toString('utf8'));
};
export function jwtKey(secret,demo=false){
 if(secret==null||secret===''){
  if(demo)return randomBytes(32);
  throw Error('JWT_SECRET is required in production (64 hexadecimal characters generated securely)');
 }
 if(typeof secret!=='string'||!/^[a-fA-F0-9]{64}$/.test(secret))throw Error('JWT_SECRET must be 64 hexadecimal characters');
 return Buffer.from(secret,'hex');
}
const mac=(text,key)=>createHmac('sha256',key).update(text).digest();
export function issueJwt(userId,key,{nowSeconds=Math.floor(Date.now()/1000),ttlSeconds=JWT_TTL_SECONDS}={}){
 if(typeof userId!=='string'||!userId||!Number.isSafeInteger(nowSeconds)||!Number.isSafeInteger(ttlSeconds)||ttlSeconds<1||ttlSeconds>JWT_TTL_SECONDS)throw Error('Invalid JWT claims');
 const header=encode({alg:'HS256',typ:'JWT'});
 const claims=encode({iss:ISS,aud:AUD,sub:userId,jti:randomUUID(),iat:nowSeconds,exp:nowSeconds+ttlSeconds});
 const input=header+'.'+claims;
 return {token:input+'.'+mac(input,key).toString('base64url'),expires:new Date((nowSeconds+ttlSeconds)*1000).toISOString()};
}
export function verifyJwt(raw,key,nowSeconds=Math.floor(Date.now()/1000)){
 try{
  if(typeof raw!=='string'||raw.length>4096)return null;
  const parts=raw.split('.');if(parts.length!==3)return null;
  const [h,p,s]=parts;
  if(!/^[A-Za-z0-9_-]{43}$/.test(s))return null;
  const received=Buffer.from(s,'base64url'),expected=mac(h+'.'+p,key);
  if(received.length!==expected.length||received.toString('base64url')!==s||!timingSafeEqual(received,expected))return null;
  const header=decode(h),claims=decode(p);
  if(!header||header.alg!=='HS256'||header.typ!=='JWT'||Object.keys(header).length!==2)return null;
  if(!claims||claims.iss!==ISS||claims.aud!==AUD||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>80||
     typeof claims.jti!=='string'||!claims.jti||!Number.isSafeInteger(claims.iat)||!Number.isSafeInteger(claims.exp)||
     claims.iat>nowSeconds||claims.exp<=nowSeconds||claims.exp<=claims.iat||claims.exp-claims.iat>JWT_TTL_SECONDS)return null;
  return claims;
 }catch{return null}
}
