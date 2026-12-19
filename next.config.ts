import type {NextConfig} from 'next';
const csp=["default-src 'self'","script-src 'self' 'unsafe-inline'","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","font-src 'self' data:","connect-src 'self'","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'"].join('; ');
const config:NextConfig={async headers(){return[{source:'/:path*',headers:[
{key:'Content-Security-Policy',value:csp},
{key:'Cross-Origin-Opener-Policy',value:'same-origin'},
{key:'Cross-Origin-Resource-Policy',value:'same-origin'},
{key:'X-Content-Type-Options',value:'nosniff'},{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},{key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'}]}]}};
export default config;
