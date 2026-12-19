import './globals.css'; import type {Metadata} from 'next'; import {StoreProvider} from '@/lib/store'; import {Header,Footer} from '@/components/ui';
export const metadata:Metadata={title:'Giga Tech | Tecnologia e acessórios',description:'Relógios, smartwatches, áudio, beleza e automotivo.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body><StoreProvider><Header/><main>{children}</main><Footer/></StoreProvider></body></html>}
