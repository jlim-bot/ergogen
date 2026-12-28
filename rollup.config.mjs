import pkg from './package.json' with { type: 'json' }
import json from '@rollup/plugin-json'
import commonjs from '@rollup/plugin-commonjs'
import esbuild from 'esbuild'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

// the svg helpers are resolved from this file, so .svg files can live anywhere
const require = createRequire(import.meta.url)
const svg_lib = require('./src/svg.js')
const svg_path = fileURLToPath(new URL('./src/svg.js', import.meta.url))

// rollup's commonjs plugin cannot initialize @jscad/csg: its modules read each other's
// prototypes while the cycle is still loading. esbuild emits one file that already ran that cycle.
const jscad_csg_id = '\0jscad-csg'
export const jscad_csg_plugin = () => ({
  name: 'jscad-csg',
  resolveId(id) {
    if (id == '@jscad/csg') return jscad_csg_id
  },
  async load(id) {
    if (id != jscad_csg_id) return null
    const built = await esbuild.build({
      entryPoints: [require.resolve('@jscad/csg')],
      bundle: true,
      format: 'esm',
      platform: 'browser',
      write: false,
      logLevel: 'silent'
    })
    const text = built.outputFiles[0].text
    const footer = 'export default require_csg();'
    if (!text.endsWith(footer + '\n') && !text.endsWith(footer)) {
      throw new Error('Unexpected @jscad/csg bundle shape')
    }
    return text.replace(footer, [
      'const jscad_csg = require_csg()',
      'export const CSG = jscad_csg.CSG',
      'export const CAG = jscad_csg.CAG',
      'export default jscad_csg'
    ].join('\n'))
  }
})

// turns .svg imports into ESM outline factories, with the same path extraction as bundle loading
export const svg_outline_plugin = () => {
  return {
    name: 'svg-outline-plugin',
    transform(code, id) {
      if (!id.endsWith('.svg')) return null
      const paths = svg_lib.extract(code, path.basename(id, '.svg'))
      return {
        code: [
          `import svg_lib from ${JSON.stringify(svg_path)}`,
          `const paths = ${JSON.stringify(paths)}`,
          'export default svg_lib.outline(paths)',
        ].join('\n'),
        map: {mappings: ''}
      }
    }
  }
}

export default {
  input: 'src/ergogen.js',
  external: ['makerjs', 'js-yaml', 'mathjs', 'kle-serial', 'jszip', 'hull'],
  output: {
    name: 'ergogen',
    file: 'dist/ergogen.js',
    format: 'umd',
    banner: `/*!\n * Ergogen v${pkg.version}\n * https://ergogen.xyz\n */\n`,
    globals: {
      'makerjs': 'makerjs',
      'js-yaml': 'jsyaml',
      'mathjs': 'math',
      'kle-serial': 'kle',
      'jszip': 'jszip',
      'hull': 'hull'
    }
  },
  plugins: [
    jscad_csg_plugin(),
    svg_outline_plugin(),
    json(),
    commonjs()
  ]
}