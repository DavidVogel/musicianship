import { allSkills, unitOne } from './skills.js'
import { pendingWrites } from './progress.js'
import { historyDepth } from './mastery.js'

const panel = document.querySelector('#account')
const names = { google: 'Google', github: 'GitHub', apple: 'Apple', facebook: 'Facebook' }
let active = null
const columns = 'skill_id,first_checked_at,first_pitch,first_rhythm,first_identification,first_placement,self_assessment,measure_count,completed'
const skillIds = allSkills.map(skill => skill.id)

// The Progress tab reads each skill's recent attempts from here.
let progress = { status: 'loading' }
let progressListener = () => {}
export function onProgress(listener) {
  progressListener = listener
  listener(progress)
}
function setProgress(next) {
  progress = next
  progressListener(progress)
}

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
// Records queued before skills were named belong to Unit 1.1.
function recordSkill(record) {
  return record.skill ?? ('identified' in record ? unitOne.staff.id : unitOne.singing.id)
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
        account.stale.add(recordSkill(record))
        if (active !== account) return
      }
      const { data, count } = await account.client.from('practice_attempts')
        .select(columns, { count: 'exact' })
        .eq('user_id', account.id).in('skill_id', skillIds)
        .order('first_checked_at', { ascending: false }).limit(5).throwOnError()
      if (active !== account) return
      account.status.textContent = count ? count + (count === 1 ? ' practice attempt saved.' : ' practice attempts saved.') : 'Your first practice result will appear here.'
      // Mastery looks at each skill's own recent attempts, so a busy skill cannot crowd out the rest.
      const stale = [...account.stale]
      const fetched = await Promise.all(stale.map(id => account.client.from('practice_attempts').select(columns)
        .eq('user_id', account.id).eq('skill_id', id)
        .order('first_checked_at', { ascending: false }).limit(historyDepth).throwOnError()))
      if (active !== account) return
      stale.forEach((id, index) => {
        account.history.set(id, fetched[index].data)
        account.stale.delete(id)
      })
      account.loaded = true
      setProgress({ status: 'ready', history: account.history, recent: data })
    } while (account.again)
  } catch {
    if (active === account) {
      account.status.textContent = account.pending.list().size ? 'Progress is waiting to sync. Check your connection and retry.' : 'Your practice history could not be loaded.'
      account.retry.hidden = false
      if (!account.loaded) setProgress({ status: 'error' })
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
      setProgress({ status: 'off' })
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
        setProgress({ status: 'guest' })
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
      heading.textContent = 'Signed in' + (user.email ? ' · ' + user.email : '')
      panel.prepend(heading)
      status.textContent = 'Loading practice history…'
      const account = { client, id: user.id, status, history: new Map(), stale: new Set(skillIds), pending: pendingWrites(() => window.localStorage, user.id) }
      active = account
      setProgress({ status: 'loading' })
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
    // Another device may have added attempts to any skill.
    const refresh = () => {
      if (!active) return
      for (const id of skillIds) active.stale.add(id)
      void sync(active)
    }
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  } catch {
    setProgress({ status: 'guest' })
    panel.replaceChildren('You can keep practicing. Sign-in is unavailable. ', action('Retry sign-in', () => void startAccount(resetLesson)))
  }
}
