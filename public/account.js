import { allSkills } from './skills.js'
import { describeAttempt, pendingWrites } from './progress.js'

const panel = document.querySelector('#account')
const names = { google: 'Google', github: 'GitHub', apple: 'Apple', facebook: 'Facebook' }
let active = null

export function currentLearner() { return active?.id }
export function saveResult(record) {
  if (!active || record.learner !== active.id) return
  active.pending.add(record)
  void sync(active)
}

function action(label, handler) {
  const button = document.createElement('button')
  button.className = 'btn'
  button.type = 'button'
  button.textContent = label
  button.addEventListener('click', handler)
  return button
}

function recordMethod(record) {
  // Singing responses queued before keyboard practice have no skill argument.
  if ('assessment' in record) return record.skill ? 'record_performance' : 'record_sight_singing'
  // Unit 1.1 staff rounds, and any queued before later units existed, name no skill.
  if ('identified' in record) return record.skill ? 'record_notation' : 'record_staff_reading'
  return 'record_attempt'
}

async function sync(account) {
  if (account !== active) return
  if (account.busy) {
    account.again = true
    return
  }
  account.busy = true
  account.retry.hidden = true
  try {
    do {
      account.again = false
      for (const [key, record] of account.pending.list()) {
        await account.client.rpc(recordMethod(record), record).throwOnError()
        account.pending.acknowledge(key)
        if (active !== account) return
      }
      const { data, count } = await account.client.from('practice_attempts')
        .select('skill_id,first_checked_at,first_pitch,first_rhythm,first_identification,first_placement,self_assessment,measure_count,completed', { count: 'exact' })
        .eq('user_id', account.id).in('skill_id', allSkills.map(skill => skill.id))
        .order('first_checked_at', { ascending: false }).limit(5).throwOnError()
      if (active !== account) return
      account.status.textContent = count ? count + (count === 1 ? ' practice attempt saved.' : ' practice attempts saved.') : 'Your first practice result will appear here.'
      account.list.replaceChildren(...data.map(row => {
        const item = document.createElement('li')
        const when = new Date(row.first_checked_at).toLocaleDateString()
        item.textContent = when + ' · ' + describeAttempt(row)
        return item
      }))
    } while (account.again)
  } catch {
    if (active === account) {
      account.status.textContent = account.pending.list().size ? 'Progress is waiting to sync. Check your connection and retry.' : 'Your practice history could not be loaded.'
      account.retry.hidden = false
    }
  } finally {
    account.busy = false
  }
}

export async function startAccount(resetLesson) {
  try {
    const response = await fetch('./config.json', { cache: 'no-store' })
    if (!response.ok) throw Error()
    const config = await response.json()
    if (!config) {
      panel.textContent = 'Local preview · Practice history is off.'
      return
    }
    if (!window.supabase) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'vendor/supabase.js'
        script.onload = resolve
        script.onerror = reject
        document.head.append(script)
      })
    }
    const client = window.supabase.createClient(config.url, config.key, { auth: { flowType: 'pkce' } })
    const callback = new URL(location.href)
    const returning = callback.searchParams.has('code') || callback.searchParams.has('error') || callback.hash.includes('error=')
    let initialized = false
    client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      if (initialized && user?.id === active?.id) return
      const changedLearner = user?.id !== active?.id
      initialized = true
      active = null
      if (changedLearner) resetLesson()
      const status = document.createElement('p')
      status.setAttribute('role', 'status')
      const controls = document.createElement('div')
      controls.className = 'row'
      panel.replaceChildren(status, controls)
      if (!user) {
        status.textContent = returning && !panel.dataset.signedIn ? 'Sign-in did not finish. Choose a provider to try again.' : 'Practicing as a guest. Sign in to save future results across devices.'
        for (const provider of config.providers) {
          controls.append(action('Continue with ' + names[provider], async () => {
            try {
              const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: new URL('./', location.href).href } })
              if (error) throw error
            } catch { status.textContent = 'Sign-in could not start. Please try again.' }
          }))
        }
        return
      }
      panel.dataset.signedIn = 'true'
      const heading = document.createElement('strong')
      heading.textContent = 'Practice history' + (user.email ? ' · ' + user.email : '')
      panel.prepend(heading)
      status.textContent = 'Loading practice history…'
      const list = document.createElement('ul')
      list.setAttribute('aria-label', 'Recent practice attempts')
      panel.insertBefore(list, controls)
      const account = { client, id: user.id, status, list, pending: pendingWrites(() => window.localStorage, user.id) }
      active = account
      account.retry = action('Retry sync', () => void sync(account))
      account.retry.hidden = true
      controls.append(account.retry, action('Sign out', async () => {
        try {
          const { error } = await client.auth.signOut({ scope: 'local' })
          if (error) throw error
        } catch { status.textContent = 'Sign-out did not finish. Please try again.' }
      }))
      // Leave the auth callback before making a request that needs the session lock.
      setTimeout(() => void sync(account), 0)
    })
    const refresh = () => { if (active) void sync(active) }
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  } catch {
    panel.replaceChildren('You can keep practicing. Sign-in is unavailable. ', action('Retry sign-in', () => void startAccount(resetLesson)))
  }
}
