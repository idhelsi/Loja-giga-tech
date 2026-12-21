export {Header} from './header';
export {ProductCard,CatalogSkeleton} from './product-card';
import {CatalogOriginTracker} from './back-to-results';
import {Footer as SiteFooter} from './footer';
// Footer estilo Nuuvem adaptado (src/components/footer.tsx), montado
// junto do rastreador de origem do catálogo.
export function Footer(){return <><CatalogOriginTracker/><SiteFooter/></>}
