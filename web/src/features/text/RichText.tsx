import { Link } from '@tanstack/react-router'
import { Fragment, useMemo } from 'react'
import { Ladder, LiftWord } from './Lifts'
import { type Block, readSpans, type Span } from './parse'

type Options = { links?: boolean }

function Spans({ spans, links = true }: { spans: Span[] } & Options) {
  return spans.map((span, index) => {
    if (span.kind === 'text') return <Fragment key={index}>{span.text}</Fragment>
    if (span.kind === 'lift') return <LiftWord key={index} lift={span.lift} />
    if (span.kind === 'mention')
      return links ? (
        <Link key={index} to="/@{$username}" params={{ username: span.username }} className="font-semibold underline decoration-current/40 underline-offset-[0.18em] hover:decoration-current">
          {span.text}
        </Link>
      ) : (
        <b key={index} className="font-semibold">{span.text}</b>
      )
    if (span.kind === 'link') {
      const label = span.text.replace(/^https?:\/\/(www\.)?/, '')
      return links ? (
        <a key={index} href={span.text} target="_blank" rel="nofollow ugc noopener noreferrer" className="underline underline-offset-[0.18em]">
          {label}
        </a>
      ) : (
        <Fragment key={index}>{label}</Fragment>
      )
    }
    const inner = <Spans spans={span.spans} links={links} />
    if (span.kind === 'bold') return <strong key={index} className="font-extrabold">{inner}</strong>
    if (span.kind === 'italic') return <em key={index}>{inner}</em>
    return <mark key={index} className="rounded-[0.2em] bg-current/20 box-decoration-clone px-[0.2em] text-inherit">{inner}</mark>
  })
}

export function RichLine({ text, links }: { text: string } & Options) {
  const spans = useMemo(() => readSpans(text), [text])
  return <Spans spans={spans} links={links} />
}

function RichBlock({ block, links }: { block: Block } & Options) {
  if (block.kind === 'ladder')
    return <Ladder rungs={block.rungs} label={({ label }) => <Spans spans={label} links={links} />} />
  if (block.kind === 'list') {
    const Tag = block.ordered ? 'ol' : 'ul'
    return (
      <Tag className={`grid gap-1.5 pl-[1.35em] ${block.ordered ? 'list-decimal' : 'list-[square]'} marker:opacity-60`}>
        {block.lines.map((spans, index) => (
          <li key={index}>
            <Spans spans={spans} links={links} />
          </li>
        ))}
      </Tag>
    )
  }
  const lines = block.lines.map((spans, index) => (
    <Fragment key={index}>
      {index > 0 && '\n'}
      <Spans spans={spans} links={links} />
    </Fragment>
  ))
  if (block.kind === 'title') return <h3 className="text-[1.5em]/[1.15] font-semibold tracking-[-0.03em]">{lines}</h3>
  if (block.kind === 'quote') return <blockquote className="border-l-4 border-current/40 pl-4 italic opacity-85">{lines}</blockquote>
  return <p>{lines}</p>
}

export function RichText({ blocks, links, className = '' }: { blocks: Block[]; className?: string } & Options) {
  return (
    <div className={`grid gap-[0.75em] whitespace-pre-line [overflow-wrap:anywhere] ${className}`}>
      {blocks.map((block, index) => (
        <RichBlock key={index} block={block} links={links} />
      ))}
    </div>
  )
}
