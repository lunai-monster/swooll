export const profilesKey = ['profile']
export const profileKey = (username: string) => [...profilesKey, username]
export const blockedKey = ['blocked']
export const peopleKey = (term: string) => ['people', term]
