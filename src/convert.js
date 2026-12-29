const m = require('makerjs')

// dxf outlines and jscad case scripts are the formats ergogen already emits.
// these turn those artifacts into svg and stl, in millimetres, without replacing them.

// dxf group codes are one pair per two lines. only the entities ergogen's dxf
// writer emits (line, arc, circle) become geometry; tables and text do not.
exports.dxf_to_svg = dxf => {
    const rows = String(dxf).split(/\r?\n/)
    const pairs = []
    for (let i = 0; i + 1 < rows.length; i += 2) {
        pairs.push([rows[i].trim(), rows[i + 1].trim()])
    }
    let section = ''
    let current = null
    const entities = []
    const push = () => {
        if (current && section == 'ENTITIES' && (current.type == 'LINE' || current.type == 'ARC' || current.type == 'CIRCLE')) {
            entities.push(current)
        }
        current = null
    }
    for (const [code, value] of pairs) {
        if (code == '0') {
            push()
            if (value == 'ENDSEC') section = ''
            else current = {type: value}
        } else if (code == '2' && current && current.type == 'SECTION') {
            section = value
        } else if (current && current.type != 'SECTION') {
            current[code] = value
        }
    }
    push()

    const paths = {}
    entities.forEach((entity, index) => {
        const id = 'e' + index
        if (entity.type == 'LINE') {
            paths[id] = new m.paths.Line(
                [parseFloat(entity['10']), parseFloat(entity['20'])],
                [parseFloat(entity['11']), parseFloat(entity['21'])]
            )
        } else if (entity.type == 'CIRCLE') {
            paths[id] = new m.paths.Circle(
                [parseFloat(entity['10']), parseFloat(entity['20'])],
                parseFloat(entity['40'])
            )
        } else {
            // a closed arc whose sweep is a whole turn is a circle. dxf arcs run
            // counter-clockwise and may state the end angle before the start angle.
            const origin = [parseFloat(entity['10']), parseFloat(entity['20'])]
            const radius = parseFloat(entity['40'])
            const start = parseFloat(entity['50'])
            let sweep = parseFloat(entity['51']) - start
            while (sweep <= 1e-9) sweep += 360
            while (sweep > 360) sweep -= 360
            if (sweep >= 360 - 1e-9) paths[id] = new m.paths.Circle(origin, radius)
            else paths[id] = new m.paths.Arc(origin, radius, start, start + sweep)
        }
    })
    // same svg writer the outlines already use, so a y-up dxf lands y-up on the page
    // (svg y grows downward) at 1 mm per unit, shifted into a viewBox that starts at 0 0
    return m.exporter.toSVG({paths, units: 'mm'})
}

// the case script is the OpenJSCAD program makerjs emitted (CSG.Path2D, CAG.circle,
// extrude, and the boolean and transform calls ergogen adds). vendor/jscad-csg.js is
// @jscad/csg 0.7.0 packed into one file, which is that runtime.
exports.jscad_to_stl = script => {
    const {CSG, CAG} = require('../vendor/jscad-csg')
    const translate = (vector, solid) => solid.translate(vector)
    const rotate = (angles, solid) => solid.rotateX(angles[0]).rotateY(angles[1]).rotateZ(angles[2])
    const round = n => Math.round(n * 1e6) / 1e6
    const fmt = n => round(n).toFixed(9).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
    let solid = new Function('CSG', 'CAG', 'translate', 'rotate', `${script}\nreturn main();`)(CSG, CAG, translate, rotate).fixTJunctions()
    const loops_of = mesh => mesh.polygons.map(polygon => polygon.vertices.map(vertex => [round(vertex.pos.x), round(vertex.pos.y), round(vertex.pos.z)]))
    // join corners within 0.00002 mm, then drop a vertex that lies on its neighbors' chord on every face
    const tidy = polygons => {
        const vertices = polygons.flat()
        const placed = vertices.map(point => point.slice())
        const parent = placed.map((_, index) => index)
        const find = index => {
            while (parent[index] != index) {
                parent[index] = parent[parent[index]]
                index = parent[index]
            }
            return index
        }
        const cells = new Map()
        placed.forEach((point, index) => {
            const key = Math.floor(point[0]) + ':' + Math.floor(point[1]) + ':' + Math.floor(point[2])
            const list = cells.get(key)
            if (list) list.push(index)
            else cells.set(key, [index])
        })
        for (let index = 0; index < placed.length; index++) {
            const point = placed[index]
            const x = Math.floor(point[0]), y = Math.floor(point[1]), z = Math.floor(point[2])
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dz = -1; dz <= 1; dz++) {
                        const list = cells.get((x + dx) + ':' + (y + dy) + ':' + (z + dz))
                        if (!list) continue
                        for (const other of list) {
                            if (other <= index) continue
                            const mate = placed[other]
                            const ox = point[0] - mate[0], oy = point[1] - mate[1], oz = point[2] - mate[2]
                            if (ox * ox + oy * oy + oz * oz <= 4e-10) parent[find(other)] = find(index)
                        }
                    }
                }
            }
        }
        for (let index = 0; index < vertices.length; index++) {
            const root = placed[find(index)]
            vertices[index][0] = root[0]
            vertices[index][1] = root[1]
            vertices[index][2] = root[2]
        }
        const worst = new Map()
        for (const loop of polygons) {
            for (let index = 0; index < loop.length; index++) {
                const point = loop[index]
                const prev = loop[(index + loop.length - 1) % loop.length]
                const next = loop[(index + 1) % loop.length]
                const sx = next[0] - prev[0], sy = next[1] - prev[1], sz = next[2] - prev[2]
                const span2 = sx * sx + sy * sy + sz * sz
                const along = ((point[0] - prev[0]) * sx + (point[1] - prev[1]) * sy + (point[2] - prev[2]) * sz) / span2
                let distance = Infinity
                if (along > 1e-8 && along < 1 - 1e-8) {
                    const dx = prev[0] + sx * along - point[0]
                    const dy = prev[1] + sy * along - point[1]
                    const dz = prev[2] + sz * along - point[2]
                    distance = Math.hypot(dx, dy, dz)
                }
                const id = point.join(',')
                const prior = worst.get(id)
                if (prior == null || distance > prior) worst.set(id, distance)
            }
        }
        return polygons.map(loop => loop.filter(point => !(worst.get(point.join(',')) < 1e-5)))
    }
    let polygons = tidy(loops_of(solid))
    let buckets = new Map()
    const index_vertices = points => {
        buckets = new Map()
        for (const point of points) {
            const key = Math.floor(point[0]) + ':' + Math.floor(point[1]) + ':' + Math.floor(point[2])
            const list = buckets.get(key)
            if (list) list.push(point)
            else buckets.set(key, [point])
        }
    }
    // refuse a diagonal that runs through a vertex, or the shell is left with open edges
    const clip = ring => {
        let nx = 0, ny = 0, nz = 0
        for (let index = 0; index < ring.length; index++) {
            const start = ring[index]
            const end = ring[(index + 1) % ring.length]
            nx += (start[1] - end[1]) * (start[2] + end[2])
            ny += (start[2] - end[2]) * (start[0] + end[0])
            nz += (start[0] - end[0]) * (start[1] + end[1])
        }
        const winding = (a, b, c) => {
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
            const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
            const dot = nx * (uy * vz - uz * vy) + ny * (uz * vx - ux * vz) + nz * (ux * vy - uy * vx)
            return dot > 1e-8 * Math.hypot(nx, ny, nz)
        }
        const through_vertex = (start, end) => {
            const sx = end[0] - start[0], sy = end[1] - start[1], sz = end[2] - start[2]
            const span2 = sx * sx + sy * sy + sz * sz
            const x0 = Math.floor(Math.min(start[0], end[0]) - 1e-4)
            const x1 = Math.floor(Math.max(start[0], end[0]) + 1e-4)
            const y0 = Math.floor(Math.min(start[1], end[1]) - 1e-4)
            const y1 = Math.floor(Math.max(start[1], end[1]) + 1e-4)
            const z0 = Math.floor(Math.min(start[2], end[2]) - 1e-4)
            const z1 = Math.floor(Math.max(start[2], end[2]) + 1e-4)
            for (let x = x0; x <= x1; x++) {
                for (let y = y0; y <= y1; y++) {
                    for (let z = z0; z <= z1; z++) {
                        const list = buckets.get(x + ':' + y + ':' + z)
                        if (!list) continue
                        for (const point of list) {
                            if (point == start || point == end) continue
                            const along = ((point[0] - start[0]) * sx + (point[1] - start[1]) * sy + (point[2] - start[2]) * sz) / span2
                            if (along <= 1e-8 || along >= 1 - 1e-8) continue
                            const dx = start[0] + sx * along - point[0]
                            const dy = start[1] + sy * along - point[1]
                            const dz = start[2] + sz * along - point[2]
                            if (dx * dx + dy * dy + dz * dz <= 1e-12) return true
                        }
                    }
                }
            }
            return false
        }
        const verts = ring.slice()
        const tris = []
        const limit = verts.length * verts.length + 1
        let guard = 0
        while (verts.length > 3 && guard++ < limit) {
            for (let index = 0; index < verts.length; index++) {
                const a = verts[(index + verts.length - 1) % verts.length]
                const b = verts[index]
                const c = verts[(index + 1) % verts.length]
                if (!winding(a, b, c) || through_vertex(a, c)) continue
                tris.push([a, b, c])
                verts.splice(index, 1)
                break
            }
        }
        if (verts.length == 3) {
            const [a, b, c] = verts
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
            const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
            const dot = nx * (uy * vz - uz * vy) + ny * (uz * vx - ux * vz) + nz * (ux * vy - uy * vx)
            if (dot > 0) tris.push(verts)
        }
        return tris
    }
    index_vertices(polygons.flat())
    let faces = []
    polygons.forEach((loop, index) => {
        for (const triangle of clip(loop)) faces.push({index, triangle})
    })
    // a face whose edges are already used by the boundary is an internal wall and does not bound the solid
    let guard = 0
    while (guard++ < polygons.length) {
        const edges = new Map()
        for (const face of faces) {
            const [a, b, c] = face.triangle
            for (const [u, v] of [[a, b], [b, c], [c, a]]) {
                const ka = u.join(','), kb = v.join(',')
                const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
                const edge = edges.get(key) || {count: 0, owners: new Set()}
                edge.count++
                edge.owners.add(face)
                edges.set(key, edge)
            }
        }
        let bad = 0
        for (const edge of edges.values()) if (edge.count != 2) bad++
        if (bad == 0) break
        const touched = new Set()
        for (const edge of edges.values()) {
            if (edge.count == 2) continue
            for (const owner of edge.owners) touched.add(owner)
        }
        let improved = false
        for (const owner of touched) {
            const kept = faces.filter(face => face != owner)
            const next = new Map()
            for (const face of kept) {
                const [a, b, c] = face.triangle
                for (const [u, v] of [[a, b], [b, c], [c, a]]) {
                    const ka = u.join(','), kb = v.join(',')
                    const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
                    next.set(key, (next.get(key) || 0) + 1)
                }
            }
            let count = 0
            for (const used of next.values()) if (used != 2) count++
            if (count < bad) {
                faces = kept
                improved = true
                break
            }
        }
        if (!improved) break
    }
    // clipping can lay a new diagonal across a vertex; let JSCAD split that edge
    const polygon_of = triangle => new CSG.Polygon(triangle.map(point => new CSG.Vertex(new CSG.Vector3D(point[0], point[1], point[2]))))
    solid = CSG.fromPolygons(faces.map(face => polygon_of(face.triangle))).fixTJunctions()
    polygons = tidy(loops_of(solid))
    index_vertices(polygons.flat())
    const lines = ['solid ergogen']
    for (const loop of polygons) {
        for (const [a, b, c] of clip(loop)) {
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
            const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
            const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
            const inv = 1 / Math.hypot(nx, ny, nz)
            lines.push(
                `facet normal ${fmt(nx * inv)} ${fmt(ny * inv)} ${fmt(nz * inv)}`,
                'outer loop',
                `vertex ${fmt(a[0])} ${fmt(a[1])} ${fmt(a[2])}`,
                `vertex ${fmt(b[0])} ${fmt(b[1])} ${fmt(b[2])}`,
                `vertex ${fmt(c[0])} ${fmt(c[1])} ${fmt(c[2])}`,
                'endloop',
                'endfacet'
            )
        }
    }
    lines.push('endsolid ergogen')
    return lines.join('\n') + '\n'
}
