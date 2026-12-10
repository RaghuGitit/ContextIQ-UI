import { Box, ChevronDown } from 'lucide-react'
import { models } from '../config/appConfig'

export function ModelSelector({
  value,
  defaultModel,
  onChange,
}: {
  value: string
  defaultModel: string
  onChange: (value: string) => void
}) {
  return (
    <label className="model-select" title="Select chat model">
      <Box size={15} />
      <span>{value}</span>
      <ChevronDown size={13} />
      <select aria-label="Chat model" value={value} onChange={(e) => onChange(e.target.value)}>
        {models.map((name) => (
          <option key={name} value={name}>
            {name}
            {name === defaultModel ? ' (default)' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
