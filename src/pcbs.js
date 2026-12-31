const yaml = require('js-yaml')
const m = require('makerjs')

const u = require('./utils')
const a = require('./assert')
const prep = require('./prepare')
const anchor = require('./anchor').parse
const filter = require('./filter').parse

const footprint_types = require('./footprints')
const template_types = require('./templates')

exports.inject_footprint = (name, fp) => {
    footprint_types[name] = fp
}

exports.inject_template = (name, t) => {
    template_types[name] = t
}

const xy_obj = (x, y) => {
    return {
        x,
        y,
        str: `${x} ${y}`,
        toString: function() { return this.str }
    }
}

const net_obj = (name, index) => {
    return {
        name,
        index,
        str: `(net ${index} "${name}")`,
        toString: function() { return this.str }
    }
}

const footprint = exports._footprint = (points, net_indexer, component_indexer, units, extra) => (config, name, point) => {

    // config sanitization
    a.unexpected(config, name, ['what', 'params'])
    const what = a.in(config.what, `${name}.what`, Object.keys(footprint_types))
    const fp = footprint_types[what]
    const original_params = config.params || {}

    // param sanitization
    // we unset the mirror config, as it would be an unexpected field
    let params = u.deepcopy(original_params)
    delete params.mirror
    // but still override with it when applicable
    if (point.meta.mirrored && original_params.mirror !== undefined) {
        const mirror_overrides = a.sane(original_params.mirror, `${name}.params.mirror`, 'object')()
        params = prep.extend(params, mirror_overrides)
    }
    a.unexpected(params, `${name}.params`, Object.keys(fp.params))

    // parsing parameters
    const parsed_params = {}
    for (const [param_name, param_def] of Object.entries(fp.params)) {

        // expand param definition shorthand
        let parsed_def = param_def
        let def_type = a.type(param_def)(units)
        if (def_type == 'string') {
            parsed_def = {type: 'string', value: param_def}
        } else if (def_type == 'number') {
            parsed_def = {type: 'number', value: a.mathnum(param_def)(units)}
        } else if (def_type == 'boolean') {
            parsed_def = {type: 'boolean', value: param_def}
        } else if (def_type == 'array') {
            parsed_def = {type: 'array', value: param_def}
        } else if (def_type == 'object') {
            // parsed param definitions also expand to an object
            // so to detect whether this is an arbitrary object,
            // we first have to make sure it's not an expanded param def
            // (this has to be a heuristic, but should be pretty reliable)
            const defarr = Object.keys(param_def)
            const already_expanded = defarr.length == 2 && defarr.includes('type') && defarr.includes('value')
            if (!already_expanded) {
                parsed_def = {type: 'object', value: param_def}
            }
        } else {
            parsed_def = {type: 'net', value: undefined}
        }

        // combine default value with potential user override
        let value = params[param_name] !== undefined ? params[param_name] : parsed_def.value
        const type = parsed_def.type

        // templating support, with conversion back to raw datatypes
        const converters = {
            string: v => v,
            number: v => a.sane(v, `${name}.params.${param_name}`, 'number')(units),
            boolean: v => v === 'true' || a.mathnum(v)(units) === 1,
            array: v => yaml.load(v),
            object: v => yaml.load(v),
            net: v => v,
            anchor: v => yaml.load(v)
        }
        a.in(type, `${name}.params.${param_name}.type`, Object.keys(converters))
        if (a.type(value)() == 'string') {
            value = u.template(value, point.meta)
            value = converters[type](value)
        }

        // type-specific postprocessing
        if (['string', 'number', 'boolean', 'array', 'object'].includes(type)) {
            parsed_params[param_name] = value
        } else if (type == 'net') {
            const net = a.sane(value, `${name}.params.${param_name}`, 'string')(units)
            const index = net_indexer(net)
            parsed_params[param_name] = net_obj(net, index)
        } else { // anchor
            let parsed_anchor = anchor(value, `${name}.params.${param_name}`, points, point)(units)
            parsed_anchor.y = -parsed_anchor.y // kicad mirror, as per usual
            parsed_params[param_name] = parsed_anchor
        }
    }

    // reference
    const component_ref = parsed_params.ref = component_indexer(parsed_params.designator || '_')
    parsed_params.ref_hide = extra.references ? '' : 'hide'

    // footprint positioning. `shift` is a KiCad-space translation (Y down)
    // applied to every global coordinate so the finished board can be moved
    // without changing local pad geometry or the layout itself.
    const dx = extra.shift.x
    const dy = extra.shift.y
    parsed_params.point = point
    parsed_params.x = point.x + dx
    parsed_params.y = -point.y + dy
    parsed_params.r = point.r
    parsed_params.rot = point.r // to be deprecated
    parsed_params.xy = `${parsed_params.x} ${parsed_params.y}`
    parsed_params.at = `(at ${parsed_params.x} ${parsed_params.y} ${point.r})`

    const internal_xyfunc = (x, y, resist) => {
        const sign = resist ? 1 : (point.meta.mirrored ? -1 : 1)
        return xy_obj(sign * x, y)
    }
    parsed_params.isxy = (x, y) => internal_xyfunc(x, y, false)
    parsed_params.iaxy = (x, y) => internal_xyfunc(x, y, true)

    const external_xyfunc = (x, y, resist) => {
        const new_anchor = anchor({
            shift: [x, -y],
            resist: resist
        }, '_internal_footprint_xy', points, point)(units)
        return xy_obj(new_anchor.x + dx, -new_anchor.y + dy)
    }
    parsed_params.esxy = (x, y) => external_xyfunc(x, y, false)
    parsed_params.eaxy = (x, y) => external_xyfunc(x, y, true)

    // allowing footprints to add dynamic nets
    parsed_params.local_net = suffix => {
        const net = `${component_ref}_${suffix}`
        const index = net_indexer(net)
        return net_obj(net, index)
    }

    return fp.body(parsed_params)
}

// Landscape sizes in millimetres, the same ones KiCad writes for a page.
// The page origin is the top-left corner and Y grows downward.
const sheets = [
    ['A3', 420, 297],
    ['A2', 594, 420],
    ['A1', 841, 594],
    ['A0', 1189, 841]
]

// Axis-aligned bounds of everything the board file will draw, in KiCad space.
// Outlines come from the makerjs models (Y still up). Footprint graphics are
// read back out of the generated module text because that text is the geometry.
const bounds_of = (footprints, models) => {
    // KiCad RotatePoint: positive degrees are counterclockwise with Y growing down.
    const rot = (x, y, deg) => {
        const a = deg * Math.PI / 180
        const c = Math.cos(a)
        const s = Math.sin(a)
        return [x * c + y * s, -x * s + y * c]
    }
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity
    const add = (x, y) => {
        if (x < minx) minx = x
        if (y < miny) miny = y
        if (x > maxx) maxx = x
        if (y > maxy) maxy = y
    }
    const add_circle = (x, y, r) => {
        add(x - r, y)
        add(x + r, y)
        add(x, y - r)
        add(x, y + r)
    }
    // `start` is a point on the arc. A legacy fp_arc angle is clockwise on
    // screen; rot() is counterclockwise, so the sweep is negated.
    const add_arc = (cx, cy, sx, sy, sweep) => {
        sweep = -sweep
        const dx = sx - cx
        const dy = sy - cy
        const radius = Math.hypot(dx, dy)
        add(sx, sy)
        const [ex, ey] = rot(dx, dy, sweep)
        add(cx + ex, cy + ey)
        const a0 = Math.atan2(-dy, dx)
        const sweep_rad = sweep * Math.PI / 180
        const tau = Math.PI * 2
        for (let i = 0; i < 4; i++) {
            let rel = (((i * Math.PI / 2) - a0) % tau + tau) % tau
            if (sweep_rad < 0) rel = (tau - rel) % tau
            if (rel <= Math.abs(sweep_rad) + 1e-9) {
                const [px, py] = rot(radius, 0, i * 90)
                add(cx + px, cy + py)
            }
        }
    }
    const num = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?`
    const at_re = new RegExp(String.raw`\(at\s+(${num})\s+(${num})(?:\s+(${num}))?\)`)
    const line_re = new RegExp(String.raw`\(fp_line\s+\(start\s+(${num})\s+(${num})\)\s+\(end\s+(${num})\s+(${num})\)`, 'g')
    const arc_re = new RegExp(String.raw`\(fp_arc\s+\(start\s+(${num})\s+(${num})\)\s+\(end\s+(${num})\s+(${num})\)\s+\(angle\s+(${num})\)`, 'g')
    const circle_re = new RegExp(String.raw`\(fp_circle\s+\(center\s+(${num})\s+(${num})\)\s+\(end\s+(${num})\s+(${num})\)`, 'g')
    const poly_re = new RegExp(String.raw`\(fp_poly\b[\s\S]*?\(pts\s+((?:\(xy\s+${num}\s+${num}\)\s*)+)\)`, 'g')
    const xy_re = new RegExp(String.raw`\(xy\s+(${num})\s+(${num})\)`, 'g')
    const pad_re = new RegExp(String.raw`\(pad\s+\S+\s+\S+\s+(\S+)\s+\(at\s+(${num})\s+(${num})(?:\s+(${num}))?\)\s+\(size\s+(${num})\s+(${num})\)`, 'g')
    const seg_re = new RegExp(String.raw`\(start\s+(${num})\s+(${num})\)\s+\(end\s+(${num})\s+(${num})\)`)

    for (const model of models) {
        const ext = m.measure.modelExtents(model)
        add(ext.low[0], -ext.high[1])
        add(ext.high[0], -ext.low[1])
    }

    for (const text of footprints) {
        let i = 0
        while (i < text.length) {
            while (i < text.length && text[i] != '(') i++
            if (i >= text.length) break
            const start = i
            let depth = 0
            for (; i < text.length; i++) {
                if (text[i] == '(') depth++
                else if (text[i] == ')') {
                    depth--
                    if (depth == 0) {
                        i++
                        break
                    }
                }
            }
            const form = text.slice(start, i)
            if (form.startsWith('(module')) {
                const at = form.match(at_re)
                const mx = parseFloat(at[1])
                const my = parseFloat(at[2])
                const mr = parseFloat(at[3])
                const body = form.slice(0, at.index) + form.slice(at.index + at[0].length)
                const world = (x, y) => {
                    const [rx, ry] = rot(x, y, mr)
                    add(mx + rx, my + ry)
                }
                for (const hit of body.matchAll(line_re)) {
                    world(parseFloat(hit[1]), parseFloat(hit[2]))
                    world(parseFloat(hit[3]), parseFloat(hit[4]))
                }
                for (const hit of body.matchAll(arc_re)) {
                    const [cx, cy] = [parseFloat(hit[1]), parseFloat(hit[2])]
                    const [sx, sy] = [parseFloat(hit[3]), parseFloat(hit[4])]
                    const [wcx, wcy] = rot(cx, cy, mr)
                    const [wsx, wsy] = rot(sx, sy, mr)
                    add_arc(mx + wcx, my + wcy, mx + wsx, my + wsy, parseFloat(hit[5]))
                }
                for (const hit of body.matchAll(circle_re)) {
                    const cx = parseFloat(hit[1]), cy = parseFloat(hit[2])
                    const [rx, ry] = rot(cx, cy, mr)
                    add_circle(mx + rx, my + ry, Math.hypot(parseFloat(hit[3]) - cx, parseFloat(hit[4]) - cy))
                }
                for (const hit of body.matchAll(poly_re)) {
                    for (const xy of hit[1].matchAll(xy_re)) world(parseFloat(xy[1]), parseFloat(xy[2]))
                }
                for (const hit of body.matchAll(pad_re)) {
                    const px = parseFloat(hit[2]), py = parseFloat(hit[3])
                    // Position is footprint-relative. The angle is already absolute
                    // on the board, and an omitted angle is 0.
                    const [pcx, pcy] = rot(px, py, mr)
                    const orient = parseFloat(hit[4] || 0)
                    const w = parseFloat(hit[5]), h = parseFloat(hit[6])
                    if (hit[1] == 'circle') {
                        add_circle(mx + pcx, my + pcy, Math.max(w, h) / 2)
                    } else if (hit[1] == 'oval') {
                        const rad = Math.min(w, h) / 2
                        const reach = Math.abs(w - h) / 2
                        const axis = w >= h ? [[-reach, 0], [reach, 0]] : [[0, -reach], [0, reach]]
                        for (const [ax, ay] of axis) {
                            const [rx, ry] = rot(ax, ay, orient)
                            add_circle(mx + pcx + rx, my + pcy + ry, rad)
                        }
                    } else {
                        const hx = w / 2, hy = h / 2
                        for (const [ax, ay] of [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]]) {
                            const [rx, ry] = rot(ax, ay, orient)
                            add(mx + pcx + rx, my + pcy + ry)
                        }
                    }
                }
            }
            if (form.startsWith('(segment')) {
                const hit = form.match(seg_re)
                add(parseFloat(hit[1]), parseFloat(hit[2]))
                add(parseFloat(hit[3]), parseFloat(hit[4]))
            }
            if (form.startsWith('(zone')) {
                for (const xy of form.matchAll(xy_re)) add(parseFloat(xy[1]), parseFloat(xy[2]))
            }
        }
    }

    if (minx == Infinity) return null
    return {minx, miny, maxx, maxy}
}

exports.parse = (config, points, outlines, units) => {

    const pcbs = a.sane(config.pcbs || {}, 'pcbs', 'object')()
    const results = {}

    for (const [pcb_name, pcb_config] of Object.entries(pcbs)) {

        // config sanitization
        a.unexpected(pcb_config, `pcbs.${pcb_name}`, ['outlines', 'footprints', 'references', 'template', 'params'])
        const references = a.sane(pcb_config.references || false, `pcbs.${pcb_name}.references`, 'boolean')()
        const template_name = pcb_config.template || 'kicad5'
        const template = template_types[a.in(template_name, `pcbs.${pcb_name}.template`, Object.keys(template_types))]

        if (a.type(pcb_config.outlines)() == 'array') {
            pcb_config.outlines = {...pcb_config.outlines}
        }
        const config_outlines = a.sane(pcb_config.outlines || {}, `pcbs.${pcb_name}.outlines`, 'object')()
        const outline_items = []
        for (const [outline_name, outline] of Object.entries(config_outlines)) {
            const ref = a.in(outline.outline, `pcbs.${pcb_name}.outlines.${outline_name}.outline`, Object.keys(outlines))
            const layer = a.sane(outline.layer || 'Edge.Cuts', `pcbs.${pcb_name}.outlines.${outline_name}.outline`, 'string')()
            outline_items.push({name: outline_name, model: outlines[ref], layer})
        }

        if (a.type(pcb_config.footprints)() == 'array') {
            pcb_config.footprints = {...pcb_config.footprints}
        }
        const footprints_config = a.sane(pcb_config.footprints || {}, `pcbs.${pcb_name}.footprints`, 'object')()
        const placements = []
        for (const [f_name, f] of Object.entries(footprints_config)) {
            const name = `pcbs.${pcb_name}.footprints.${f_name}`
            a.sane(f, name, 'object')()
            const asym = a.asym(f.asym || 'source', `${name}.asym`)
            const where = filter(f.where, `${name}.where`, points, units, asym)
            const original_adjust = f.adjust // need to save, so the delete's don't get rid of it below
            const adjust = start => anchor(original_adjust || {}, `${name}.adjust`, points, start)(units)
            delete f.asym
            delete f.where
            delete f.adjust
            for (const w of where) {
                placements.push([f, name, adjust(w.clone())])
            }
        }

        // Generate twice when centering: once to measure, then again with every
        // global coordinate translated so the bounds sit on the sheet center.
        const compile = shift => {
            const nets = {"": 0}
            const net_indexer = net => {
                if (nets[net] !== undefined) return nets[net]
                const index = Object.keys(nets).length
                return nets[net] = index
            }
            const component_registry = {}
            const component_indexer = _class => {
                if (!component_registry[_class]) {
                    component_registry[_class] = 0
                }
                component_registry[_class]++
                return `${_class}${component_registry[_class]}`
            }
            const footprint_factory = footprint(points, net_indexer, component_indexer, units, {references, shift})
            const footprint_texts = placements.map(placement => footprint_factory(...placement))
            const kicad_outlines = {}
            for (const item of outline_items) {
                const model = u.deepcopy(item.model)
                const delta = [shift.x, -shift.y]
                m.model.walk(model, {
                    onPath: wp => m.path.moveRelative(wp.pathContext, delta)
                })
                kicad_outlines[item.name] = template.convert_outline(model, item.layer)
            }
            const nets_arr = []
            for (const [net, index] of Object.entries(nets)) {
                nets_arr.push(net_obj(net, index))
            }
            return {footprint_texts, kicad_outlines, nets_arr}
        }

        let sheet = {name: 'A3', w: 420, h: 297}
        let compiled = compile({x: 0, y: 0})
        if (template_name == 'kicad5' || template_name == 'kicad8') {
            const b = bounds_of(compiled.footprint_texts, outline_items.map(item => item.model))
            if (b) {
                const bw = b.maxx - b.minx
                const bh = b.maxy - b.miny
                sheet = null
                for (const [name, w, h] of sheets) {
                    if (bw <= w + 1e-6 && bh <= h + 1e-6) {
                        sheet = {name, w, h}
                        break
                    }
                }
                // Larger than A0: a User page of the board's own size still fits,
                // and its center is what the board is shifted onto.
                if (!sheet) {
                    sheet = {
                        name: 'User',
                        w: Math.round(bw * 1e6) / 1e6,
                        h: Math.round(bh * 1e6) / 1e6
                    }
                }
                compiled = compile({
                    x: sheet.w / 2 - (b.minx + b.maxx) / 2,
                    y: sheet.h / 2 - (b.miny + b.maxy) / 2
                })
            }
        }

        results[pcb_name] = template.body({
            name: pcb_name,
            version: config.meta && config.meta.version || 'v1.0.0',
            author: config.meta && config.meta.author || 'Unknown',
            nets: compiled.nets_arr,
            footprints: compiled.footprint_texts,
            outlines: compiled.kicad_outlines,
            paper: sheet.name,
            paper_w: sheet.w,
            paper_h: sheet.h,
            custom: pcb_config.params
        })
    }

    return results
}