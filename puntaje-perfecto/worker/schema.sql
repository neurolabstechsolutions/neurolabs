-- Esquema oficial D1 (SQLite) para Puntaje Perfecto

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre_completo TEXT NOT NULL,
  documento TEXT DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  telefono TEXT DEFAULT '',
  colegio TEXT DEFAULT '',
  grado TEXT DEFAULT '11°',
  especialidad TEXT DEFAULT '',
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK(rol IN ('admin', 'tutor', 'estudiante')) DEFAULT 'estudiante',
  estado TEXT NOT NULL CHECK(estado IN ('activo', 'inactivo')) DEFAULT 'activo',
  foto_url TEXT DEFAULT '',
  token_version INTEGER NOT NULL DEFAULT 1,
  fecha_registro TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_config (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dominios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  modulo_id TEXT NOT NULL,
  numero_dominio INTEGER NOT NULL,
  titulo TEXT NOT NULL,
  descripcion TEXT DEFAULT '',
  icono TEXT DEFAULT 'book',
  tags TEXT DEFAULT '',
  actualizado_por INTEGER,
  fecha_actualizacion TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(modulo_id, numero_dominio)
);

CREATE TABLE IF NOT EXISTS recursos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('archivo', 'enlace')) DEFAULT 'archivo',
  url_recurso TEXT NOT NULL,
  modulo_id TEXT NOT NULL DEFAULT 'general',
  dominio_num INTEGER NOT NULL DEFAULT 0,
  unidad TEXT DEFAULT 'General',
  descargable INTEGER NOT NULL DEFAULT 1,
  subido_por INTEGER,
  fecha_subida TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recursos_ocultos (
  recurso_id INTEGER NOT NULL,
  estudiante_id INTEGER NOT NULL,
  PRIMARY KEY (recurso_id, estudiante_id)
);

CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  modulo TEXT NOT NULL DEFAULT 'general',
  semana TEXT NOT NULL DEFAULT 'Semana 1',
  tipo_video TEXT NOT NULL CHECK(tipo_video IN ('youtube', 'vimeo', 'directo')) DEFAULT 'youtube',
  url_archivo TEXT NOT NULL,
  estado TEXT NOT NULL CHECK(estado IN ('activo', 'inactivo')) DEFAULT 'activo',
  orden INTEGER NOT NULL DEFAULT 0,
  subido_por INTEGER,
  duracion_estimada INTEGER NOT NULL DEFAULT 0,
  acceso TEXT NOT NULL CHECK(acceso IN ('todos', 'restringido')) DEFAULT 'todos',
  estudiantes_permitidos_json TEXT DEFAULT '[]',
  fecha TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS video_accesos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  modulo TEXT NOT NULL,
  semana TEXT NOT NULL,
  acceso TEXT NOT NULL CHECK(acceso IN ('todos', 'restringido')) DEFAULT 'todos',
  colegios_permitidos_json TEXT DEFAULT '[]',
  estudiantes_permitidos_json TEXT DEFAULT '[]',
  UNIQUE(modulo, semana)
);

CREATE TABLE IF NOT EXISTS video_vistas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER NOT NULL,
  usuario_id INTEGER NOT NULL,
  primera_vista TEXT NOT NULL DEFAULT (datetime('now')),
  ultima_vista TEXT NOT NULL DEFAULT (datetime('now')),
  cantidad_vistas INTEGER NOT NULL DEFAULT 1,
  tiempo_navegacion INTEGER NOT NULL DEFAULT 0,
  completado INTEGER NOT NULL DEFAULT 0,
  UNIQUE(video_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  modulo TEXT NOT NULL DEFAULT 'general',
  tiempo_limite INTEGER NOT NULL DEFAULT 60,
  max_intentos INTEGER NOT NULL DEFAULT 3,
  activo INTEGER NOT NULL DEFAULT 1,
  creado_por INTEGER,
  fecha_creacion TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS preguntas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL,
  pregunta TEXT NOT NULL,
  opcion_a TEXT NOT NULL,
  opcion_b TEXT NOT NULL,
  opcion_c TEXT NOT NULL,
  opcion_d TEXT NOT NULL,
  respuesta_correcta TEXT NOT NULL CHECK(respuesta_correcta IN ('A', 'B', 'C', 'D')),
  valor_pregunta REAL NOT NULL DEFAULT 2.0,
  imagen_url TEXT DEFAULT '',
  orden INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS resultados_quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  estudiante_id INTEGER NOT NULL,
  quiz_id INTEGER NOT NULL,
  puntaje REAL NOT NULL DEFAULT 0,
  puntaje_icfes REAL NOT NULL DEFAULT 0,
  aciertos INTEGER NOT NULL DEFAULT 0,
  total_preguntas INTEGER NOT NULL DEFAULT 0,
  tiempo_empleado TEXT DEFAULT '00:00',
  respuestas_json TEXT DEFAULT '[]',
  intento_num INTEGER NOT NULL DEFAULT 1,
  fecha_realizacion TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clases_vivo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  materia TEXT NOT NULL DEFAULT 'General',
  descripcion TEXT DEFAULT '',
  link_stream TEXT NOT NULL,
  tipo_stream TEXT NOT NULL CHECK(tipo_stream IN ('youtube', 'jitsi', 'meet', 'zoom', 'otro')) DEFAULT 'youtube',
  estado TEXT NOT NULL CHECK(estado IN ('activo', 'inactivo')) DEFAULT 'activo',
  tutor_id INTEGER,
  iniciada_en TEXT NOT NULL DEFAULT (datetime('now')),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chat_vivo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clase_id INTEGER NOT NULL,
  usuario_id INTEGER NOT NULL,
  nombre_usuario TEXT NOT NULL,
  rol_usuario TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  enviado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS presencia_vivo (
  clase_id INTEGER NOT NULL,
  usuario_id INTEGER NOT NULL,
  ultimo_ping TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (clase_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS clase_reacciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  clase_id INTEGER NOT NULL,
  usuario_id INTEGER NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buzon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  estudiante_id INTEGER NOT NULL,
  tutor_id INTEGER NOT NULL,
  asunto TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  respuesta TEXT DEFAULT '',
  estado TEXT NOT NULL CHECK(estado IN ('pendiente', 'respondido')) DEFAULT 'pendiente',
  fecha_creacion TEXT NOT NULL DEFAULT (datetime('now')),
  fecha_respuesta TEXT
);

CREATE TABLE IF NOT EXISTS tiempo_activo (
  usuario_id INTEGER NOT NULL,
  fecha TEXT NOT NULL,
  segundos INTEGER NOT NULL DEFAULT 0,
  ultimo_ping TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (usuario_id, fecha)
);

CREATE TABLE IF NOT EXISTS api_metricas_diarias (
  fecha TEXT NOT NULL,
  categoria TEXT NOT NULL,
  peticiones INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (fecha, categoria)
);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_users_rol_estado ON users(rol, estado);
CREATE INDEX IF NOT EXISTS idx_preguntas_quiz ON preguntas(quiz_id, orden);
CREATE INDEX IF NOT EXISTS idx_resultados_est_quiz ON resultados_quizzes(estudiante_id, quiz_id);
CREATE INDEX IF NOT EXISTS idx_recursos_mod_dom ON recursos(modulo_id, dominio_num);
CREATE INDEX IF NOT EXISTS idx_chat_clase ON chat_vivo(clase_id, id);
CREATE INDEX IF NOT EXISTS idx_buzon_users ON buzon(estudiante_id, tutor_id);

-- Información institucional por defecto
INSERT OR IGNORE INTO app_config (clave, valor) VALUES (
  'acerca_de',
  'Puntaje Perfecto — Programa integral de preparación ICFES Saber 11° con simulacros ponderados por área, videoteca por semanas, clases en vivo y seguimiento individual.'
);

-- 25 dominios oficiales ICFES (5 materias x 5 dominios)
INSERT OR IGNORE INTO dominios (modulo_id, numero_dominio, titulo, descripcion, tags) VALUES
('matematicas', 1, 'Aritmética y Números', 'Bases numéricas y operaciones fundamentales.', 'Operaciones, Fracciones, Porcentajes'),
('matematicas', 2, 'Álgebra', 'Expresiones algebraicas y ecuaciones.', 'Expresiones, Ecuaciones, Sistemas'),
('matematicas', 3, 'Funciones', 'Modela, analiza y resuelve gráficas.', 'Lineales, Cuadráticas, Gráficas'),
('matematicas', 4, 'Geometría', 'Espacio, formas, áreas y medidas.', 'Plana, Espacial, Trigonometría'),
('matematicas', 5, 'Estadística y Probabilidad', 'Datos, análisis de tablas e incertidumbre.', 'Tablas y gráficas, Medidas, Probabilidad'),
('lectura', 1, 'Identificación de Información Local', 'Comprensión de frases, palabras clave y significado.', 'Significado, Contexto, Léxico'),
('lectura', 2, 'Articulación y Cohesión Textual', 'Estructura lógica, conectores y jerarquía.', 'Conectores, Coherencia, Párrafos'),
('lectura', 3, 'Reflexión y Valoración Crítica', 'Identifica la intención del autor y validez de argumentos.', 'Postura, Argumentos, Intención'),
('lectura', 4, 'Textos Continuos', 'Ensayos literarios, filosóficos e informativos.', 'Literario, Filosófico, Informativo'),
('lectura', 5, 'Textos Discontinuos', 'Lectura de infografías, cómics, avisos y tablas.', 'Caricaturas, Infografías, Publicidad'),
('ciencias', 1, 'Biología y Ecosistemas', 'Célula, herencia genética, evolución y ecología.', 'Genética, Evolución, Ecosistemas'),
('ciencias', 2, 'Física Mecánica y Ondas', 'Cinemática, fuerzas, termodinámica y ondas.', 'Cinemática, Fuerzas, Energía'),
('ciencias', 3, 'Química y Materia', 'Estructura atómica, enlaces, reacciones y pH.', 'Enlaces, Reacciones, Soluciones'),
('ciencias', 4, 'Ciencia, Tecnología y Sociedad', 'Impacto ambiental, sostenibilidad y salud.', 'Sostenibilidad, Tecnología, Salud'),
('ciencias', 5, 'Indagación y Método Científico', 'Planteamiento de hipótesis, variables y análisis de datos.', 'Hipótesis, Variables, Gráficos'),
('sociales', 1, 'Pensamiento Social e Histórico', 'Historia de Colombia y procesos globales contemporáneos.', 'Historia, Siglo XX, Geopolítica'),
('sociales', 2, 'Análisis de Perspectivas', 'Conflictos, actores involucrados y puntos de vista.', 'Conflictos, Actores, Perspectivas'),
('sociales', 3, 'Pensamiento Reflexivo y Sistémico', 'Modelos económicos, geografía y relaciones sociales.', 'Economía, Geografía, Sociedad'),
('sociales', 4, 'Constitución y Democracia', 'Estructura del Estado, derechos fundamentales y participación.', 'Constitución, Mecanismos, Derechos'),
('sociales', 5, 'Competencias Ciudadanas', 'Convivencia pacífica, pluralidad y resolución de dilemas.', 'Convivencia, Dilemas, Paz'),
('ingles', 1, 'Avisos y Emparejamiento (Partes 1 y 2)', 'Vocabulario contextual en lugares cotidianos.', 'Avisos, Lugares, Vocabulario'),
('ingles', 2, 'Conversaciones Cortas (Parte 3)', 'Respuestas comunicativas e interacción conversacional.', 'Diálogos, Interacción, Preguntas'),
('ingles', 3, 'Textos Incompletos (Partes 4 y 5)', 'Gramática fundamental y comprensión de lectura literal.', 'Gramática, Tiempos, Lectura'),
('ingles', 4, 'Lectura Inferencial (Parte 6)', 'Interpretación global de intenciones, detalles y opiniones.', 'Inferencia, Idea central, Detalles'),
('ingles', 5, 'Léxico y Gramática B1 (Parte 7)', 'Uso avanzado del idioma, conectores y preposiciones.', 'Conectores, Preposiciones, Nivel B1');
