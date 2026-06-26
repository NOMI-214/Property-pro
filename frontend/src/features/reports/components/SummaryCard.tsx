import { Card, CardContent } from '@/components/ui/card'

const COLOR_MAP = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  yellow: 'bg-yellow-50 text-yellow-600',
  red: 'bg-red-50 text-red-600',
  purple: 'bg-purple-50 text-purple-600',
  indigo: 'bg-indigo-50 text-indigo-600',
} as const

interface Props {
  title: string
  value: string | number
  sub?: string
  icon: React.ReactNode
  color?: keyof typeof COLOR_MAP
}

export default function SummaryCard({ title, value, sub, icon, color = 'blue' }: Props) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`p-3 rounded-xl ${COLOR_MAP[color]}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}
