import 'server-only';
import https from 'node:https'; import fs from 'node:fs';
import {demoPaymentsAllowed,paymentProviderConfigured} from './config';
export type Charge={provider:'demo'|'inter'|'mercado_pago';status:string;txid:string;externalId?:string;preferenceId?:string;checkoutUrl?:string;pixCopyPaste?:string;qrCodeBase64?:string;message:string};
function agent(){const cert=process.env.INTER_CERT_PATH,key=process.env.INTER_KEY_PATH;if(!cert||!key)throw new Error('payment_provider_unavailable');return new https.Agent({cert:fs.readFileSync(cert),key:fs.readFileSync(key)});}
function httpsJson(path:string,init:{method?:string;headers?:Record<string,string>;body?:string}={}){return new Promise<Record<string,unknown>>((resolve,reject)=>{const req=https.request({hostname:'cdpj.partners.bancointer.com.br',path,method:init.method||'GET',agent:agent(),headers:init.headers},res=>{let d='';res.on('data',c=>d+=c);res.on('end',()=>{try{resolve(JSON.parse(d||'{}'))}catch{reject(new Error('payment_provider_failed'))}})});req.on('error',reject);if(init.body)req.write(init.body);req.end();});}
async function interToken(){const body=new URLSearchParams({client_id:process.env.INTER_CLIENT_ID||'',client_secret:process.env.INTER_CLIENT_SECRET||'',grant_type:'client_credentials',scope:'cob.write cob.read pix.read webhook.write'}).toString();const j=await httpsJson('/oauth/v2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});if(!j.access_token)throw new Error('payment_provider_failed');return String(j.access_token)}
export async function createInterPix(amount:number,orderId:string):Promise<Charge>{
 if(!paymentProviderConfigured('inter')){if(!demoPaymentsAllowed())throw new Error('payment_provider_unavailable');return {provider:'demo',status:'demo_pending',txid:orderId,pixCopyPaste:'DEMO-GIGA TECH-INTER-SEM-PAGAMENTO-REAL',message:'Demo Inter: nenhuma cobrança real foi criada.'}};
 const txid=orderId.replace(/[^a-zA-Z0-9]/g,'').slice(0,35).padEnd(26,'0');const token=await interToken();
 const cob=await httpsJson(`/pix/v2/cob/${txid}`,{method:'PUT',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({calendario:{expiracao:3600},valor:{original:amount.toFixed(2)},chave:process.env.INTER_PIX_KEY,solicitacaoPagador:`Pedido giga-tech ${orderId}`})});
 return {provider:'inter',status:String(cob.status||'ATIVA'),txid,externalId:txid,pixCopyPaste:cob.pixCopiaECola?String(cob.pixCopiaECola):undefined,message:'Cobrança Pix Inter criada.'};
}
export const createPixCharge=createInterPix;
