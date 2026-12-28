import React from "react";

type Enrollment = {
  id: string;
  academic_status: string;
  grade: number | null;
  subject: { id: string; code: string; name: string; } | null;
};

interface CertificateDocumentProps {
  innerRef: React.RefObject<HTMLDivElement>;
  certificateType: "notas" | "estudios" | "convivencia" | null;
  selectedStudent: any;
  programMap: Record<string, string>;
  loadingEnrollments: boolean;
  studentEnrollments: Enrollment[];
  dateFormatted: string;
  previewRequest: any;
  verificationCode: string;
  mySignature: string | null;
  isAdmin: boolean;
}

export function CertificateDocument({
  innerRef,
  certificateType,
  selectedStudent,
  programMap,
  loadingEnrollments,
  studentEnrollments,
  dateFormatted,
  previewRequest,
  verificationCode,
  mySignature,
  isAdmin
}: CertificateDocumentProps) {
  return (
    <div
      ref={innerRef}
      style={{
        background: "#ffffff",
        width: "794px",
        minHeight: "1123px",
        position: "relative",
        padding: "80px",
        boxSizing: "border-box",
        fontFamily: "Georgia, 'Times New Roman', serif",
        color: "#1e293b",
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
      }}
    >
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "40px", borderBottom: "2px solid #d4a017", paddingBottom: "24px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: "900", color: "#1e3a8a", letterSpacing: "0.1em", textTransform: "uppercase", margin: 0 }}>Institución Bíblica Lomas</h1>
        <p style={{ fontSize: "12px", fontWeight: "600", letterSpacing: "0.2em", color: "#d97706", marginTop: "6px" }}>FORJANDO LÍDERES CON PROPÓSITO</p>
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", marginBottom: "48px" }}>
        <h2 style={{ fontSize: "26px", fontWeight: "900", textTransform: "uppercase", color: "#1e3a8a", letterSpacing: "0.15em", textDecoration: "underline", margin: 0 }}>
          {certificateType === 'notas' && "Certificado de Calificaciones"}
          {certificateType === 'estudios' && "Certificado de Estudios"}
          {certificateType === 'convivencia' && "Constancia de Convivencia"}
        </h2>
      </div>

      {/* Body */}
      <div style={{ textAlign: "justify", fontSize: "15px", lineHeight: "1.8", flex: 1 }}>
        <p style={{ marginBottom: "16px" }}>
          Las autoridades eclesiásticas y académicas de la <strong>Institución Bíblica Lomas</strong>, reconocida oficialmente como centro de formación teológica y ministerial,
        </p>

        <p style={{ textAlign: "center", fontSize: "18px", fontWeight: "900", letterSpacing: "0.15em", color: "#1e3a8a", margin: "32px 0" }}>
          HACEN CONSTAR QUE:
        </p>

        {certificateType === 'estudios' && (
          <p style={{ marginBottom: "16px" }}>
            El(la) estudiante <strong>{selectedStudent?.full_name?.toUpperCase()}</strong>, se encuentra legalmente matriculado(a) y cursando de manera activa el programa académico denominado <strong>{programMap[selectedStudent?.program_id || ""]}</strong>, cumpliendo con los requisitos exigidos por el reglamento interno de nuestra institución durante el periodo académico vigente.
          </p>
        )}

        {certificateType === 'convivencia' && (
          <p style={{ marginBottom: "16px" }}>
            El(la) estudiante <strong>{selectedStudent?.full_name?.toUpperCase()}</strong>, matriculado(a) en el programa académico <strong>{programMap[selectedStudent?.program_id || ""]}</strong>, observa una conducta intachable, fundamentada en los principios y valores cristianos impartidos por la institución, y no presenta reportes de faltas disciplinarias ni sanciones éticas en su expediente académico hasta la fecha.
          </p>
        )}

        {certificateType === 'notas' && (
          <>
            <p style={{ marginBottom: "16px" }}>
              El(la) estudiante <strong>{selectedStudent?.full_name?.toUpperCase()}</strong>, matriculado(a) en el programa <strong>{programMap[selectedStudent?.program_id || ""]}</strong>, ha cursado las siguientes materias en nuestra institución, obteniendo las calificaciones definitivas que se detallan a continuación:
            </p>

            {loadingEnrollments ? (
              <p style={{ textAlign: "center", color: "#94a3b8", margin: "40px 0" }}>Cargando calificaciones...</p>
            ) : (
              <div style={{ margin: "32px 0" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f1f5f9", color: "#1e3a8a" }}>
                      <th style={{ border: "1px solid #cbd5e1", padding: "8px 12px", textAlign: "left", fontWeight: "700", width: "20%" }}>Código</th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "8px 12px", textAlign: "left", fontWeight: "700", width: "50%" }}>Materia</th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "8px 12px", textAlign: "center", fontWeight: "700", width: "15%" }}>Estado</th>
                      <th style={{ border: "1px solid #cbd5e1", padding: "8px 12px", textAlign: "center", fontWeight: "700", width: "15%" }}>Nota</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentEnrollments.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ border: "1px solid #cbd5e1", padding: "16px", textAlign: "center", color: "#64748b", fontStyle: "italic" }}>No hay registros de notas en el historial del estudiante.</td>
                      </tr>
                    ) : (
                      studentEnrollments.map((e: any) => (
                        <tr key={e.id}>
                          <td style={{ border: "1px solid #cbd5e1", padding: "6px 12px" }}>{e.subject?.code}</td>
                          <td style={{ border: "1px solid #cbd5e1", padding: "6px 12px", fontWeight: "600" }}>{e.subject?.name}</td>
                          <td style={{ border: "1px solid #cbd5e1", padding: "6px 12px", textAlign: "center", textTransform: "uppercase", fontSize: "11px" }}>{e.academic_status}</td>
                          <td style={{ border: "1px solid #cbd5e1", padding: "6px 12px", textAlign: "center", fontWeight: "700" }}>
                            {e.grade !== null ? Number(e.grade).toFixed(2) : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        <p style={{ marginTop: "32px" }}>
          Se expide el presente documento a solicitud de la parte interesada, a los {dateFormatted}.
        </p>
      </div>

      {/* Signatures footer */}
      <div style={{ marginTop: "80px", paddingTop: "0", display: "flex", justifyContent: "space-between", textAlign: "center", paddingLeft: "40px", paddingRight: "40px" }}>
        {/* Academic Signature */}
        <div style={{ width: "220px", position: "relative" }}>
          {previewRequest?.academic_signature?.signature_base64 && (
            <img
              src={previewRequest.academic_signature.signature_base64}
              alt="Firma Académica"
              style={{ display: "block", maxHeight: "64px", maxWidth: "180px", objectFit: "contain", margin: "0 auto 8px auto" }}
              crossOrigin="anonymous"
            />
          )}
          <div style={{ borderTop: "1.5px solid #1e293b", paddingTop: "8px" }}>
            <p style={{ fontWeight: "700", textTransform: "uppercase", color: "#1e3a8a", margin: 0, fontSize: "13px" }}>Coordinación Académica</p>
            <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>Institución Bíblica Lomas</p>
          </div>
        </div>
        {/* Director Signature */}
        <div style={{ width: "220px", position: "relative" }}>
          {(previewRequest?.status === 'issued' && previewRequest?.director_signature?.signature_base64) ? (
            <img
              src={previewRequest.director_signature.signature_base64}
              alt="Firma Dirección"
              style={{ display: "block", maxHeight: "64px", maxWidth: "180px", objectFit: "contain", margin: "0 auto 8px auto" }}
              crossOrigin="anonymous"
            />
          ) : (previewRequest?.status !== 'issued' && mySignature && isAdmin) ? (
            <img
              src={mySignature}
              alt="Tu Firma (Previsualización)"
              style={{ display: "block", maxHeight: "64px", maxWidth: "180px", objectFit: "contain", margin: "0 auto 8px auto", opacity: 0.5 }}
              crossOrigin="anonymous"
            />
          ) : null}
          <div style={{ borderTop: "1.5px solid #1e293b", paddingTop: "8px" }}>
            <p style={{ fontWeight: "700", textTransform: "uppercase", color: "#1e3a8a", margin: 0, fontSize: "13px" }}>Dirección General</p>
            <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>Institución Bíblica Lomas</p>
          </div>
        </div>
      </div>

      {/* Verification code */}
      <div style={{ marginTop: "60px", textAlign: "center", borderTop: "1px dashed #cbd5e1", paddingTop: "16px" }}>
        <p style={{ fontSize: "11px", fontFamily: "monospace", color: "#64748b" }}>Código de Verificación: <strong style={{ color: "#1e293b" }}>{verificationCode}</strong></p>
        <p style={{ fontSize: "9px", color: "#94a3b8", marginTop: "4px" }}>Este documento está respaldado electrónicamente en el sistema de la institución.</p>
      </div>

      {/* Watermark */}
      <div style={{ position: "absolute", inset: 0, zIndex: -1, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.03, pointerEvents: "none" }}>
        <div style={{ fontSize: "96px", fontWeight: "900", color: "#1e3a8a", transform: "rotate(-45deg)", whiteSpace: "nowrap" }}>IBL CONNECT</div>
      </div>
    </div>
  );
}
