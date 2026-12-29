import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { homeKey, homesKey } from '~/features/feed/keys'
import { profileKey, profilesKey } from '~/features/people/keys'
import { postKey } from './keys'
import type { Comment, Post } from './types'

type Homes = InfiniteData<{ posts: Post[] }>
type Holder = { posts: Post[] }
type Thread = { post: Post; comments: Comment[] }
type Change = (posts: Post[]) => Post[]

function changeLists(client: QueryClient, change: Change) {
  client.setQueriesData<Homes>({ queryKey: homesKey }, (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ ...page, posts: change(page.posts) })) },
  )
  client.setQueriesData<Holder>({ queryKey: profilesKey }, (data) => data && { ...data, posts: change(data.posts) })
}

const changeThread = (client: QueryClient, id: string, change: (thread: Thread) => Thread) =>
  client.setQueryData<Thread>(postKey(id), (thread) => thread && change(thread))

const first = (posts: Post[], post: Post) => (posts.some(({ id }) => id === post.id) ? posts : [post, ...posts])

export function patchPost(client: QueryClient, id: string, change: (post: Post) => Partial<Post>) {
  const apply = (post: Post) => (post.id === id ? { ...post, ...change(post) } : post)
  changeLists(client, (posts) => (posts.some((post) => post.id === id) ? posts.map(apply) : posts))
  changeThread(client, id, (thread) => ({ ...thread, post: apply(thread.post) }))
}

export type Edit = Pick<Post, 'id' | 'body' | 'visibility' | 'edited_at'>

export function editPost(client: QueryClient, { id, body, visibility, edited_at }: Edit) {
  patchPost(client, id, () => ({ body, visibility, edited_at }))
  if (visibility === 'public') return
  client.setQueriesData<Homes>({ queryKey: homeKey(true) }, (data) =>
    data && { ...data, pages: data.pages.map((page) => ({ ...page, posts: page.posts.filter((post) => post.id !== id) })) },
  )
}

export const removeAuthor = (client: QueryClient, userId: string) =>
  changeLists(client, (posts) => (posts.some(({ user }) => user.id === userId) ? posts.filter(({ user }) => user.id !== userId) : posts))

export function addPost(client: QueryClient, post: Post) {
  for (const [key, data] of client.getQueriesData<Homes>({ queryKey: homesKey })) {
    const [newest, ...older] = data?.pages ?? []
    if (!data || !newest || (key[1] === true && post.visibility !== 'public')) continue
    if (data.pages.some(({ posts }) => posts.some(({ id }) => id === post.id))) continue
    client.setQueryData<Homes>(key, { ...data, pages: [{ ...newest, posts: first(newest.posts, post) }, ...older] })
  }
  client.setQueryData<Holder>(profileKey(post.user.username), (data) => data && { ...data, posts: first(data.posts, post) })
}

export const removePost = (client: QueryClient, id: string) =>
  changeLists(client, (posts) => (posts.some((post) => post.id === id) ? posts.filter((post) => post.id !== id) : posts))

export function addComment(client: QueryClient, comment: Comment, total?: number) {
  const known = client.getQueryData<Thread>(postKey(comment.post_id))?.comments.some(({ id }) => id === comment.id)
  if (!known) changeThread(client, comment.post_id, (thread) => ({ ...thread, comments: [comment, ...thread.comments] }))
  patchPost(client, comment.post_id, (post) => ({ comments_count: total ?? post.comments_count + (known ? 0 : 1) }))
}

export function removeComment(client: QueryClient, postId: string, id: string, total?: number) {
  const thread = client.getQueryData<Thread>(postKey(postId))
  const gone = thread !== undefined && !thread.comments.some((comment) => comment.id === id)
  changeThread(client, postId, (thread) => ({ ...thread, comments: thread.comments.filter((comment) => comment.id !== id) }))
  patchPost(client, postId, (post) => ({ comments_count: total ?? Math.max(0, post.comments_count - (gone ? 0 : 1)) }))
}
