import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource-variable/manrope/index.css';
import './style.css';
export const metadata={title:'InvoiceForge · Milestone escrow'};
export default function Layout({children}:{children:React.ReactNode}){
return <html lang="en"><body><header className="mast"><div className="mast-inner"><a className="brand" href="/">InvoiceForge<span className="brand-period">.</span></a><span className="network-id">Pharos Atlantic · 688689</span></div></header><main>{children}</main></body></html>;
}
