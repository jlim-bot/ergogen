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
    const solid = new Function('CSG', 'CAG', 'translate', 'rotate', `${script}\nreturn main();`)(CSG, CAG, translate, rotate)
    const fmt = n => n.toFixed(9).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
    // CSG booleans leave vertices of one face lying on edges of another. Split those
    // edges before triangulating, or the STL has T-junctions that checkers call open.
    const polygons = solid.polygons.map(polygon => polygon.vertices.map(vertex => [vertex.pos.x, vertex.pos.y, vertex.pos.z]))
    const vertices = polygons.flat()
    const triangles = []
    for (const loop of polygons) {
        const ring = []
        for (let edge = 0; edge < loop.length; edge++) {
            const start = loop[edge]
            const end = loop[(edge + 1) % loop.length]
            ring.push(start)
            const span = [end[0] - start[0], end[1] - start[1], end[2] - start[2]]
            const span2 = span[0] * span[0] + span[1] * span[1] + span[2] * span[2]
            const hits = []
            for (const point of vertices) {
                const offset = [point[0] - start[0], point[1] - start[1], point[2] - start[2]]
                const along = (offset[0] * span[0] + offset[1] * span[1] + offset[2] * span[2]) / span2
                if (along <= 1e-9 || along >= 1 - 1e-9) continue
                const dx = start[0] + span[0] * along - point[0]
                const dy = start[1] + span[1] * along - point[1]
                const dz = start[2] + span[2] * along - point[2]
                if (dx * dx + dy * dy + dz * dz <= 1e-10) hits.push([along, point])
            }
            hits.sort((left, right) => left[0] - right[0])
            let previous = -1
            for (const [along, point] of hits) {
                if (along - previous <= 1e-9) continue
                previous = along
                ring.push(point)
            }
        }
        let cx = 0, cy = 0, cz = 0
        for (const point of ring) {
            cx += point[0]
            cy += point[1]
            cz += point[2]
        }
        const center = [cx / ring.length, cy / ring.length, cz / ring.length]
        for (let index = 0; index < ring.length; index++) {
            const a = ring[index]
            const b = ring[(index + 1) % ring.length]
            const ux = a[0] - center[0], uy = a[1] - center[1], uz = a[2] - center[2]
            const vx = b[0] - center[0], vy = b[1] - center[1], vz = b[2] - center[2]
            const nx = uy * vz - uz * vy
            const ny = uz * vx - ux * vz
            const nz = ux * vy - uy * vx
            triangles.push([center, a, b, nx, ny, nz])
        }
    }
    const lines = ['solid ergogen']
    for (const [a, b, c, nx, ny, nz] of triangles) {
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
