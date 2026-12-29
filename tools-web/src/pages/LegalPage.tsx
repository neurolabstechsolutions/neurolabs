import { Link } from 'react-router-dom';
import { ADSENSE_CLIENT, PARENT_BRAND, PARENT_URL, SITE_URL, findPageByPath } from '../data/toolsCatalog';

export function LegalPage({ path }: { path: '/privacidad' | '/terminos' | '/contacto' }) {
  const meta = findPageByPath(path);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <nav aria-label="Ruta de navegación" className="mb-5 text-sm text-muted">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="hover:text-ink">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-ink">
            {meta.navLabel}
          </li>
        </ol>
      </nav>

      <article className="rounded-2xl border border-hairline bg-surface p-6 shadow-sm sm:p-10">
        <span className="inline-block rounded-full bg-emerald-soft px-3 py-1 text-xs font-semibold text-emerald-deep">
          {meta.badge}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          {meta.title}
        </h1>

        {path === '/privacidad' && (
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink/90">
            <p>
              En <strong>{PARENT_BRAND}</strong> (operador de <strong>{SITE_URL}</strong>), diseñamos nuestras herramientas PDF y generadores documentales bajo el principio de privacidad por defecto conforme a la Ley 1581 de 2012 de Colombia.
            </p>
            <h2 className="text-lg font-bold text-ink">1. Procesamiento local sin subida de archivos</h2>
            <p>
              Todos los archivos PDF, imágenes JPG/PNG, firmas manuscritas, cuentas de cobro, certificados y derechos de petición se procesan exclusivamente en la memoria del navegador de tu dispositivo. No subimos, indexamos ni almacenamos tus documentos en servidores propios.
            </p>
            <h2 className="text-lg font-bold text-ink">2. Cookies y publicidad (Google AdSense)</h2>
            <p>
              Para financiar de forma gratuita estas utilidades utilizamos Google AdSense ({ADSENSE_CLIENT}). Google y sus socios publicitarios pueden usar cookies para mostrar anuncios relevantes según tu visita o intereses. Puedes administrar o desactivar la personalización de anuncios en{' '}
              <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-emerald-deep underline">
                Configuración de anuncios de Google
              </a>
              .
            </p>
            <h2 className="text-lg font-bold text-ink">3. Contacto de privacidad</h2>
            <p>
              Para consultas sobre protección de datos escríbenos a{' '}
              <a href="mailto:contacto@neurolabsolutions.org" className="text-emerald-deep underline">
                contacto@neurolabsolutions.org
              </a>
              .
            </p>
          </div>
        )}

        {path === '/terminos' && (
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink/90">
            <p>
              Al utilizar las herramientas de <strong>{SITE_URL}</strong> aceptas las presentes condiciones de servicio gratuito operadas por <strong>{PARENT_BRAND}</strong>.
            </p>
            <h2 className="text-lg font-bold text-ink">1. Uso permitido</h2>
            <p>
              Las utilidades PDF y los formatos documentales para Colombia son gratuitos para uso personal, académico, profesional y corporativo. Queda prohibido automatizar tráfico abusivo o vulnerar la disponibilidad del sitio.
            </p>
            <h2 className="text-lg font-bold text-ink">2. Alcance informativo y jurídico</h2>
            <p>
              Las plantillas de Cuenta de Cobro, Certificado Laboral, Derecho de Petición y la Calculadora de Liquidación Laboral son herramientas orientativas basadas en prácticas y normas generales colombianas. Cada usuario es responsable de verificar los valores y requisitos particulares antes de presentar un documento ante terceros o autoridades.
            </p>
            <h2 className="text-lg font-bold text-ink">3. Propiedad intelectual</h2>
            <p>
              Los documentos que proceses o generes te pertenecen íntegramente. La marca, diseño e ingeniería de la plataforma pertenecen a {PARENT_BRAND}.
            </p>
          </div>
        )}

        {path === '/contacto' && (
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink/90">
            <p>
              <strong>NeuroDoc (NeuroLabs)</strong> es una plataforma abierta de productividad documental creada por <strong>{PARENT_BRAND}</strong> desde el Magdalena, Colombia.
            </p>
            <div className="rounded-xl border border-hairline bg-canvas p-5 space-y-2">
              <p><strong>Razón social:</strong> {PARENT_BRAND}</p>
              <p>
                <strong>Correo institucional:</strong>{' '}
                <a href="mailto:contacto@neurolabsolutions.org" className="text-emerald-deep underline">
                  contacto@neurolabsolutions.org
                </a>
              </p>
              <p>
                <strong>Portal corporativo:</strong>{' '}
                <a href={PARENT_URL} target="_blank" rel="noopener noreferrer" className="text-emerald-deep underline">
                  {PARENT_URL}
                </a>
              </p>
            </div>
            <h2 className="text-lg font-bold text-ink">Soluciones empresariales a medida</h2>
            <p>
              Si tu empresa o entidad pública necesita automatizar Facturación Electrónica DIAN, Gestión Documental Ley 594 o Agentes de Inteligencia Artificial, contáctanos a través de{' '}
              <a href={`${PARENT_URL}/soluciones`} target="_blank" rel="noopener noreferrer" className="text-emerald-deep underline">
                neurolabsolutions.org/soluciones
              </a>
              .
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
