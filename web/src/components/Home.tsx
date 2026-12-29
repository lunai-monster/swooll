import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useDeferredValue, useState } from 'react'
import { number, weight } from '~/lib/format'
import { homeQuery, peopleQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account, Workout } from '~/lib/types'
import { pick } from '~/lib/weight'
import { Avatar } from './Avatar'
import { Dither } from './Dither'
import { PostCard, PostTile } from './Post'
import { Search } from './Search'
import { Figure, Load } from './Workout'

function LiveCard({ workout, main = false }: { workout: Workout; main?: boolean }) {
  const { t, unit, locale } = useSession()
  const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
  return (
    <Link
      to="/w/$id"
      params={{ id: workout.id }}
      className={`relative isolate flex flex-col justify-end overflow-hidden ${main ? 'min-h-[min(38rem,78dvh)] flex-1 px-4 pb-8 md:px-8' : 'min-h-44 rounded-card border border-line p-4'}`}
    >
      <Dither
        kind="vortex"
        seed={workout.id}
        level={(last?.weight_kg ?? 0) / 200}
        at={main ? [0.76, 0.46] : undefined}
        clear={main ? 'half top' : 'bottom'}
        moving
        name={`art-${workout.id}`}
        className="absolute inset-0 -z-10"
      />
      <span className="flex items-center gap-3 font-semibold">
        <Avatar person={workout.user} className={main ? 'size-12 text-lg' : 'size-8 text-sm'} />
        {workout.user.name}
      </span>{' '}
      <span className={`led ${main ? 'mt-4 text-[clamp(6rem,17vw,16rem)]' : 'mt-2 text-4xl'}`}>
        {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
      </span>
      {last && (
        <>
          {' '}
          <span className={main ? 'mt-3 text-xl' : 'text-sm'}>
            × {last.reps}, {last.exercise.name}
          </span>
        </>
      )}
    </Link>
  )
}

function Live({ live }: { live: Workout[] }) {
  const { t } = useSession()
  const [first, ...others] = live
  return (
    <section className="relative">
      <h2 className={`absolute z-10 px-4 text-lg font-semibold md:px-8 ${first ? 'top-20' : 'bottom-14'}`}>
        <span className="inline-flex items-center gap-2.5">
          {first && <i className="beat size-2.5 rounded-full bg-white" />}
          {t('home.live')}
        </span>
      </h2>
      {first ? (
        <LiveCard workout={first} main />
      ) : (
        <div className="relative isolate flex h-80 items-end px-4 pb-6 md:px-8">
          <Dither kind="ridge" seed="rest" level={0.55} clear="left" moving className="absolute inset-0 -z-10" />
          <p>{t('home.nobody')}</p>
        </div>
      )}
      {others.length > 0 && (
        <ul className="grid gap-3 px-4 pt-3 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
          {others.map((workout) => (
            <li key={workout.id} className="grid">
              <LiveCard workout={workout} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Me({ account }: { account: Account }) {
  const { t, unit, locale } = useSession()
  const { data } = useSuspenseQuery(profileQuery(account.username))
  const records = [...data.records].sort((a, b) => b.weight_kg - a.weight_kg).slice(0, 5)
  return (
    <aside className="sticky top-6 self-start overflow-hidden rounded-card bg-volt p-6 max-lg:hidden">
      <Link to="/@{$username}" params={{ username: account.username }} className="block">
        <span className="display block text-4xl break-words">{account.name}</span>
        <span className="mt-2 block truncate opacity-85">@{account.username}</span>
      </Link>
      <div className="mt-10 flex gap-10">
        <Figure
          value={number(data.profile.followers_count, locale)}
          label={t('profile.followers', { count: data.profile.followers_count })}
        />
        <Figure value={number(data.profile.following_count, locale)} label={t('profile.followingCount')} />
      </div>
      {records.length > 0 && (
        <section className="mt-8 border-t border-white/30 pt-5">
          <h2 className="font-semibold">{t('profile.records')}</h2>
          <ul className="mt-2">
            {records.map((record) => (
              <li key={record.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate">{record.exercise.name}</span>
                <span className="font-semibold whitespace-nowrap">{weight(pick(record, unit), unit, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}

export function Timeline({ account }: { account: Account }) {
  const { t } = useSession()
  const { data } = useSuspenseQuery(homeQuery(false))
  return (
    <>
      <h1 className="sr-only">{t('nav.start')}</h1>
      <Live live={data.live} />
      <div className="grid gap-x-8 gap-y-10 px-4 pt-8 pb-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {data.posts.length > 0 ? (
          <div className="grid content-start gap-x-4 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">
            {data.suggested && (
              <p className="col-span-full max-w-[38ch] text-2xl/snug font-medium tracking-tight">{t('home.suggested')}</p>
            )}
            {data.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <section className="grid content-start justify-items-start gap-6 py-6">
            <p className="max-w-[24ch] text-3xl/tight font-medium tracking-tight">{t('home.empty')}</p>
            <Link to="/explore" className="btn btn-main">
              {t('nav.explore')}
            </Link>
          </section>
        )}
        <Me account={account} />
      </div>
    </>
  )
}

function People({ term }: { term: string }) {
  const { t } = useSession()
  const { data: people } = useQuery(peopleQuery(term))
  if (!people) return null
  if (people.length === 0) return <p className="text-xl">{t('search.none', { term })}</p>
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {people.map((person) => (
        <li key={person.id}>
          <Link to="/@{$username}" params={{ username: person.username }} className="flex items-center gap-3 hover:text-glow">
            <Avatar person={person} className="size-14 text-xl" />
            <span className="min-w-0">
              <span className="block truncate text-lg font-semibold">{person.name}</span>
              <span className="block truncate text-sm text-mute">@{person.username}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Discover() {
  const { t } = useSession()
  const { data } = useSuspenseQuery(homeQuery(true))
  const [term, setTerm] = useState('')
  const wanted = useDeferredValue(term.trim())
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-28">
      <h1 className="display mb-8 text-[clamp(3.500rem,11vw,10rem)]">{t('nav.explore')}</h1>
      <Search label={t('search.people')} value={term} onChange={setTerm} />
      <div className="mt-6">
        {wanted ? (
          <People term={wanted} />
        ) : data.posts.length === 0 ? (
          <p className="text-2xl">{t('home.quiet')}</p>
        ) : (
          <ul className="grid grid-flow-dense grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {data.posts.map((post, index) => (
              <li key={post.id} className={index % 7 === 0 ? 'col-span-2 row-span-2' : ''}>
                <PostTile post={post} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
