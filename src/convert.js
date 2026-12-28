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
    const solid = new Function('CSG', 'CAG', 'translate', 'rotate', `${script}\nreturn main();`)(CSG, CAG, translate, rotate).fixTJunctions()
    const fmt = n => (Object.is(n, -0) ? 0 : n).toFixed(9).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^-0$/, '0')
    const polygons = solid.polygons.map(polygon => polygon.vertices.map(vertex => [vertex.pos.x, vertex.pos.y, vertex.pos.z]))
    const vertices = polygons.flat()
    // copies of one vertex can fall on opposite sides of a 1e-6 rounding boundary.
    // join any that are still within 1e-6, which is well under the plate's shortest real edge.
    const placed = vertices.map(point => point.slice())
    const parent = placed.map((_, index) => index)
    const find = index => {
        while (parent[index] != index) {
            parent[index] = parent[parent[index]]
            index = parent[index]
        }
        return index
    }
    const welds = new Map()
    placed.forEach((point, index) => {
        const key = Math.floor(point[0]) + ':' + Math.floor(point[1]) + ':' + Math.floor(point[2])
        const list = welds.get(key)
        if (list) list.push(index)
        else welds.set(key, [index])
    })
    for (let index = 0; index < placed.length; index++) {
        const point = placed[index]
        const x = Math.floor(point[0]), y = Math.floor(point[1]), z = Math.floor(point[2])
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                for (let dz = -1; dz <= 1; dz++) {
                    const list = welds.get((x + dx) + ':' + (y + dy) + ':' + (z + dz))
                    if (!list) continue
                    for (const other of list) {
                        if (other <= index) continue
                        const mate = placed[other]
                        const ox = point[0] - mate[0], oy = point[1] - mate[1], oz = point[2] - mate[2]
                        if (ox * ox + oy * oy + oz * oz <= 1e-12) parent[find(other)] = find(index)
                    }
                }
            }
        }
    }
    for (let index = 0; index < vertices.length; index++) {
        const root = placed[find(index)]
        vertices[index][0] = Math.round(root[0] * 1e6) / 1e6
        vertices[index][1] = Math.round(root[1] * 1e6) / 1e6
        vertices[index][2] = Math.round(root[2] * 1e6) / 1e6
    }
    const span_of = (start, end) => {
        const span = [end[0] - start[0], end[1] - start[1], end[2] - start[2]]
        return {span, span2: span[0] * span[0] + span[1] * span[1] + span[2] * span[2]}
    }
    const along_point = (point, start, span, span2, limit) => {
        const offset = [point[0] - start[0], point[1] - start[1], point[2] - start[2]]
        const along = (offset[0] * span[0] + offset[1] * span[1] + offset[2] * span[2]) / span2
        if (along <= 1e-8 || along >= 1 - 1e-8) return null
        const dx = start[0] + span[0] * along - point[0]
        const dy = start[1] + span[1] * along - point[1]
        const dz = start[2] + span[2] * along - point[2]
        return dx * dx + dy * dy + dz * dz <= limit ? along : null
    }
    const same_winding = (normal, a, b, c) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
        const dot = normal[0] * (uy * vz - uz * vy) + normal[1] * (uz * vx - ux * vz) + normal[2] * (ux * vy - uy * vx)
        return dot > 1e-8 * Math.hypot(normal[0], normal[1], normal[2])
    }
    const buckets = new Map()
    for (const point of vertices) {
        const key = Math.floor(point[0]) + ':' + Math.floor(point[1]) + ':' + Math.floor(point[2])
        const list = buckets.get(key)
        if (list) list.push(point)
        else buckets.set(key, [point])
    }
    const nearby = (a, b) => {
        const found = []
        const x0 = Math.floor(Math.min(a[0], b[0]) - 1e-4)
        const x1 = Math.floor(Math.max(a[0], b[0]) + 1e-4)
        const y0 = Math.floor(Math.min(a[1], b[1]) - 1e-4)
        const y1 = Math.floor(Math.max(a[1], b[1]) + 1e-4)
        const z0 = Math.floor(Math.min(a[2], b[2]) - 1e-4)
        const z1 = Math.floor(Math.max(a[2], b[2]) + 1e-4)
        for (let x = x0; x <= x1; x++) {
            for (let y = y0; y <= y1; y++) {
                for (let z = z0; z <= z1; z++) {
                    const list = buckets.get(x + ':' + y + ':' + z)
                    if (list) for (const point of list) found.push(point)
                }
            }
        }
        return found
    }
    // a vertex of one face often lies on an edge of another; put it on that edge
    const neighbors = new Map()
    const corners = polygons.map(loop => new Set(loop.map(point => point.join(','))))
    polygons.forEach((loop, index) => loop.forEach((point, vertex) => {
        neighbors.set(point, [index, loop[(vertex + loop.length - 1) % loop.length], loop[(vertex + 1) % loop.length]])
    }))
    const split_loop = (loop, limit, face) => {
        const ring = []
        for (let edge = 0; edge < loop.length; edge++) {
            const start = loop[edge]
            const end = loop[(edge + 1) % loop.length]
            ring.push(start)
            const {span, span2} = span_of(start, end)
            const hits = []
            for (const point of nearby(start, end)) {
                const place = neighbors.get(point)
                // a corner of this same face already has its boundary edges; only pull it onto a diagonal that skipped it.
                // a copy of that corner owned by another face is the same point, not a new T-junction.
                if (place[0] == face && !((place[1] == start && place[2] == end) || (place[1] == end && place[2] == start))) continue
                if (place[0] != face && corners[face].has(point.join(','))) continue
                const along = along_point(point, start, span, span2, limit)
                if (along != null) hits.push([along, point])
            }
            hits.sort((left, right) => left[0] - right[0])
            let previous = -1
            for (const [along, point] of hits) {
                if (along - previous <= 1e-8) continue
                previous = along
                ring.push(point)
            }
        }
        return ring
    }
    // clip ears so new diagonals stay inside the face, without adding a center point
    const clip = ring => {
        let nx = 0, ny = 0, nz = 0
        for (let index = 0; index < ring.length; index++) {
            const start = ring[index]
            const end = ring[(index + 1) % ring.length]
            nx += (start[1] - end[1]) * (start[2] + end[2])
            ny += (start[2] - end[2]) * (start[0] + end[0])
            nz += (start[0] - end[0]) * (start[1] + end[1])
        }
        const normal = [nx, ny, nz]
        const verts = ring.slice()
        const tris = []
        const limit = verts.length * verts.length + 1
        let guard = 0
        while (verts.length > 3 && guard++ < limit) {
            for (let index = 0; index < verts.length; index++) {
                const a = verts[(index + verts.length - 1) % verts.length]
                const b = verts[index]
                const c = verts[(index + 1) % verts.length]
                if (!same_winding(normal, a, b, c)) continue
                const {span, span2} = span_of(a, c)
                let blocked = false
                for (const point of nearby(a, c)) {
                    if (point == a || point == b || point == c) continue
                    if (along_point(point, a, span, span2, 1e-12) != null) blocked = true
                }
                if (blocked) continue
                tris.push([a, b, c])
                verts.splice(index, 1)
                break
            }
        }
        if (verts.length == 3 && same_winding(normal, verts[0], verts[1], verts[2])) tris.push([verts[0], verts[1], verts[2]])
        return tris
    }
    let faces = []
    polygons.forEach((loop, index) => {
        for (const triangle of clip(loop)) faces.push({index, triangle})
    })
    // a diagonal from clipping can still pass through a vertex; split those
    const refined = []
    for (const face of faces) {
        for (const triangle of clip(split_loop(face.triangle, 1e-10, face.index))) refined.push({index: face.index, triangle})
    }
    faces = refined
    const bad_edges = list => {
        const edges = new Map()
        for (const face of list) {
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
        return {edges, bad}
    }
    // a face whose edges are already used by the boundary is an internal wall and does not bound the solid
    let guard = 0
    while (guard++ < polygons.length) {
        const {edges, bad} = bad_edges(faces)
        if (bad == 0) break
        const touched = new Set()
        for (const edge of edges.values()) {
            if (edge.count == 2) continue
            for (const owner of edge.owners) touched.add(owner)
        }
        for (const owner of touched) {
            const next = bad_edges(faces.filter(face => face != owner)).bad
            if (next < bad) {
                faces = faces.filter(face => face != owner)
                break
            }
        }
    }
    const lines = ['solid ergogen']
    for (const face of faces) {
        const [a, b, c] = face.triangle
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
        const nx = uy * vz - uz * vy
        const ny = uz * vx - ux * vz
        const nz = ux * vy - uy * vx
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
    lines.push('endsolid ergogen')
    return lines.join('\n') + '\n'
}
