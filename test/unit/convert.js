const fs = require('fs')
const os = require('os')
const path = require('path')
const {execFileSync} = require('child_process')
const yaml = require('js-yaml')
const m = require('makerjs')
const convert = require('../../src/convert')
const ergogen = require('../../src/ergogen')

describe('Convert', function() {

    this.timeout(120000)
    this.slow(120000)

    // the svg path is shifted into a viewBox and then read back by the svg importer,
    // which mirrors y, so a dxf point lands at (x - minX, y - maxY)
    const model_point = (point, low, high) => [point[0] - low[0], point[1] - high[1]]
    // the same shift on the page, before that mirror: svg y grows downward
    const page_point = (point, low, high) => [point[0] - low[0], high[1] - point[1]]

    const drawing = svg => {
        const view = svg.match(/viewBox="([^"]*)"/)
        const width = svg.match(/\bwidth="([0-9.]+)mm"/)
        const height = svg.match(/\bheight="([0-9.]+)mm"/)
        const paths = [...svg.matchAll(/\bd="([^"]*)"/g)].map(match => match[1])
        const model = paths.length ? m.importer.fromSVGPathData(paths.join(' ')) : {paths: {}}
        return {
            view: view ? view[1].split(/\s+/).map(Number) : null,
            width: width ? Number(width[1]) : null,
            height: height ? Number(height[1]) : null,
            model
        }
    }

    const lies_on = (model, point, tolerance) => {
        const probe = new m.paths.Circle(point, tolerance)
        let found = false
        m.model.walk(model, {
            onPath: walked => {
                const hit = m.path.intersection(probe, walked.pathContext)
                if (hit && hit.intersectionPoints && hit.intersectionPoints.length) found = true
            }
        })
        return found
    }

    const dxf = entities => {
        const body = ['0', 'SECTION', '2', 'ENTITIES']
        for (const entity of entities) {
            body.push('0', entity.type)
            if (entity.type == 'LINE') {
                body.push('10', entity.a[0], '20', entity.a[1], '11', entity.b[0], '21', entity.b[1])
            } else if (entity.type == 'CIRCLE') {
                body.push('10', entity.center[0], '20', entity.center[1], '40', entity.radius)
            } else {
                body.push(
                    '10', entity.center[0], '20', entity.center[1], '40', entity.radius,
                    '50', entity.start, '51', entity.end
                )
            }
        }
        body.push('0', 'ENDSEC', '0', 'EOF', '')
        return body.join('\n')
    }

    it('turns dxf lines, arcs, circles and holes into svg', function() {
        // a frame (outer rectangle, inner circle) plus a quarter arc and a line,
        // with header noise and a line that is not in the entities section
        const text = [
            '2', 'ORPHAN',
            '999', 'comment',
            '0', 'SECTION',
            '2', 'HEADER',
            '9', '$INSUNITS',
            '70', '4',
            '0', 'LINE',
            '10', '100', '20', '100', '11', '110', '21', '110',
            '0', 'ENDSEC',
            '0', 'SECTION',
            '2', 'TABLES',
            '0', 'TABLE',
            '2', 'LTYPE',
            '0', 'ENDTAB',
            '0', 'ENDSEC',
            '0', 'SECTION',
            '2', 'ENTITIES',
            '0', 'LINE',
            '10', '0', '20', '0', '11', '30', '21', '0',
            '0', 'LINE',
            '10', '30', '20', '0', '11', '30', '21', '20',
            '0', 'LINE',
            '10', '30', '20', '20', '11', '0', '21', '20',
            '0', 'LINE',
            '10', '0', '20', '20', '11', '0', '21', '0',
            '0', 'CIRCLE',
            '10', '15', '20', '10', '40', '4',
            '0', 'ARC',
            '10', '0', '20', '0', '40', '10', '50', '0', '51', '90',
            '0', 'TEXT',
            '1', 'ignored',
            '0', 'ENDSEC',
            '0', 'EOF',
            ''
        ].join('\n')
        const svg = convert.dxf_to_svg(text)
        const drawn = drawing(svg)
        // the stray header line at (100, 100) is not part of the drawing
        drawn.view.should.have.length(4)
        drawn.view[0].should.be.closeTo(0, 1e-6)
        drawn.view[1].should.be.closeTo(0, 1e-6)
        drawn.view[2].should.be.closeTo(30, 1e-3)
        drawn.view[3].should.be.closeTo(20, 1e-3)
        drawn.width.should.be.closeTo(30, 1e-3)
        drawn.height.should.be.closeTo(20, 1e-3)
        drawn.width.should.be.closeTo(drawn.view[2], 1e-6)
        drawn.height.should.be.closeTo(drawn.view[3], 1e-6)

        const low = [0, 0]
        const high = [30, 20]
        const on = point => lies_on(drawn.model, model_point(point, low, high), 0.02).should.equal(true)
        const off = point => lies_on(drawn.model, model_point(point, low, high), 0.02).should.equal(false)
        // rectangle
        on([15, 0])
        on([30, 10])
        on([15, 20])
        on([0, 10])
        // the quarter arc bows toward the origin; the corner of its chord does not lie on it
        on([10 * Math.cos(Math.PI / 4), 10 * Math.sin(Math.PI / 4)])
        off([10, 10])
        // hole: the circle is drawn, its centre is not
        on([19, 10])
        on([15, 14])
        on([11, 10])
        on([15, 6])
        off([15, 10])
        // a higher dxf y is higher on the page, so it has the smaller svg y
        const bottom = page_point([0, 0], low, high)
        const top = page_point([0, 20], low, high)
        top[1].should.be.below(bottom[1])

        // same bytes whether the dxf uses lf or crlf
        convert.dxf_to_svg(text.replace(/\n/g, '\r\n')).should.equal(svg)
    })

    it('normalizes dxf arc sweeps', function() {
        const around = (center, radius, angle) => [
            center[0] + radius * Math.cos(angle * Math.PI / 180),
            center[1] + radius * Math.sin(angle * Math.PI / 180)
        ]
        const arc = (start, end) => convert.dxf_to_svg(dxf([
            {type: 'ARC', center: [0, 0], radius: 10, start, end}
        ]))
        const check = (start, end, on_angle, off_angle, low, high) => {
            const drawn = drawing(arc(start, end))
            lies_on(drawn.model, model_point(around([0, 0], 10, on_angle), low, high), 0.05).should.equal(true)
            lies_on(drawn.model, model_point(around([0, 0], 10, off_angle), low, high), 0.05).should.equal(false)
            drawn.view[0].should.be.closeTo(0, 1e-6)
            drawn.view[1].should.be.closeTo(0, 1e-6)
            drawn.view[2].should.be.closeTo(high[0] - low[0], 1e-3)
            drawn.view[3].should.be.closeTo(high[1] - low[1], 1e-3)
            drawn.width.should.be.closeTo(drawn.view[2], 1e-6)
            drawn.height.should.be.closeTo(drawn.view[3], 1e-6)
        }
        // 90 degrees, the minor side of the circle: from (10, 0) to (0, 10)
        check(0, 90, 45, 225, [0, 0], [10, 10])
        // end angle wraps past 0; the short arc still passes through 0 and not through 180
        check(350, 10, 0, 180, [9.848078, -1.736482], [10, 1.736482])
        // a stated sweep longer than a full turn is the remaining partial arc, 10° to 40°
        check(10, 400, 25, 180, [7.660444, 1.736482], [9.848078, 6.427876])
        // a turn that closes is a circle, and every cardinal of it is drawn
        const circle = drawing(arc(15, 15))
        for (const angle of [0, 90, 180, 270]) {
            lies_on(circle.model, model_point(around([0, 0], 10, angle), [-10, -10], [10, 10]), 0.05).should.equal(true)
        }
        circle.view[2].should.be.closeTo(20, 1e-3)
        circle.view[3].should.be.closeTo(20, 1e-3)
        // an explicit circle entity, not only a full-turn arc
        const explicit = drawing(convert.dxf_to_svg(dxf([
            {type: 'CIRCLE', center: [5, -2], radius: 3}
        ])))
        explicit.view[2].should.be.closeTo(6, 1e-3)
        explicit.view[3].should.be.closeTo(6, 1e-3)
        lies_on(explicit.model, model_point([8, -2], [2, -5], [8, 1]), 0.05).should.equal(true)
        lies_on(explicit.model, model_point([5, -2], [2, -5], [8, 1]), 0.05).should.equal(false)
    })

    it('returns an empty svg for a dxf without geometry', function() {
        const svg = convert.dxf_to_svg('0\nEOF\n')
        svg.should.match(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg">/)
        svg.should.not.match(/<path/)
        svg.should.match(/<\/svg>$/)
    })

    it('keeps a bezier in the normal svg export', async function() {
        // quadratic from (0, 0) through control (10, 20) to (20, 0), closed by a line
        const result = await ergogen.process({
            points: {zones: {matrix: {}}},
            outlines: {curve: [{
                what: 'path',
                where: true,
                segments: [
                    {type: 'bezier', points: [{shift: [0, 0]}, {shift: [10, 20]}, {shift: [10, -20]}]},
                    {type: 'line', points: [{shift: [-20, 0]}]}
                ]
            }]}
        }, {svg: true})
        const curve = result.outlines.curve.svg.match(/Q\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)/)
        should.exist(curve)
        const [control_x, control_y, end_x, end_y] = curve.slice(1).map(Number)
        control_x.should.be.closeTo(10, 1e-3)
        control_y.should.be.closeTo(-10, 1e-3)
        end_x.should.be.closeTo(20, 1e-3)
        end_y.should.be.closeTo(10, 1e-3)
        result.outlines.curve.dxf.should.contain('ARC')
    })

    const semicircle = svg => {
        const drawn = drawing(svg)
        drawn.view[2].should.be.closeTo(19, 1e-2)
        drawn.view[3].should.be.closeTo(9.5, 1e-2)
        drawn.width.should.be.closeTo(drawn.view[2], 1e-3)
        drawn.height.should.be.closeTo(drawn.view[3], 1e-3)
        const low = [-9.5, 9.5]
        const high = [9.5, 19]
        lies_on(drawn.model, model_point([0, 19], low, high), 0.05).should.equal(true)
        lies_on(drawn.model, model_point([9.5, 9.5], low, high), 0.05).should.equal(true)
        lies_on(drawn.model, model_point([-9.5, 9.5], low, high), 0.05).should.equal(true)
        lies_on(drawn.model, model_point([0, 14], low, high), 0.05).should.equal(false)
    }

    it('converts a dxf file to svg', function() {
        const dxf_path = path.join(__dirname, '..', 'outlines', 'path___outlines_arc_dxf.dxf')
        const from_file = ergogen.dxf_to_svg(fs.readFileSync(dxf_path, 'utf8'))
        semicircle(from_file)
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ergogen-dxf-'))
        const cli = path.join(__dirname, '..', '..', 'src', 'cli.js')
        const svg_path = path.join(dir, 'path___outlines_arc_dxf.svg')
        execFileSync(process.execPath, [cli, dxf_path, '-o', dir], {cwd: path.join(__dirname, '..', '..')})
        semicircle(fs.readFileSync(svg_path, 'utf8'))
        const stale = path.join(dir, 'stale.txt')
        fs.writeFileSync(stale, 'leftover')
        execFileSync(process.execPath, [cli, dxf_path, '-o', dir, '--clean'], {cwd: path.join(__dirname, '..', '..')})
        fs.existsSync(stale).should.equal(false)
        semicircle(fs.readFileSync(svg_path, 'utf8'))
    })

    const read_stl = text => {
        text.should.match(/^solid ergogen\n/)
        text.should.match(/\nendsolid ergogen\n$/)
        const triangles = []
        for (const facet of text.split('facet normal').slice(1)) {
            const nums = facet.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g).map(Number)
            nums.should.have.length(12)
            triangles.push([nums.slice(3, 6), nums.slice(6, 9), nums.slice(9, 12)])
        }
        return triangles
    }

    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ]

    const mesh = text => {
        const triangles = read_stl(text)
        let volume = 0
        const min = [Infinity, Infinity, Infinity]
        const max = [-Infinity, -Infinity, -Infinity]
        const edges = new Map()
        const written = []
        for (const line of text.match(/vertex\s+\S+\s+\S+\s+\S+/g)) written.push(line.trim().split(/\s+/).slice(1))
        const add_edge = (a, b, na, nb) => {
            const ka = a.join(' ')
            const kb = b.join(' ')
            const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
            const edge = edges.get(key) || {count: 0, forward: 0, span: Infinity}
            edge.count++
            if (ka < kb) edge.forward++
            const span = Math.hypot(na[0] - nb[0], na[1] - nb[1], na[2] - nb[2])
            if (span < edge.span) edge.span = span
            edges.set(key, edge)
        }
        triangles.forEach(([a, b, c], index) => {
            volume += dot(a, cross(b, c)) / 6
            for (const point of [a, b, c]) {
                for (let axis = 0; axis < 3; axis++) {
                    min[axis] = Math.min(min[axis], point[axis])
                    max[axis] = Math.max(max[axis], point[axis])
                }
            }
            const tokens = [written[index * 3], written[index * 3 + 1], written[index * 3 + 2]]
            add_edge(tokens[0], tokens[1], a, b)
            add_edge(tokens[1], tokens[2], b, c)
            add_edge(tokens[2], tokens[0], c, a)
        })
        // every edge of a closed manifold is shared by two triangles, traversed in opposite directions.
        // "-0" is a different token from "0", so a negative zero left in the file is an open edge.
        let boundary = (text.match(/(?:^|\s)-0(?![.\d])/g) || []).length
        for (const edge of edges.values()) {
            if (edge.count != 2 || edge.forward != 1 || edge.span < 1e-5) boundary++
        }
        return {volume, min, max, boundary, triangles: triangles.length}
    }

    // odd number of forward hits means the point is inside the solid
    const inside = (triangles, origin) => {
        const direction = [0.73, 0.19, 0.41]
        let hits = 0
        for (const [v0, v1, v2] of triangles) {
            const edge1 = sub(v1, v0)
            const edge2 = sub(v2, v0)
            const pvec = cross(direction, edge2)
            const det = dot(edge1, pvec)
            if (Math.abs(det) < 1e-10) continue
            const inv = 1 / det
            const tvec = sub(origin, v0)
            const u = dot(tvec, pvec) * inv
            if (u < -1e-8 || u > 1 + 1e-8) continue
            const qvec = cross(tvec, edge1)
            const v = dot(direction, qvec) * inv
            if (v < -1e-8 || u + v > 1 + 1e-8) continue
            const t = dot(edge2, qvec) * inv
            if (t > 1e-8) hits++
        }
        return hits % 2 == 1
    }

    const bounds_near = (solid, min, max, tolerance=1e-6) => {
        for (let axis = 0; axis < 3; axis++) {
            solid.min[axis].should.be.closeTo(min[axis], tolerance)
            solid.max[axis].should.be.closeTo(max[axis], tolerance)
        }
    }

    it('extrudes a jscad case to a closed stl solid', async function() {
        const cube = {
            points: {zones: {matrix: {}}},
            outlines: {square: [{what: 'rectangle', where: true, size: [5, 5]}]},
            cases: {cube: [{name: 'square', extrude: 5}]}
        }
        const quiet = await ergogen.process(cube)
        should.equal(quiet.cases.cube.stl, undefined)
        quiet.cases.cube.jscad.should.contain('function main')
        const result = await ergogen.process(cube, {stl: true})
        result.cases.cube.jscad.should.equal(quiet.cases.cube.jscad)
        const solid = mesh(result.cases.cube.stl)
        bounds_near(solid, [-2.5, -2.5, 0], [2.5, 2.5, 5])
        solid.volume.should.be.closeTo(125, 1e-6)
        solid.boundary.should.equal(0)
        solid.triangles.should.equal(12)
        inside(read_stl(result.cases.cube.stl), [0, 0, 2.5]).should.equal(true)
        inside(read_stl(result.cases.cube.stl), [0, 0, 6]).should.equal(false)

        // a private case is still converted when an empty run is promoted to debug
        const hidden = await ergogen.process({
            points: {zones: {matrix: {}}},
            outlines: {_sq: [{what: 'rectangle', where: true, size: 4}]},
            cases: {_box: [{name: '_sq', extrude: 2}]}
        }, {stl: true})
        const box = mesh(hidden.cases._box.stl)
        bounds_near(box, [-2, -2, 0], [2, 2, 2])
        box.volume.should.be.closeTo(32, 1e-6)
        box.boundary.should.equal(0)
    })

    it('keeps curves, holes and rotated case geometry', async function() {
        const plate = {
            points: {zones: {matrix: {}}},
            outlines: {
                panel: [
                    {what: 'rectangle', where: true, size: [40, 20], corner: 5},
                    {what: 'circle', where: true, radius: 4, operation: 'subtract'}
                ],
                peg: [{what: 'circle', where: true, radius: 3}]
            },
            cases: {
                shell: [{name: 'panel', extrude: 4}],
                peg: [{name: 'peg', extrude: 8, rotate: [90, 0, 0], shift: [0, 4, 4]}]
            }
        }
        const plain = await ergogen.process(plate)
        should.equal(plain.outlines.panel.svg, undefined)
        plain.outlines.panel.dxf.should.contain('ARC')
        plain.outlines.panel.dxf.should.contain('CIRCLE')
        const result = await ergogen.process(plate, {svg: true, stl: true})
        plain.outlines.panel.dxf.should.equal(result.outlines.panel.dxf)
        plain.cases.shell.jscad.should.equal(result.cases.shell.jscad)

        const drawn = drawing(result.outlines.panel.svg)
        drawn.view[2].should.be.closeTo(40, 1e-3)
        drawn.view[3].should.be.closeTo(20, 1e-3)
        drawn.width.should.be.closeTo(40, 1e-3)
        drawn.height.should.be.closeTo(20, 1e-3)
        const low = [-20, -10]
        const high = [20, 10]
        const on = point => lies_on(drawn.model, model_point(point, low, high), 0.03).should.equal(true)
        const off = point => lies_on(drawn.model, model_point(point, low, high), 0.03).should.equal(false)
        on([0, 10])
        on([20, 0])
        on([15 + 5 * Math.cos(Math.PI / 4), 5 + 5 * Math.sin(Math.PI / 4)])
        off([20, 10])
        on([4, 0])
        on([0, 4])
        off([0, 0])

        const shell = mesh(result.cases.shell.stl)
        bounds_near(shell, [-20, -10, 0], [20, 10, 4], 1e-4)
        const expected_volume = 4 * (700 + 9 * Math.PI)
        shell.volume.should.be.closeTo(expected_volume, expected_volume * 0.01)
        shell.boundary.should.equal(0)
        const shell_tris = read_stl(result.cases.shell.stl)
        inside(shell_tris, [0, 7, 2]).should.equal(true)
        inside(shell_tris, [0, 0, 2]).should.equal(false)
        inside(shell_tris, [19.2, 9.2, 2]).should.equal(false)

        // the peg is a z cylinder rotated 90 degrees about x, then shifted by [0, 4, 4]
        const peg = mesh(result.cases.peg.stl)
        bounds_near(peg, [-3, -4, 1], [3, 4, 7], 1e-4)
        peg.volume.should.be.closeTo(Math.PI * 9 * 8, Math.PI * 9 * 8 * 0.01)
        peg.boundary.should.equal(0)
        const peg_tris = read_stl(result.cases.peg.stl)
        inside(peg_tris, [0, 0, 4]).should.equal(true)
        inside(peg_tris, [0, 0, 20]).should.equal(false)
    })

    it('closes boolean meshes that share vertices across faces', async function() {
        const operations = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'cases', 'operations.yaml'), 'utf8'))
        const result = await ergogen.process(operations, {stl: true})
        const combination = mesh(result.cases.combination.stl)
        bounds_near(combination, [-4, -4, 0], [4, 4, 7], 1e-4)
        combination.volume.should.be.closeTo(146.128, 0.01)
        combination.boundary.should.equal(0)
        const combo = mesh(convert.jscad_to_stl(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'combo.jscad'), 'utf8')))
        bounds_near(combo, [0, 0, 0], [20, 10, 5], 1e-4)
        combo.volume.should.be.closeTo(520.875, 0.01)
        combo.boundary.should.equal(0)
        const plate = mesh(convert.jscad_to_stl(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'plate.jscad'), 'utf8')))
        bounds_near(plate, [-26.894, -19.96, 0], [145.221, 97.243, 3], 1e-3)
        plate.volume.should.be.closeTo(23052.321, 0.01)
        plate.boundary.should.equal(0)
        const casing = mesh(convert.jscad_to_stl(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'case.jscad'), 'utf8')))
        bounds_near(casing, [-26.894, -19.9598, 0], [146.7853, 97.2431, 7.5], 1e-3)
        casing.volume.should.be.closeTo(38434.44, 0.01)
        casing.boundary.should.equal(0)
    })

    it('converts a jscad file to stl', function() {
        const script = 'function main() { return CSG.cube({corner1: [0, 0, 0], corner2: [5, 5, 5]}) }\n'
        const stl = ergogen.jscad_to_stl(script)
        const solid = mesh(stl)
        solid.volume.should.be.closeTo(125, 1e-6)
        bounds_near(solid, [0, 0, 0], [5, 5, 5])
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ergogen-jscad-'))
        const source = path.join(dir, 'case.jscad')
        fs.writeFileSync(source, script)
        const cli = path.join(__dirname, '..', '..', 'src', 'cli.js')
        const stl_path = path.join(dir, 'case.stl')
        execFileSync(process.execPath, [cli, source, '-o', dir], {cwd: path.join(__dirname, '..', '..')})
        fs.readFileSync(stl_path, 'utf8').should.equal(stl)
        const stale = path.join(dir, 'stale.txt')
        fs.writeFileSync(stale, 'leftover')
        execFileSync(process.execPath, [cli, source, '-o', dir, '--clean'], {cwd: path.join(__dirname, '..', '..')})
        fs.existsSync(stale).should.equal(false)
        fs.readFileSync(stl_path, 'utf8').should.equal(stl)
    })
})
