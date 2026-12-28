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
    const lines = ['solid ergogen']
    for (const polygon of solid.polygons) {
        const positions = polygon.vertices.map(vertex => vertex.pos)
        for (let index = 1; index < positions.length - 1; index++) {
            const a = positions[0]
            const b = positions[index]
            const c = positions[index + 1]
            const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y)
            const ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)
            const nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
            const inv = 1 / (Math.hypot(nx, ny, nz) + 1e-12)
            lines.push(
                `facet normal ${fmt(nx * inv)} ${fmt(ny * inv)} ${fmt(nz * inv)}`,
                'outer loop',
                `vertex ${fmt(a.x)} ${fmt(a.y)} ${fmt(a.z)}`,
                `vertex ${fmt(b.x)} ${fmt(b.y)} ${fmt(b.z)}`,
                `vertex ${fmt(c.x)} ${fmt(c.y)} ${fmt(c.z)}`,
                'endloop',
                'endfacet'
            )
        }
    }
    lines.push('endsolid ergogen')
    return lines.join('\n') + '\n'
}
