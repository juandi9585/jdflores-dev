// Records the chess project's demo: the app on top, and below it a real AI assistant (Claude Code, headless)
// driving that same board through the app's MCP connector. Nothing is scripted but the user's two questions;
// the waits between events are cut afterwards, and nothing is reordered.
//
// Usage: node scripts/capture-ajedrez.mjs [es] [en]
// Needs `wrangler dev` running in ajedrez/worker (see its README): AUTH_DEV gives a throwaway "demo" user, so no
// real account, email or token is ever on screen. Also needs ffmpeg and the claude CLI on PATH.
import { chromium } from 'playwright'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'projects')
const RAW = process.env.CAPTURE_RAW || join(process.env.TEMP || '/tmp', 'capture-raw')
const BASE = process.env.AJEDREZ_URL || 'http://localhost:8787' // localhost, not 127.0.0.1: the session cookie is Secure
const PGN = '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6'
const SCALE = 2 // the chat has to stay legible on a phone, so the 390px stage is recorded at twice its size
const SIZE = { width: 390 * SCALE, height: 844 * SCALE }

const LANGS = {
  es: {
    file: 'ajedrez',
    head: 'Asistente de IA conectado por MCP',
    system:
      'Ayudas a un jugador aficionado con su tablero de ajedrez. Responde en español, en texto plano sin Markdown, con 18 palabras como máximo y notación española (R D T A C). Antes de responder sobre una posición, mírala y analízala. Señala en el tablero con una flecha la jugada que recomiendes. Cuando enseñes una variante, haz cada jugada en una llamada aparte, de una en una. No escribas ningún texto hasta haber terminado con todas las herramientas.',
    ask: ['Juego con blancas. ¿Puedo comer en e5 o pierdo la dama?', 'Enséñame en el tablero qué pasa si se come la dama.'],
  },
  en: {
    file: 'ajedrez-en',
    head: 'AI assistant connected over MCP',
    system:
      'You help an amateur player with their chess board. Always answer in English, whatever language the tools use, in plain text without Markdown, in 18 words at most. Before answering about a position, look at it and analyse it. Point at the move you recommend with an arrow on the board. When you show a line, play each move in its own call, one at a time. Write no text at all until every tool call is done.',
    ask: ["I'm White. Can I take on e5, or do I lose my queen?", 'Show me on the board what happens if they take the queen.'],
  },
}

// seconds kept on screen after each kind of event, and how far before its mark the cut starts
const HOLD = { user: 1.7, tool: 0.8, move: 1.25, text: 3.4 }
const LEAD = { user: 0.15, tool: 0.15, move: 0.6, text: 0.15 }

const stage = (lang, head, faces) => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${faces}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;background:#232120}
#s{width:390px;height:844px;transform:scale(${SCALE});transform-origin:0 0;display:flex;flex-direction:column;font:400 21px/1.3 'Nunito Sans',system-ui,sans-serif;color:#f2f0ec}
#b{height:844px;overflow:hidden;flex:none}#b.r{height:522px;padding-top:14px}
iframe{display:block;border:0;width:390px;height:844px}
h1{flex:none;font-size:18px;font-weight:700;line-height:1;padding:10px 22px;color:#e4eef7;background:#243443}
#c{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;gap:9px;padding:0 22px 34px;overflow:hidden}
.u{align-self:flex-end;max-width:92%;padding:7px 12px;border-radius:14px;background:#45423e}
.t{display:flex;flex-wrap:wrap;gap:6px}
.t span{padding:3px 8px;border-radius:6px;border:1px solid #436180;color:#e4eef7;font:16px/1.3 Consolas,ui-monospace,monospace}
#c>*{animation:e .25s cubic-bezier(.16,1,.3,1)}@keyframes e{from{opacity:0;transform:translateY(8px)}}
</style><div id="s"><div id="b"><iframe src="/"></iframe></div><h1>${head}</h1><div id="c"></div></div>
<script>
const c=document.getElementById('c')
window.say=(k,text)=>{
  if(k==='tool'){let g=c.lastElementChild;if(!g||g.className!=='t'){g=document.createElement('div');g.className='t';c.append(g)}
    const l=g.lastElementChild;if(l&&l.dataset.n===text){l.dataset.k=+l.dataset.k+1;l.textContent=text+' ×'+l.dataset.k;return}
    const s=document.createElement('span');s.dataset.n=text;s.dataset.k=1;s.textContent=text;g.append(s);return}
  const d=document.createElement('div');d.className=k==='user'?'u':'a';d.textContent=text;c.append(d)}
</script></html>`

/** The chip shows the tool's real name and, when short, its real argument. */
const chip = (name, input) => {
  const arg = name === 'mover' ? input.jugadas?.join(' ') : name === 'dibujar_flechas' ? input.flechas?.map((f) => `${f.desde}→${f.hasta}`).join(' ') : ''
  return arg ? `${name} ${arg}` : name
}

async function capture(lang) {
  const L = LANGS[lang]
  const dir = join(RAW, L.file)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })

  // the app's own typeface, so the panel belongs to the same screen
  const css = await (await fetch(BASE + /\/assets\/index-[^"]+\.css/.exec(await (await fetch(BASE)).text())[0])).text()
  const faces = css.match(/@font-face\s*{[^}]+}/g).join('')

  const user = `demo-${Date.now()}` // a fresh board and quota on every take
  // pages served by route.fulfill have no address, so Chrome would block their WebSocket to localhost
  const browser = await chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets'] })
  const t0 = Date.now()
  const ctx = await browser.newContext({ viewport: SIZE, serviceWorkers: 'block', recordVideo: { dir, size: SIZE } })
  // the app refuses to be framed; that header is dropped here, in this browser only
  await ctx.route(`${BASE}/`, async (r) => {
    const res = await r.fetch()
    const headers = res.headers()
    delete headers['content-security-policy']
    await r.fulfill({ response: res, headers })
  })
  await ctx.route(`${BASE}/escenario`, (r) => r.fulfill({ contentType: 'text/html', body: stage(lang, L.head, faces) }))
  const page = await ctx.newPage()
  page.setDefaultTimeout(6000)
  await page.goto(`${BASE}/api/login?volver=/&dev=${user}`)
  await page.goto(`${BASE}/escenario`, { waitUntil: 'networkidle' })

  // the user's own position, loaded through the app
  const app = page.frameLocator('iframe')
  await app.getByRole('button', { name: /Analizar una partida/ }).click()
  await app.getByRole('button', { name: 'Pegar PGN/FEN' }).click()
  await app.locator('dialog textarea').fill(PGN).catch(async (e) => { await page.screenshot({ path: join(dir, 'fail.png') }); throw e })
  await app.getByRole('button', { name: 'Cargar en el tablero' }).click()
  await app.getByRole('button', { name: 'Mejor jugada' }).click() // off: the only arrows are the assistant's
  await app.getByText('Sincronizado').or(app.getByText('Mueven')).first().waitFor()
  await page.evaluate(() => document.getElementById('b').classList.add('r'))
  await page.waitForTimeout(3000)

  const marks = []
  const log = []
  const show = async (kind, text, mark = kind) => {
    await page.evaluate(([k, x]) => window.say(k, x), [kind, text])
    marks.push({ mark, at: (Date.now() - t0) / 1000, text })
    log.push(`${kind}: ${text}`)
  }

  const mcp = { mcpServers: { ajedrez: { type: 'http', url: `${BASE}/mcp`, headers: { Authorization: `Bearer dev:${user}` } } } }
  writeFileSync(join(dir, 'mcp.json'), JSON.stringify(mcp))
  const ai = spawn('claude', ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', process.env.DEMO_MODEL || 'sonnet',
    '--mcp-config', 'mcp.json', '--strict-mcp-config', '--setting-sources', 'project', '--no-session-persistence', '--tools', '',
    '--allowedTools', 'mcp__ajedrez', '--system-prompt', L.system], { cwd: dir, stdio: ['pipe', 'pipe', 'inherit'] })
  const ask = async (text) => {
    await show('user', text)
    ai.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: text } }) + '\n')
  }

  const questions = [...L.ask]
  const calls = new Map()
  await ask(questions.shift())
  for await (const line of createInterface({ input: ai.stdout })) {
    const m = JSON.parse(line)
    const parts = Array.isArray(m.message?.content) ? m.message.content : []
    for (const x of parts) {
      if (x.type === 'tool_use') calls.set(x.id, x)
      if (x.type === 'text' && m.type === 'assistant' && x.text.trim()) await show('text', x.text.trim())
      if (x.type === 'tool_result') {
        const u = calls.get(x.tool_use_id)
        const name = u.name.replace('mcp__ajedrez__', '')
        if (x.is_error) throw new Error(`${name}: ${JSON.stringify(x.content)}`)
        await show('tool', chip(name, u.input), name === 'mover' || name === 'dibujar_flechas' ? 'move' : 'tool')
      }
    }
    if (m.type !== 'result') continue
    if (m.is_error) throw new Error(m.result)
    await page.waitForTimeout(4500) // time to read the answer
    if (questions.length) await ask(questions.shift())
    else {
      await app.getByRole('button', { name: 'Ver tablero' }).click() // the result card steps aside: the mate stays on the board
      marks.push({ mark: 'text', at: (Date.now() - t0) / 1000 })
      await page.waitForTimeout(4000)
      ai.stdin.end()
    }
  }
  await ctx.close() // flushes the webm
  await browser.close()
  writeFileSync(join(dir, 'log.txt'), log.join('\n'))
  console.log(`\n[${lang}]\n${log.join('\n')}`)

  // keep a beat after each event and drop the rest of the wait
  const keep = []
  for (const { mark, at } of marks) {
    const a = at - LEAD[mark]
    const b = at + HOLD[mark]
    const last = keep.at(-1)
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else keep.push([a, b])
  }
  const webm = join(dir, readdirSync(dir).find((f) => f.endsWith('.webm')))
  const mp4 = join(OUT, `${L.file}.mp4`)
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
  const sel = keep.map(([a, b]) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`).join('+')
  ff(['-i', webm, '-an', '-vf', `fps=30,select='${sel}',setpts=N/30/TB`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '32', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4])
  const total = keep.reduce((s, [a, b]) => s + b - a, 0)
  // the poster is the first answer, with the assistant's arrow on the board
  const first = marks.find((m) => m.mark === 'text').at + 2
  const poster = keep.reduce((s, [a, b]) => s + Math.max(0, Math.min(first, b) - a), 0)
  ff(['-ss', poster.toFixed(2), '-i', mp4, '-frames:v', '1', '-vf', 'scale=600:-2', '-q:v', '6', join(OUT, `${L.file}.jpg`)])
  console.log(`${L.file}: ${total.toFixed(1)}s, poster at ${poster.toFixed(1)}s`)
}

const args = process.argv.slice(2)
for (const l of args.length ? args : Object.keys(LANGS)) await capture(l)
