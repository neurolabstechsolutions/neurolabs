export type Role = 'admin' | 'tutor' | 'estudiante';

export interface User {
  id: number;
  nombre_completo: string;
  documento: string;
  email: string;
  telefono: string;
  colegio: string;
  grado: string;
  especialidad: string;
  rol: Role;
  estado: 'activo' | 'inactivo';
  foto_url: string;
  fecha_registro?: string;
}

export interface DomainItem {
  id: number;
  modulo_id: string;
  numero_dominio: number;
  titulo: string;
  descripcion: string;
  tags: string;
}

export interface ResourceItem {
  id: number;
  titulo: string;
  tipo: 'archivo' | 'enlace';
  url_recurso: string;
  modulo_id: string;
  dominio_num: number;
  unidad: string;
  descargable: number;
  oculto_todos?: number;
  ocultos_count?: number;
  autor_nombre?: string;
  fecha_subida: string;
}

export interface VideoItem {
  id: number;
  titulo: string;
  modulo: string;
  semana: string;
  tipo_video: 'youtube' | 'vimeo' | 'directo';
  url_archivo: string;
  estado: 'activo' | 'inactivo';
  orden?: number;
  duracion_estimada: number;
  acceso: 'todos' | 'restringido';
  estudiantes_permitidos_json?: string;
  tutor_nombre?: string;
  cantidad_vistas?: number;
  tiempo_navegacion?: number;
  completado?: number;
}

export interface QuizQuestion {
  id?: number;
  pregunta: string;
  opcion_a: string;
  opcion_b: string;
  opcion_c: string;
  opcion_d: string;
  respuesta_correcta?: 'A' | 'B' | 'C' | 'D';
  valor_pregunta: number;
  imagen_url?: string;
}

export interface QuizItem {
  id: number;
  titulo: string;
  modulo: string;
  tiempo_limite: number;
  max_intentos: number;
  total_preguntas: number;
  mis_intentos: number;
  mi_mejor_puntaje: number | null;
  autor_nombre?: string;
  fecha_creacion: string;
}

export interface QuizSubmissionResult {
  quiz_titulo: string;
  modulo: string;
  puntaje: number;
  puntaje_icfes: number;
  peso_mod: number;
  aciertos: number;
  total_preguntas: number;
  intento_num: number;
  max_intentos: number;
  mejor_historico: number;
  tiempo_empleado: string;
  incorrectas: Array<{ pregunta: string; tu_respuesta: string; correcta: string }>;
}

export interface LiveClassItem {
  id: number;
  titulo: string;
  materia: string;
  descripcion: string;
  link_stream: string;
  tipo_stream: 'youtube' | 'jitsi' | 'meet' | 'zoom' | 'otro';
  estado: 'activo' | 'inactivo';
  tutor_nombre?: string;
  iniciada_en: string;
}

export interface ChatMsg {
  id: number;
  usuario_id: number;
  nombre_usuario: string;
  rol_usuario: string;
  mensaje: string;
  enviado_en: string;
}

export interface BuzonItem {
  id: number;
  estudiante_id: number;
  tutor_id: number;
  asunto: string;
  mensaje: string;
  respuesta: string;
  estado: 'pendiente' | 'respondido';
  fecha_creacion: string;
  fecha_respuesta?: string;
  tutor_nombre?: string;
  estudiante_nombre?: string;
  especialidad?: string;
  colegio?: string;
}
