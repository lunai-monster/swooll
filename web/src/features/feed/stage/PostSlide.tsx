import { Link } from '@tanstack/react-router'
import { type Ref, useMemo, useRef } from 'react'
import { Dither } from '~/components/dither/Dither'
import type { Media } from '~/features/media/types'
import { Video } from '~/features/media/Video'
import type { Post } from '~/features/posts/types'
import { usePostChannel } from '~/features/posts/usePostChannel'
import { useSession } from '~/features/session/useSession'
import { plain, readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'
import type { Workout } from '~/features/workouts/types'
import { hash } from '~/lib/hash'
import { useNearby } from '~/lib/useNearby'
import { Byline } from './Byline'
import { Bars, Lift, NUMBER } from './Lift'
import { Slide } from './Slide'

const darkTone = (seed: string) => (hash(seed) % 2 ? 'tone-volt' : 'tone-night')

function size(length: number) {
  if (length <= 45) return 'text-[clamp(3.250rem,min(11vw,19dvh),13rem)] leading-[1.02] tracking-[-0.035em]'
  if (length <= 90) return 'text-[clamp(2.625rem,min(8vw,14.500dvh),9.500rem)] leading-[1.05] tracking-[-0.035em]'
  if (length <= 160) return 'text-[clamp(2.125rem,min(6vw,10.500dvh),7rem)] leading-[1.1] tracking-[-0.03em]'
  if (length <= 400) return 'text-[clamp(1.375rem,min(3.400vw,6dvh),3.750rem)] leading-[1.25] tracking-[-0.02em]'
  return 'text-[clamp(1.125rem,min(2.200vw,4dvh),2.250rem)] leading-[1.4] tracking-[-0.01em]'
}

type Near = { near: Ref<HTMLLIElement> }

function TextSlide({ post, near }: { post: Post } & Near) {
  const body = plain(post.body ?? '')
  const blocks = useMemo(() => readBlocks(post.body ?? ''), [post.body])
  const simple = body === post.body && blocks.every(({ kind }) => kind === 'paragraph')
  return (
    <Slide ref={near} morph={`post-${post.id}`} className={darkTone(post.id)}>
      <Link to="/p/$id" params={{ id: post.id }} className="flex min-h-0 flex-1 items-center py-6">
        {simple ? (
        <p
          className={`line-clamp-[12] pb-[0.1em] font-semibold text-pretty whitespace-pre-line [overflow-wrap:anywhere] ${size(body.length)} ${body.length > 160 ? 'max-w-[40em]' : ''}`}
        >
          {body.length <= 160
            ? body.split(/(\s+)/).map((word, index) =>
                word.trim() ? (
                  <span key={index} className="word" style={{ ['--i' as string]: index }}>
                    {word}
                  </span>
                ) : (
                  word
                ),
              )
            : body}
        </p>
        ) : (
          <RichText
            blocks={blocks}
            links={false}
            className="max-h-full w-full max-w-[60rem] overflow-hidden text-[clamp(1.250rem,min(3vw,4.500dvh),2.750rem)] leading-[1.25] font-medium tracking-[-0.02em]"
          />
        )}
      </Link>
      <Byline post={post} />
    </Slide>
  )
}

function Photos({ post, media }: { post: Post; media: Media[] }) {
  const { t } = useSession()
  return (
    <div data-morph={`post-${post.id}`} className="flex size-full snap-x snap-mandatory gap-2 overflow-x-auto rounded-card [scrollbar-width:none]">
      {media.map((item) => {
        const label = item.alt ?? t('post.media', { name: post.user.name })
        const shape = `h-full shrink-0 snap-start rounded-card object-cover ${media.length > 1 ? 'w-[92%]' : 'w-full'}`
        return item.kind === 'video' ? (
          <Video key={item.id} media={item} label={label} className={shape} />
        ) : (
          <Link key={item.id} to="/p/$id" params={{ id: post.id }} className="contents">
            <img src={item.url!} alt={label} className={shape} />
          </Link>
        )
      })}
    </div>
  )
}

function MediaSlide({ post, media, near }: { post: Post; media: Media[] } & Near) {
  return (
    <Slide ref={near} className="gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-8">
      <div className="min-h-0 flex-1 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Photos post={post} media={media} />
      </div>
      <div className="grid gap-6 lg:col-start-1 lg:row-start-1 lg:self-end">
        {post.workout && <Lift workout={post.workout} className="figure block text-6xl lg:text-7xl" />}
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 pb-[0.1em] prose text-xl/snug lg:line-clamp-6 lg:text-[clamp(1.750rem,3.300vw,4rem)]/[1.1] lg:font-semibold lg:tracking-[-0.03em]">
              {plain(post.body)}
            </p>
          </Link>
        )}
      </div>
      <Byline post={post} />
    </Slide>
  )
}

function WorkoutSlide({ post, workout, near }: { post: Post; workout: Workout } & Near) {
  const heaviest = Math.max(0, ...workout.sets.map((set) => set.weight_kg))
  return (
    <Slide ref={near} morph={`workout-${workout.id}`}>
      <Dither frame="screen"
        kind="vortex"
        seed={workout.id}
        level={heaviest / 200}
        moving
        nova={workout.sets.some((set) => set.is_pr && set.weight_kg === heaviest)}
        at={[0.76, 0.36]}
        clear="half top bottom"
        className="absolute inset-0 -z-10"
      />
      <div className="grid flex-1 content-end gap-5 pb-6 lg:grid-cols-2 lg:items-end lg:gap-8">
        <div className="grid gap-5">
        <Lift workout={workout} className={`${NUMBER} mt-3`} />
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 max-w-[26em] prose text-xl/snug md:text-3xl/snug">
              {plain(post.body)}
            </p>
          </Link>
        )}
        </div>
        <Bars workout={workout} />
      </div>
      <Byline post={post} />
    </Slide>
  )
}

export function PostSlide({ post }: { post: Post }) {
  const ref = useRef<HTMLLIElement>(null)
  const near = useNearby(ref)
  usePostChannel(post.id, near)
  const media = post.media.filter((item) => item.url)
  if (media.length > 0) return <MediaSlide post={post} near={ref} media={media} />
  if (post.workout) return <WorkoutSlide post={post} near={ref} workout={post.workout} />
  return <TextSlide post={post} near={ref} />
}
