export {Header} from './header';
export {ProductCard,CatalogSkeleton} from './product-card';
import {CatalogOriginTracker} from './back-to-results';
export function Footer(){return <><CatalogOriginTracker/><footer className="old-footer"><div className="footer-area">
 <div className="footer-widget"><div className="footer-title">Atendimento</div><div className="footer-bar"/>
  <a className="footer-line" href="https://wa.me/5595981076408" target="_blank" rel="noreferrer"><span className="footer-ball whatsapp">W</span>(95) 98107-6408</a>
  <a className="footer-line" href="https://instagram.com/giga_techimport" target="_blank" rel="noreferrer"><span className="footer-ball instagram">◎</span>giga_techimport/</a></div>
 <div className="footer-widget"><div className="footer-title">Forma de pagamento</div><div className="footer-bar"/>
  <div className="footer-line"><span className="footer-ball pix">◆</span>Pix</div></div>
</div><div className="footer-rights">© GIGA TECH RR - Todos os direitos reservados.</div></footer></>}
