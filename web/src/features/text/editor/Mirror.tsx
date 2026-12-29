import { Fragment, memo } from 'react'
import { MARKER, readLine, type Span } from '../parse'

const LOOK = {
  bold: 'faux-bold',
  italic: 'italic',
  mark: 'rounded-sm bg-glow/30',
}

function Inked({ spans }: { spans: Span[] }) {
  return spans.map((span, index) => {
    if (span.kind === 'text') return <Fragment key={index}>{span.text}</Fragment>
    if (span.kind === 'lift')
      return (
        <span key={index} className="lit rounded-sm bg-glow text-page shadow-[0_0_0_2px_var(--color-glow)]">
          {span.text}
        </span>
      )
    if ('text' in span) return <span key={index} className="text-glow">{span.text}</span>
    return (
      <span key={index} className={LOOK[span.kind]}>
        <span className="opacity-35">{MARKER[span.kind]}</span>
        <Inked spans={span.spans} />
        <span className="opacity-35">{MARKER[span.kind]}</span>
      </span>
    )
  })
}

const LINE = { title: 'faux-bold text-ice', quote: 'italic opacity-75', bullet: '', number: '', plain: '' }

export const Mirror = memo(function Mirror({ text }: { text: string }) {
  return text.split('\n').map((source, index) => {
    const { kind, marker, spans } = readLine(source)
    return (
      <Fragment key={index}>
        {index > 0 && '\n'}
        <span className={LINE[kind]}>
          {marker && <span className="text-glow">{marker}</span>}
          <Inked spans={spans} />
        </span>
      </Fragment>
    )
  })
})
