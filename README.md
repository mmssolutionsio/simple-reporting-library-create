# @simple-reporting/create

Creates a new Simple Reporting Library 2 project.

```bash
npm create @simple-reporting@alpha my-report
# options: --livingdocs <npm package>|none  --yes  --no-install  --no-git
```

It copies the project template, installs `@simple-reporting/core` and
`@simple-reporting/livingdocs`, installs the default livingdocs components and initialises git.

## GitHub Packages (multivisio)

The multivisio copy of this repository publishes this package as `@multivisio/create-simple-reporting-library`, core
and livingdocs as `@multivisio/simple-reporting-library-core` and `@multivisio/simple-reporting-library-livingdocs`
(`.github/workflows/publish-github-packages.yml`). One-time setup, `~/.npmrc` with a classic token
with `read:packages`:

```ini
@multivisio:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=<token>
```

```bash
npm create @multivisio/simple-reporting-library@alpha my-report
```

The workflow writes `srl.packages` into the published package.json; new projects then get npm
aliases, so the code keeps `@simple-reporting/*`:
`"@simple-reporting/core": "npm:@multivisio/simple-reporting-library-core@^<version>"`.

Local development against the clones (folder with `simple-reporting-library-core` and
`-livingdocs` side by side): `node index.mjs my-report --local ..`.
