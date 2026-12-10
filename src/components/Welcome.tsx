import { ArrowUpRight, Braces, Lightbulb, ListTree, PenLine } from 'lucide-react'
import { StackIllustration } from './StackIllustration'

const starters = [
  {
    icon: ListTree,
    title: 'Explain a concept',
    description: 'Break down a complex topic',
    tone: 'amber',
    prompt: 'Explain how context caching works using a simple example.',
  },
  {
    icon: Braces,
    title: 'Write some code',
    description: 'Build or debug a snippet',
    tone: 'blue',
    prompt:
      'Write a TypeScript function that groups an array of objects by a given key. Explain how it works.',
  },
  {
    icon: Lightbulb,
    title: 'Brainstorm ideas',
    description: 'Explore a few new directions',
    tone: 'sage',
    prompt: 'Help me brainstorm five ideas for a small project I could build in a weekend.',
  },
  {
    icon: PenLine,
    title: 'Refine my writing',
    description: 'Give your words a second pass',
    tone: 'lavender',
    prompt: 'Help me make the following draft clearer and more concise:\n\n',
  },
]

export function Welcome({ onPrompt }: { onPrompt: (text: string) => void }) {
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <StackIllustration />
      <h1 id="welcome-title">How can I help you today?</h1>
      <p>Ask a question, explore an idea, or start with a prompt below.</p>
      <div className="starter-grid">
        {starters.map(({ icon: Icon, title, description, tone, prompt }) => (
          <button className="starter" key={title} onClick={() => onPrompt(prompt)}>
            <span className={`starter-icon ${tone}`}>
              <Icon size={20} strokeWidth={1.7} />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
            <ArrowUpRight size={14} className="starter-arrow" />
          </button>
        ))}
      </div>
    </section>
  )
}
