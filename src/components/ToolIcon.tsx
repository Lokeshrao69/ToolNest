import {
  Archive, Binary, Braces, Calculator, CaseSensitive, CheckCheck, Clock, Code, Dices, FileImage, FileText,
  Files, Film, Fingerprint, FoldHorizontal, Folder, Hash, Image, Images, KeyRound, LetterText, Link,
  LayoutGrid, ListOrdered, Lock, LockOpen, Minimize2, RotateCw, Stamp, Crop, Music, Percent, QrCode, Repeat, Scaling, Scissors, Shield, Sparkles, Type, Wifi,
  type LucideIcon,
} from 'lucide-react'
import type { CategoryId, IconName } from '@/registry/types'
import { cn } from '@/lib/cn'

const icons: Record<IconName, LucideIcon> = {
  'file-text': FileText, files: Files, scissors: Scissors, minimize: Minimize2, image: Image, images: Images,
  'file-image': FileImage, scaling: Scaling, repeat: Repeat, 'qr-code': QrCode, wifi: Wifi, braces: Braces,
  'check-check': CheckCheck, 'fold-horizontal': FoldHorizontal, archive: Archive, type: Type,
  'letter-text': LetterText, film: Film, music: Music, folder: Folder, code: Code, calculator: Calculator,
  sparkles: Sparkles, shield: Shield, 'case-sensitive': CaseSensitive, binary: Binary, 'key-round': KeyRound,
  fingerprint: Fingerprint, clock: Clock, link: Link, hash: Hash, percent: Percent, dices: Dices,
  'list-ordered': ListOrdered, 'rotate-cw': RotateCw, 'layout-grid': LayoutGrid, stamp: Stamp, crop: Crop, lock: Lock,
  'lock-open': LockOpen,
}

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const C = icons[name]
  return <C aria-hidden className={className} strokeWidth={1.75} />
}

export function IconTile({
  name,
  category,
  size = 'md',
  className,
}: {
  name: IconName
  category: CategoryId
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const box = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-xl' : 'h-10 w-10 rounded-[10px]'
  const ic = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5'
  return (
    <span className={cn('tile inline-flex shrink-0 items-center justify-center', `hue-${category}`, box, className)}>
      <Icon name={name} className={ic} />
    </span>
  )
}
