import { FileSearch, PenTool, Scale, Archive, Settings } from 'lucide-react'

export const NAV_ITEMS = [
  {
    id: 'analysis',
    label: 'غرفة قراءة وتحليل القضايا',
    shortLabel: 'تحليل القضايا',
    description: 'قراءة المحاضر والأحكام واستخراج الثغرات والدفوع',
    icon: FileSearch,
  },
  {
    id: 'drafting',
    label: 'ورشة صياغة المذكرات والصحف',
    shortLabel: 'صياغة المذكرات',
    description: 'صياغة قضائية رصينة للمذكرات والصحف والعقود',
    icon: PenTool,
  },
  {
    id: 'research',
    label: 'الباحث القانوني الذكي',
    shortLabel: 'الباحث القانوني',
    description: 'نصوص القوانين المصرية ومبادئ محكمة النقض',
    icon: Scale,
  },
  {
    id: 'archive',
    label: 'أرشيف القضايا (حفظ محلي)',
    shortLabel: 'الأرشيف المحلي',
    description: 'القضايا والمذكرات والاستشارات المحفوظة',
    icon: Archive,
  },
  {
    id: 'settings',
    label: 'الإعدادات',
    shortLabel: 'الإعدادات',
    description: 'مفتاح Gemini API والبحث وتخصيص المكتب',
    icon: Settings,
  },
]
