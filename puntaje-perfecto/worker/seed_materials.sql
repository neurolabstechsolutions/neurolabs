-- Materiales y video inicial copiados desde uploads/ del proyecto original Puntaje Perfecto

INSERT INTO recursos (id, titulo, tipo, url_recurso, modulo_id, dominio_num, unidad, descargable) VALUES
(1, 'Predicciones Matemáticas 2026-A (Guía DOCX)', 'archivo', '/materiales/predicciones-matematicas-2026a.docx', 'matematicas', 1, 'Predicciones 2026-A', 1),
(2, 'Matemáticas 2026-A — Cartilla Puntaje Perfecto', 'archivo', '/materiales/matematicas-2026a.pdf', 'matematicas', 2, 'Cartilla Oficial', 1),
(3, 'Predicciones Lectura Crítica 2026-A', 'archivo', '/materiales/predicciones-lectura-2026a.pdf', 'lectura', 1, 'Predicciones 2026-A', 1),
(4, 'Lectura Crítica — Guía de Comprensión', 'archivo', '/materiales/lectura-critica-guia.pdf', 'lectura', 2, 'Guía Práctica', 1),
(5, 'Predicciones Ciencias Naturales 2026-A (DOCX)', 'archivo', '/materiales/predicciones-ciencias-2026a.docx', 'ciencias', 1, 'Predicciones 2026-A', 1),
(6, 'Predicciones Sociales y Ciudadanas 2026-A', 'archivo', '/materiales/predicciones-sociales-2026a.pdf', 'sociales', 1, 'Predicciones 2026-A', 1),
(7, 'Predicciones Inglés 2026-A', 'archivo', '/materiales/predicciones-ingles-2026a.pdf', 'ingles', 1, 'Predicciones 2026-A', 1),
(8, 'Inglés — Guía de Trabajo 1', 'archivo', '/materiales/ingles-guia-1.pdf', 'ingles', 2, 'Guía Práctica', 1)
ON CONFLICT(id) DO NOTHING;

INSERT INTO videos (id, titulo, modulo, semana, tipo_video, url_archivo, estado, orden, duracion_estimada, acceso) VALUES
(1, 'Inducción Puntaje Perfecto para Estudiantes', 'general', 'Semana 1 · Inducción', 'directo', '/materiales/presentacion-estudiantes.mp4', 'activo', 1, 5, 'todos')
ON CONFLICT(id) DO NOTHING;
