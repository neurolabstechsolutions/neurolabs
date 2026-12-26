export interface SubjectMeta {
  id: string;
  label: string;
  accent: string;
  softBg: string;
  border: string;
  icfesWeight: number;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'matematicas',
    label: 'Matemáticas',
    accent: '#1D4ED8',
    softBg: '#EFF6FF',
    border: '#BFDBFE',
    icfesWeight: 3,
  },
  {
    id: 'lectura',
    label: 'Lectura Crítica',
    accent: '#6D28D9',
    softBg: '#F5F3FF',
    border: '#DDD6FE',
    icfesWeight: 3,
  },
  {
    id: 'ciencias',
    label: 'Ciencias Naturales',
    accent: '#047857',
    softBg: '#ECFDF5',
    border: '#A7F3D0',
    icfesWeight: 3,
  },
  {
    id: 'sociales',
    label: 'Sociales y Ciudadanas',
    accent: '#B45309',
    softBg: '#FFFBEB',
    border: '#FDE68A',
    icfesWeight: 3,
  },
  {
    id: 'ingles',
    label: 'Inglés',
    accent: '#BE185D',
    softBg: '#FDF2F8',
    border: '#FBCFE8',
    icfesWeight: 1,
  },
  {
    id: 'general',
    label: 'General / Integral',
    accent: '#334155',
    softBg: '#F1F5F9',
    border: '#CBD5E1',
    icfesWeight: 3,
  },
];

export function getSubjectMeta(id: string): SubjectMeta {
  return SUBJECTS.find((s) => s.id === id) || SUBJECTS[5];
}
