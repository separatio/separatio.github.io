// Runs the inline scripts of a built index.html against fake browser objects and
// checks where each address ends up. Usage: bun tools/redirect-test.mjs dist/index.html
const html = await Bun.file(process.argv[2]).text()
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  (m) => m[1]
)

function run(url, { stored, langs = ['en-US'] } = {}) {
  const u = new URL(url)
  let target = 'stays'
  const location = {
    hostname: u.hostname,
    pathname: u.pathname,
    search: u.search,
    hash: u.hash,
    protocol: u.protocol,
    port: u.port,
    replace: (to) => {
      target = to
    },
  }
  const window = {
    location,
    history: {
      replaceState: (_state, _title, path) => {
        const next = new URL(path, u.origin)
        location.pathname = next.pathname
        location.search = next.search
        location.hash = next.hash
      },
    },
  }
  const localStorage = {
    getItem: () => {
      if (stored === 'throw') throw new Error('storage unavailable')
      return stored ?? null
    },
  }
  const navigator = { languages: langs, language: langs[0] }
  for (const body of scripts) {
    new Function('window', 'localStorage', 'navigator', body)(
      window,
      localStorage,
      navigator
    )
  }
  return target
}

const site = 'https://separatio.github.io'
const ro = 'https://sqaa.eu/'
const en = 'https://sqaa.eu/en/'
const cases = [
  ['home, English browser', run(`${site}/`), en],
  ['home, Romanian browser', run(`${site}/`, { langs: ['ro-RO', 'en'] }), ro],
  [
    'home, stored en beats a Romanian browser',
    run(`${site}/`, { stored: 'en', langs: ['ro'] }),
    en,
  ],
  ['home, stored ro', run(`${site}/`, { stored: 'ro' }), ro],
  [
    'home, storage unavailable',
    run(`${site}/`, { stored: 'throw', langs: ['de', 'ro'] }),
    ro,
  ],
  ['home, other language', run(`${site}/`, { langs: ['de-DE'] }), en],
  ['home with a hash', run(`${site}/#experience`), en],
  ['home with a query', run(`${site}/?utm_source=x`), en],
  ['/index.html', run(`${site}/index.html`), en],
  ['/ro/', run(`${site}/ro/`), ro],
  ['/ro with stored en', run(`${site}/ro`, { stored: 'en' }), ro],
  ['/ro/index.html', run(`${site}/ro/index.html`), ro],
  ['/writing', run(`${site}/writing`), 'stays'],
  [
    'deep link through 404.html',
    run(`${site}/?/writing/compile-dream`),
    'stays',
  ],
  ['Romanian deep link through 404.html', run(`${site}/?/ro/writing`), 'stays'],
  ['home on localhost', run('http://localhost:5173/'), 'stays'],
]

let failed = 0
for (const [name, got, want] of cases) {
  if (got !== want) failed++
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${name}: ${got}`)
}
process.exit(failed ? 1 : 0)
