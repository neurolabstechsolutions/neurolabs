import {
  ArrowLeftRight,
  Calculator,
  FileCheck2,
  FileCode2,
  FileDown,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  Hash,
  Layers,
  PenTool,
  RotateCw,
  Scale,
  Scissors,
  Stamp,
  Trash2,
} from 'lucide-react';

export interface ToolIconMeta {
  Icon: typeof Layers;
  bg: string;
  fg: string;
}

export const TOOL_ICONS: Record<string, ToolIconMeta> = {
  'unir-pdf': { Icon: Layers, bg: 'bg-[#EAF4EE]', fg: 'text-[#0F5132]' },
  'dividir-pdf': { Icon: Scissors, bg: 'bg-[#FEF3C7]', fg: 'text-[#B45309]' },
  'eliminar-paginas-pdf': { Icon: Trash2, bg: 'bg-[#FEE2E2]', fg: 'text-[#B91C1C]' },
  'ordenar-pdf': { Icon: ArrowLeftRight, bg: 'bg-[#E0E7FF]', fg: 'text-[#3730A3]' },
  'comprimir-pdf': { Icon: FileDown, bg: 'bg-[#DCFCE7]', fg: 'text-[#15803D]' },
  'pdf-a-word': { Icon: FileType2, bg: 'bg-[#DBEAFE]', fg: 'text-[#1D4ED8]' },
  'word-a-pdf': { Icon: FileSpreadsheet, bg: 'bg-[#E0F2FE]', fg: 'text-[#0369A1]' },
  'pdf-a-jpg': { Icon: FileImage, bg: 'bg-[#FCE7F3]', fg: 'text-[#BE185D]' },
  'imagen-a-pdf': { Icon: FileImage, bg: 'bg-[#FFEDD5]', fg: 'text-[#C2410C]' },
  'pdf-a-markdown': { Icon: FileCode2, bg: 'bg-[#F3E8FF]', fg: 'text-[#6D28D9]' },
  'rotar-pdf': { Icon: RotateCw, bg: 'bg-[#F3E8FF]', fg: 'text-[#7E22CE]' },
  'numerar-paginas-pdf': { Icon: Hash, bg: 'bg-[#ECFEFF]', fg: 'text-[#0E7490]' },
  'marca-de-agua-pdf': { Icon: Stamp, bg: 'bg-[#FEF9C3]', fg: 'text-[#A16207]' },
  'firmar-pdf': { Icon: PenTool, bg: 'bg-[#E0F2FE]', fg: 'text-[#0369A1]' },
  'cuenta-de-cobro-colombia': { Icon: FileText, bg: 'bg-[#EAF4EE]', fg: 'text-[#0F5132]' },
  'certificado-laboral-colombia': { Icon: FileCheck2, bg: 'bg-[#D1FAE5]', fg: 'text-[#047857]' },
  'derecho-de-peticion-colombia': { Icon: Scale, bg: 'bg-[#FEF3C7]', fg: 'text-[#92400E]' },
  'calculadora-liquidacion-colombia': { Icon: Calculator, bg: 'bg-[#F1F5F9]', fg: 'text-[#0F172A]' },
};

export function getToolIcon(slug: string): ToolIconMeta {
  return TOOL_ICONS[slug] || { Icon: FileText, bg: 'bg-[#F1F5F9]', fg: 'text-[#181A1B]' };
}
