import { Check, ClipboardList, FileCheck, FileDown, FileText, Headset, Radio, Video } from 'lucide-react'

// Preset course-highlight icons (theme.md §5.7), matching App\Enums\FeatureIcon.
export const FEATURE_ICON_COMPONENTS = {
  live: Radio,
  exam: ClipboardList,
  sheet: FileText,
  solve: FileCheck,
  video: Video,
  pdf: FileDown,
  support: Headset,
  check: Check,
}
