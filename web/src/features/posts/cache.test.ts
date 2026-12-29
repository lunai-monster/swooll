import { QueryClient } from '@tanstack/react-query'
import { beforeEach, expect, it } from 'vitest'
import { homeKey } from '~/features/feed/keys'
import { profileKey } from '~/features/people/keys'
import { addComment, addPost, editPost, patchPost, removeComment, removePost } from './cache'
import { postKey } from './keys'
import type { Comment, Post } from './types'

const post = (id: string, more = {}) =>
  ({ id, visibility: 'public', respects_count: 0, comments_count: 0, user: { username: 'ana' }, ...more }) as Post
const comment = { id: 'c1', post_id: 'p1' } as Comment

let client: QueryClient
const feed = (explore = false) =>
  client.getQueryData<{ pages: { posts: Post[] }[] }>(homeKey(explore))!.pages.flatMap(({ posts }) => posts)
const thread = () => client.getQueryData<{ post: Post; comments: Comment[] }>(postKey('p1'))!

beforeEach(() => {
  client = new QueryClient()
  for (const explore of [false, true])
    client.setQueryData(homeKey(explore), { pages: [{ posts: [post('p1')] }, { posts: [post('p0')] }], pageParams: [null, 'x'] })
  client.setQueryData(profileKey('ana'), { posts: [post('p1')] })
  client.setQueryData(postKey('p1'), { post: post('p1'), comments: [] })
})

it('changes a post everywhere it appears', () => {
  patchPost(client, 'p1', () => ({ respects_count: 7 }))
  const profile = client.getQueryData<{ posts: Post[] }>(profileKey('ana'))!
  expect([feed()[0], feed(true)[0], profile.posts[0], thread().post].map((item) => item!.respects_count)).toEqual([7, 7, 7, 7])
})

it('adds a new post once and only where it belongs', () => {
  addPost(client, post('p2', { visibility: 'followers' }))
  addPost(client, post('p2', { visibility: 'followers' }))
  addPost(client, post('p0'))
  expect(feed().map(({ id }) => id)).toEqual(['p2', 'p1', 'p0'])
  expect(feed(true).map(({ id }) => id)).toEqual(['p1', 'p0'])
  removePost(client, 'p2')
  expect(feed().map(({ id }) => id)).toEqual(['p1', 'p0'])
})

it('edits a post everywhere and takes a closed one out of explore', () => {
  const edit = { id: 'p1', body: 'PR', edited_at: 'now' }
  editPost(client, { ...edit, visibility: 'public' })
  expect([feed()[0]!.body, feed(true)[0]!.body, thread().post.body]).toEqual(['PR', 'PR', 'PR'])
  editPost(client, { ...edit, visibility: 'private' })
  expect(feed()[0]!.visibility).toBe('private')
  expect(feed(true).map(({ id }) => id)).toEqual(['p0'])
})

it('counts a comment once when the answer and the event both arrive', () => {
  addComment(client, comment)
  addComment(client, comment, 1)
  addComment(client, comment)
  expect(thread().comments).toHaveLength(1)
  expect(feed()[0]!.comments_count).toBe(1)
  removeComment(client, 'p1', 'c1', 0)
  removeComment(client, 'p1', 'c1')
  expect(thread().comments).toHaveLength(0)
  expect(feed()[0]!.comments_count).toBe(0)
})
