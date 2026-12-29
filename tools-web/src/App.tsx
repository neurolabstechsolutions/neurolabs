import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { findPageByPath } from './data/toolsCatalog';
import { syncClientSeo } from './lib/seo';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { CompressPdfPage } from './pages/pdf/CompressPdfPage';
import { ImageToPdfPage } from './pages/pdf/ImageToPdfPage';
import { MergePdfPage } from './pages/pdf/MergePdfPage';
import { PageNumbersPdfPage } from './pages/pdf/PageNumbersPdfPage';
import { PdfToJpgPage } from './pages/pdf/PdfToJpgPage';
import { PdfToMarkdownPage } from './pages/pdf/PdfToMarkdownPage';
import { PdfToWordPage } from './pages/pdf/PdfToWordPage';
import { RemovePagesPdfPage } from './pages/pdf/RemovePagesPdfPage';
import { ReorderPdfPage } from './pages/pdf/ReorderPdfPage';
import { RotatePdfPage } from './pages/pdf/RotatePdfPage';
import { SignPdfPage } from './pages/pdf/SignPdfPage';
import { SplitPdfPage } from './pages/pdf/SplitPdfPage';
import { WatermarkPdfPage } from './pages/pdf/WatermarkPdfPage';
import { WordToPdfPage } from './pages/pdf/WordToPdfPage';
import { CertificadoLaboralPage } from './pages/colombia/CertificadoLaboralPage';
import { CuentaCobroPage } from './pages/colombia/CuentaCobroPage';
import { DerechoPeticionPage } from './pages/colombia/DerechoPeticionPage';
import { LiquidacionPage } from './pages/colombia/LiquidacionPage';

function RouteSeoSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = findPageByPath(pathname);
    syncClientSeo(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <>
      <RouteSeoSync />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/unir-pdf" element={<MergePdfPage />} />
          <Route path="/dividir-pdf" element={<SplitPdfPage />} />
          <Route path="/eliminar-paginas-pdf" element={<RemovePagesPdfPage />} />
          <Route path="/ordenar-pdf" element={<ReorderPdfPage />} />
          <Route path="/comprimir-pdf" element={<CompressPdfPage />} />
          <Route path="/pdf-a-word" element={<PdfToWordPage />} />
          <Route path="/word-a-pdf" element={<WordToPdfPage />} />
          <Route path="/pdf-a-jpg" element={<PdfToJpgPage />} />
          <Route path="/imagen-a-pdf" element={<ImageToPdfPage />} />
          <Route path="/pdf-a-markdown" element={<PdfToMarkdownPage />} />
          <Route path="/rotar-pdf" element={<RotatePdfPage />} />
          <Route path="/numerar-paginas-pdf" element={<PageNumbersPdfPage />} />
          <Route path="/marca-de-agua-pdf" element={<WatermarkPdfPage />} />
          <Route path="/firmar-pdf" element={<SignPdfPage />} />
          <Route path="/cuenta-de-cobro-colombia" element={<CuentaCobroPage />} />
          <Route path="/certificado-laboral-colombia" element={<CertificadoLaboralPage />} />
          <Route path="/derecho-de-peticion-colombia" element={<DerechoPeticionPage />} />
          <Route path="/calculadora-liquidacion-colombia" element={<LiquidacionPage />} />
          <Route path="/privacidad" element={<LegalPage path="/privacidad" />} />
          <Route path="/terminos" element={<LegalPage path="/terminos" />} />
          <Route path="/contacto" element={<LegalPage path="/contacto" />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Layout>
    </>
  );
}
