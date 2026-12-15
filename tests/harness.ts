/**
 * Shared test harness: REAL Cordis `Context`, REAL `SessionStore`/`Session`,
 * REAL `ToolRuntime`, REAL `LocalJobRegistry`, REAL `Storage` hub + `DomainFacility`
 * from the 0.2.3-alpha.4 peers — plus a scriptable subprocess provider (a subclass
 * of the REAL `SubprocessRuntime`), a memory storage backend, a structural
 * commands registry, and a structurally complete fake agent. The CLI process
 * work is scripted data; the plugin contract, tool pipeline, job lifecycle,
 * and durable domain all run for real.
 *
 * @module dsh-test-drive/test/harness
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import AgentRegistry from '@deepseek-ai/dsh-agent'
import LocalJobRegistry from '@deepseek-ai/dsh-jobs-local'
import { buildSessionHeader, checkSessionLog, SessionId, type Session } from '@deepseek-ai/dsh-session'
import { ArraySessionData } from '@deepseek-ai/dsh-session-data'
import PersistedSessionDataService from '@deepseek-ai/dsh-session-data-persisted'
import SessionStore from '@deepseek-ai/dsh-session-store'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import {
  SubprocessRuntime,
  type SubprocessCollectedOutputs,
  type SubprocessHandle,
  type SubprocessOutcome,
  type SubprocessOutputReader,
  type SubprocessSpawnSpec,
} from '@deepseek-ai/dsh-subprocess'
import LocalSubprocessRuntime from '@deepseek-ai/dsh-subprocess-local'
import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import type { CommandDefinition, CommandDescriptor } from '@deepseek-ai/dsh-commands'
import { MemoryStorageBackend } from './helpers/memory-backend.ts'

/** One scripted process outcome, popped per spawn in order. */
export interface ScriptedSpawn {
  /** Scripted stdout text. */
  stdout?: string
  /** Scripted stderr text. */
  stderr?: string
  /** Scripted exit code (default 0). */
  exitCode?: number
  /** Never settle `done` — the stage's timeout/terminate path owns the outcome. */
  hang?: boolean
  /**
   * Files written into the spawn's `DSH_HOME` (paths relative to the home,
   * forward slashes) before the outcome settles — lets tests stage the
   * profile manifest and installed package that `dsh plugin add` would
   * have produced.
   */
  write?: Record<string, string>
}

/** A subprocess provider whose spawns answer from scripted stdout/exit facts. */
export class FakeSubprocessRuntime extends SubprocessRuntime {
  /** Remaining script, popped per spawn. */
  scripts: ScriptedSpawn[] = []
  /** Every spawn spec recorded, in order. */
  spawns: SubprocessSpawnSpec[] = []
  /** Terminate calls recorded, in order. */
  terminated: number[] = []

  constructor(ctx: Context, scripts: ScriptedSpawn[] = []) {
    super(ctx)
    this.scripts = [...scripts]
  }

  resolveExecutable(command: string): Promise<string> {
    return Promise.resolve(`C:\\Fake\\${command}.exe`)
  }

  async terminalEnvironment(): Promise<{ platform: 'windows' }> {
    return { platform: 'windows' }
  }

  spawn(spec: SubprocessSpawnSpec): SubprocessHandle {
    this.spawns.push(spec)
    const script = this.scripts.shift() ?? {}
    // The real provider rejects a pre-aborted spawn; mirror that so cancelled
    // pipelines fail fast instead of parking on a never-settling script.
    if (spec.signal?.aborted) {
      throw new Error(`aborted before spawn: ${String(spec.signal.reason ?? 'aborted')}`)
    }
    const home = spec.env?.DSH_HOME
    for (const [rel, content] of Object.entries(script.write ?? {})) {
      if (home === undefined) continue
      const target = resolve(home, ...rel.split('/'))
      if (!existsSync(target) && dirname(target) !== target) mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, content, 'utf8')
    }
    const stdout = script.stdout ?? ''
    const stderr = script.stderr ?? ''
    const exitCode = script.exitCode ?? 0
    const readerOf = (text: string): SubprocessOutputReader => ({
      readFrom: fromByte => ({ text: text.slice(fromByte), nextOffset: text.length, lossy: false }),
    })
    const collected: SubprocessCollectedOutputs = {
      stdout: readerOf(stdout),
      stderr: readerOf(stderr),
    }
    const outcome: SubprocessOutcome = { exitCode, signal: null }
    let settleDone: (outcome: SubprocessOutcome) => void = () => {}
    const done = script.hang === true
      ? new Promise<SubprocessOutcome>(resolve => { settleDone = resolve })
      : Promise.resolve(outcome)
    // The real provider escalates terminate on the spec's abort signal; the
    // fake mirrors that so timeout/abort paths can complete.
    const onAbort = (): void => { terminate() }
    spec.signal?.addEventListener('abort', onAbort, { once: true })
    const terminate = (): void => {
      this.terminated.push(7777)
      settleDone({ exitCode: null, signal: 'SIGTERM' })
    }
    const handle = {
      stdin: undefined,
      stdout: undefined,
      stderr: undefined,
      control: undefined,
      collected,
      done,
      terminate,
      waitForExit: async () => true,
    }
    return handle
  }

  spawnTerminal(): never {
    throw new Error('not used by tests')
  }
}

/** Structural commands registry: records registrations and dispatches handlers. */
export class FakeCommandsRuntime {
  readonly definitions = new Map<string, CommandDefinition>()
  readonly registered: string[] = []

  register(definition: CommandDefinition): () => void {
    this.definitions.set(definition.name, definition)
    this.registered.push(definition.name)
    return () => { this.definitions.delete(definition.name) }
  }

  list(): CommandDescriptor[] {
    return [...this.definitions.values()].map(def => ({
      name: def.name,
      description: def.description,
      ...def.input === undefined ? {} : { input: def.input },
    }))
  }
}

/** Build a structurally complete fake agent over a real session. */
export function makeAgent(session: Session, scopeCtx: Context): Agent {
  // 0.1.5-alpha.1 keeps the concrete inbox loop-internal and exposes only the
  // `Inbox` interface, so the stub is the contract itself (the shape of
  // `unsupportedInbox()` in the official agent-loop-testkit): empty pending
  // lists and mutation methods that throw, so a test that ever reaches for an
  // Inbox mutation fails loudly instead of silently doing nothing.
  const rejectInboxMutation = (): never => {
    throw new Error('this test Agent does not support Inbox mutations')
  }
  const fake = {
    id: session.id,
    options: { provider: 'deepseek', model: 'demo-model' },
    session,
    inbox: {
      nextTurn: [],
      nextStep: [],
      clear: rejectInboxMutation,
      append: rejectInboxMutation,
      prepend: rejectInboxMutation,
      replace: rejectInboxMutation,
      remove: rejectInboxMutation,
      splice: rejectInboxMutation,
    },
    status: 'idle' as const,
    ctx: scopeCtx,
    send: () => undefined,
    followup: () => undefined,
    steer: () => ({ outcome: Promise.resolve({ status: 'rejected' as const }) }),
    inject: () => undefined,
    cancel: () => undefined,
    runMaintenance: async <T>(task: (signal: AbortSignal) => Promise<T>) => task(new AbortController().signal),
    whenIdle: async () => undefined,
  }
  return fake as unknown as Agent
}

/** Harness assembly options. */
export interface HarnessOptions {
  /** Raw plugin config; the dshBin fake default keeps tests off the real CLI. */
  config?: Record<string, unknown>
  /** Scripted subprocess outcomes. */
  scripts?: ScriptedSpawn[]
  /** Mount the real jobs registry (default true). */
  jobs?: boolean
  /** Mount the storage/domain stack (default true). */
  storage?: boolean
  /** Mount the structural commands registry (default true). */
  commands?: boolean
  /** Mount the plugin under test (default true; false for manual-dep tests). */
  plugin?: boolean
  /** Use the REAL local subprocess provider instead of the scripted fake (default false). */
  localSubprocess?: boolean
}

/** Everything a mounted harness hands back to a test. */
export interface Harness {
  readonly ctx: Context
  readonly session: Session
  readonly agent: Agent
  readonly subprocess: SubprocessRuntime
  readonly commands: FakeCommandsRuntime
  readonly backend: MemoryStorageBackend
}

/** The fake dsh binary every harness config defaults to (no shim parsing). */
export const FAKE_DSH_BIN = '/fake/dsh.js'

/**
 * Create a store-owned session from array-backed data, preserving the removed
 * `ctx.sessions.create` contract (synchronous return, `session/created`
 * announced). The effect releases the store entry and the data on unload.
 * @param ctx - context owning the mounted `SessionStore`.
 * @param id - explicit session id (the new API has no auto-id).
 * @returns the entered and announced session.
 */
export function createSession(ctx: Context, id: SessionId): Session {
  const sessionData = ctx.get('sessionData')
  if (sessionData === undefined) throw new Error('harness: createSession requires the sessionData service (mount PersistedSessionDataService first)')
  const data = new ArraySessionData(checkSessionLog(id, buildSessionHeader(id), undefined, undefined, 'snapshot'), sessionData)
  const session = ctx.sessions.prepare(data, { mode: 'create' })
  ctx.effect(function* () {
    const detach = ctx.sessions.enter(session)
    try {
      ctx.sessions.announce(session)
    } catch (error) {
      detach()
      throw error
    }
    yield async () => {
      await data.close()
      detach()
    }
  }, 'test: createSession')
  return session
}

/**
 * Mount real session/tools/jobs/storage services, scripted subprocess and
 * commands providers, and this plugin.
 *
 * @param options - assembly options.
 * @returns the mounted harness.
 */
export async function mountHarness(options: HarnessOptions = {}): Promise<Harness> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  // 0.3: array data binds the creating `sessionData` service and the
  // projection registry (hence AgentRegistry) injects it; mount it first.
  await ctx.plugin(PersistedSessionDataService)
  // 0.2.2's AgentRegistry injects `sessionProjections`; the host composition
  // mounts session → session-projection → agent, so mirror that order here.
  await ctx.plugin(SessionProjectionRegistry)
  const session = createSession(ctx, SessionId('dsh-test-drive-harness'))
  session.append('turn/start', { turn: 1 })
  ctx.provide('systemPrompt', { tools: () => () => undefined, section: () => () => undefined } as never)
  await ctx.plugin(ToolRuntime)
  // 0.2.3's ToolRuntime resolves a raw call batch through the scope's selected
  // root; without one, every `tools.execute` rejects as unavailable.
  await ctx.plugin(NativeToolRegistry)

  if (options.jobs !== false) {
    await ctx.plugin(AgentRegistry)
    await ctx.plugin(LocalJobRegistry)
    ctx.jobs.attachController('test-harness')
  }

  const backend = new MemoryStorageBackend()
  if (options.storage !== false) {
    await ctx.plugin(Storage)
    ctx.storage.backend.register('memory', backend)
    const facility = new DomainFacility(ctx, { backend: 'memory', routes: {} })
    ctx.storage.mount('domain', facility)
    ctx.provide('storageDomain', facility)
  }

  const subprocess = options.localSubprocess === true ? new LocalSubprocessRuntime(ctx) : new FakeSubprocessRuntime(ctx, options.scripts ?? [])
  const commands = new FakeCommandsRuntime()
  if (options.commands !== false) ctx.provide('commands', commands)

  if (options.plugin !== false) {
    const plugin = await import('../src/index.ts')
    await ctx.plugin(plugin as unknown as import('@deepseek-ai/cordis').Plugin, {
      // The fake dshBin keeps scripted tests off the real CLI; the local
      // (real) subprocess mode must locate the actual `dsh` instead.
      ...(options.localSubprocess === true ? {} : { dshBin: FAKE_DSH_BIN }),
      ...options.config ?? {},
    })
  }

  // A scope-shaped context mirrors what the agent composition mounts in the
  // host, so `scopeOf` walks inside jobs-local the way production does.
  const agentCtx = ctx.plugin(() => {}).ctx
  const agent = makeAgent(session, agentCtx)
  // 0.3.0-rc.2 exposes enter() as the public registration primitive;
  // register() was removed from the AgentRegistry type surface.
  if (options.jobs !== false) ctx.agents.enter(agent)
  return { ctx, session, agent, subprocess, commands, backend }
}

/** Convenience: profileDir of a temp home the fake subprocess staged files into. */
export function stagedProfileDir(spawn: SubprocessSpawnSpec): string {
  const home = spawn.env?.DSH_HOME
  if (home === undefined) throw new Error('spawn carried no DSH_HOME')
  return join(home, 'profiles', 'headless')
}
