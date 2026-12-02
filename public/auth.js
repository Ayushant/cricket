import {createClient} from '@supabase/supabase-js';

let client=null;
let user=null;
let google=false;

export function configured(){return !!client;}
export function googleEnabled(){return google;}
export function signedIn(){return !!user;}
export function email(){return user?.email||'';}
export function displayName(){const name=user?.user_metadata?.full_name||user?.user_metadata?.name;return typeof name==='string'?name.trim().slice(0,24):'';}

export async function initAuth(config){
 if(!config?.authEnabled)return false;
 google=!!config.googleAuthEnabled;
 client=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data}=await client.auth.getUser();
 user=data.user||null;
 return signedIn();
}
export async function accessToken(){
 if(!client)return '';
 const {data,error}=await client.auth.getSession();
 return error?'':data.session?.access_token||'';
}
export async function refreshProfile(){
 if(!client)return false;
 const {data,error}=await client.auth.getUser();
 user=error?null:data.user;
 return signedIn();
}
export async function signInGoogle(){
 if(!client||!google)throw Error('Google sign-in is not available');
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
 if(error)throw error;
}
export async function requestMagicLink(address){
 if(!client)throw Error('Sign-in service is unavailable');
 const {error}=await client.auth.signInWithOtp({email:address,options:{emailRedirectTo:location.origin+location.pathname}});
 if(error)throw error;
}
export async function signOut(){
 if(client)await client.auth.signOut();
 user=null;
}
export function shortPlayerId(){return typeof user?.id==='string'?user.id.slice(0,8).toUpperCase():'';}
export async function apiHeaders(){
 const token=await accessToken();
 return token?{'Content-Type':'application/json',Authorization:'Bearer '+token}:{'Content-Type':'application/json'};
}
