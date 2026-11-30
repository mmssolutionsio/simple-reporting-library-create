// npm create @simple-reporting@alpha <folder> [--livingdocs <pkg>|none] [--yes] [--no-install] [--no-git] [--local <dir>]
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import * as p from '@clack/prompts'

const templateDir = fileURLToPath(new URL('../template', import.meta.url))
const ownPackage = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

export function packageName(folder) {
  return basename(resolve(folder))
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
}

/** Writes project.livingdocs.alternative into the template srl.config.ts. */
export function setLivingdocsAlternative(configSource, alternative) {
  const value = alternative ? `'${alternative}'` : 'null'
  return configSource.replace(/alternative:\s*[^,\n}]+/, `alternative: ${value}`)
}

export function parseCliArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      livingdocs: { type: 'string' },
      yes: { type: 'boolean', short: 'y' },
      install: { type: 'boolean', default: true },
      'no-install': { type: 'boolean' },
      git: { type: 'boolean', default: true },
      'no-git': { type: 'boolean' },
      // local development: file: links to the local clones (see localPackage)
      local: { type: 'string' },
    },
  })
  return {
    folder: positionals[0],
    livingdocs: values.livingdocs,
    yes: !!values.yes,
    install: values.install && !values['no-install'],
    git: values.git && !values['no-git'],
    local: values.local,
  }
}

/**
 * --local <dir>: folder with the clones side by side (simple-reporting-library-core,
 * simple-reporting-library-livingdocs); the old monorepo layout (packages/core) still works.
 */
export function localPackage(local, name) {
  const dir = resolve(local)
  const monorepo = join(dir, 'packages', name)
  return existsSync(monorepo) ? monorepo : join(dir, `simple-reporting-library-${name}`)
}

/**
 * Version range of core/livingdocs, in lockstep with this package. When this package was
 * published under another name (package.json `srl.packages`, set by the GitHub Packages
 * workflow), the project gets an npm alias, so the code keeps importing `@simple-reporting/*`:
 * `"@simple-reporting/core": "npm:@acme/srl-core@^2.0.0"`.
 */
export function dependencySpec(key, own) {
  const range = `^${own.version}`
  const published = own.srl?.packages?.[key]
  return published ? `npm:${published}@${range}` : range
}

/** `npm create` argument of this package: @scope/create → @scope, @scope/create-x → @scope/x. */
export function createCommand(name) {
  const match = /^(@[^/]+)\/create(?:-(.+))?$/.exec(name)
  return match ? (match[2] ? `${match[1]}/${match[2]}` : match[1]) : name
}

export async function create(options) {
  const target = resolve(options.folder)
  if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} exists and is not empty.`)

  cpSync(templateDir, target, { recursive: true })
  // npm strips .gitignore from published packages
  if (existsSync(join(target, '_gitignore'))) renameSync(join(target, '_gitignore'), join(target, '.gitignore'))
  // VS Code: Some Sass finds `@use 'srl'` in the generated srl/ folder through the load path "."
  if (existsSync(join(target, '_vscode'))) renameSync(join(target, '_vscode'), join(target, '.vscode'))

  const pkgFile = join(target, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'))
  pkg.name = options.name ?? packageName(target)
  pkg.version = '0.0.1'
  for (const key of ['core', 'livingdocs']) {
    pkg.dependencies[`@simple-reporting/${key}`] = options.local
      ? `file:${localPackage(options.local, key)}`
      : dependencySpec(key, ownPackage)
  }
  if (options.livingdocs) pkg.dependencies[options.livingdocs] = 'latest'
  writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`)

  const configFile = join(target, 'srl.config.ts')
  writeFileSync(configFile, setLivingdocsAlternative(readFileSync(configFile, 'utf8'), options.livingdocs ?? null))

  const run = (cmd, args) => execFileSync(cmd, args, { cwd: target, stdio: 'inherit' })
  if (options.install) {
    run('npm', ['install'])
    run('npx', ['srl', 'add', 'components', '--defaults'])
  }
  if (options.git) {
    run('git', ['init', '-q'])
    run('git', ['add', '-A'])
    run('git', ['commit', '-q', '-m', 'init'])
  }
  return target
}

export async function main(argv) {
  const args = parseCliArgs(argv)
  p.intro(`@simple-reporting/create ${ownPackage.version}`)
  let folder = args.folder
  if (!folder) {
    if (args.yes) throw new Error(`Pass the project folder: npm create ${createCommand(ownPackage.name)}@alpha <folder>`)
    const answer = await p.text({ message: 'Project folder', placeholder: 'my-report' })
    if (p.isCancel(answer)) return p.cancel('Cancelled.')
    folder = answer
  }
  let livingdocs = args.livingdocs
  if (livingdocs === undefined && !args.yes) {
    const answer = await p.text({
      message: 'Alternative livingdocs package (npm name, empty for none)',
      placeholder: '@acme/livingdocs',
      defaultValue: '',
    })
    if (p.isCancel(answer)) return p.cancel('Cancelled.')
    livingdocs = answer.trim()
  }
  const target = await create({ ...args, folder, livingdocs: livingdocs && livingdocs !== 'none' ? livingdocs : null })
  p.outro(`Project created in ${target}\n\n  cd ${args.folder ?? folder}\n  npx srl data import <nswow preview zip>\n  npm run dev`)
}
