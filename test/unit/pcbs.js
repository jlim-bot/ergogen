const m = require('makerjs')
const ergogen = require('../../src/ergogen')

// KiCad landscape sheets. The page origin is the top-left and Y grows downward.
const sheets = {A3: [420, 297], A2: [594, 420], A1: [841, 594], A0: [1189, 841]}

const rot = (x, y, deg) => {
    const a = deg * Math.PI / 180
    const c = Math.cos(a)
    const s = Math.sin(a)
    return [x * c + y * s, -x * s + y * c]
}

const sheet_of = text => {
    const page = text.match(/\(page\s+(\S+)(?:\s+([\d.]+)\s+([\d.]+))?\)/)
    if (page) return page[1] == 'User' ? [Number(page[2]), Number(page[3])] : sheets[page[1]]
    const paper = text.match(/\(paper\s+"([^"]+)"(?:\s+([\d.]+)\s+([\d.]+))?\)/)
    return paper[1] == 'User' ? [Number(paper[2]), Number(paper[3])] : sheets[paper[1]]
}

const add = (box, x, y) => {
    box.minx = Math.min(box.minx, x)
    box.miny = Math.min(box.miny, y)
    box.maxx = Math.max(box.maxx, x)
    box.maxy = Math.max(box.maxy, y)
}

const center_of = box => [(box.minx + box.maxx) / 2, (box.miny + box.maxy) / 2]

const new_box = () => ({minx: Infinity, miny: Infinity, maxx: -Infinity, maxy: -Infinity})

// Bounds of the outline graphics actually written into the file.
const outline_bounds = text => {
    const box = new_box()
    for (const hit of text.matchAll(/\(gr_line\s+\(start\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)\s+\(end\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/g)) {
        add(box, +hit[1], +hit[2])
        add(box, +hit[3], +hit[4])
    }
    for (const hit of text.matchAll(/\(gr_circle\s+\(center\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)\s+\(end\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/g)) {
        const cx = +hit[1], cy = +hit[2]
        const r = Math.hypot(+hit[3] - cx, +hit[4] - cy)
        add(box, cx - r, cy)
        add(box, cx + r, cy)
        add(box, cx, cy - r)
        add(box, cx, cy + r)
    }
    return box
}

const expect_centered = (text, tol=1e-6) => {
    const [w, h] = sheet_of(text)
    const [cx, cy] = center_of(outline_bounds(text))
    cx.should.be.closeTo(w / 2, tol)
    cy.should.be.closeTo(h / 2, tol)
    return [w, h]
}

describe('PCBs', function() {

    this.timeout(30000)

    const point = shift => ({
        points: {zones: {matrix: {columns: {c: {rows: {r: shift ? {shift} : {}}}}}}},
    })

    it('centers outline geometry on the sheet declared in the file', async function() {
        const rect = {
            ...point([80, 30]),
            outlines: {edge: [{what: 'rectangle', where: true, size: [20, 10]}]},
            pcbs: {main: {outlines: {edge: {outline: 'edge'}}, footprints: {
                mark: {what: 'pad', where: true, params: {width: 1, height: 1, net: 'N'}}
            }}}
        }
        const circle = {
            ...point([100, 0]),
            outlines: {edge: [{what: 'circle', where: true, radius: 10}]},
            pcbs: {main: {outlines: {edge: {outline: 'edge'}}}}
        }
        for (const template of ['kicad5', 'kicad8']) {
            rect.pcbs.main.template = template
            circle.pcbs.main.template = template
            const rect_result = await ergogen.process(rect, {debug: true})
            const text = rect_result.pcbs.main
            const [w, h] = expect_centered(text)
            w.should.equal(420)
            h.should.equal(297)
            // the layout point and the outline export stay where the config put them
            rect_result.points.matrix_c_r.x.should.equal(80)
            rect_result.points.matrix_c_r.y.should.equal(30)
            const ext = m.measure.modelExtents(rect_result.outlines.edge.yaml)
            ext.low[0].should.be.closeTo(70, 1e-6)
            ext.low[1].should.be.closeTo(25, 1e-6)
            ext.high[0].should.be.closeTo(90, 1e-6)
            ext.high[1].should.be.closeTo(35, 1e-6)
            // the footprint was on the outline center, so it lands on the sheet center too
            const at = text.match(/\(module\s+SMDPad\b[\s\S]*?\(at\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/)
            ;(+at[1]).should.be.closeTo(w / 2, 1e-6)
            ;(+at[2]).should.be.closeTo(h / 2, 1e-6)
            ;(+at[3]).should.be.closeTo(0, 1e-6)

            const circle_text = (await ergogen.process(circle)).pcbs.main
            expect_centered(circle_text)
            sheet_of(circle_text).should.deep.equal([420, 297])
        }
    })

    it('centers footprint graphics, including rotation, when there is no outline', async function() {
        ergogen.inject('footprint', 'sheet_line', {
            params: {designator: 'L'},
            body: p => `
                (module sheet_line (layer F.Cu) (tedit 0)
                    ${p.at}
                    (fp_line (start 0 0) (end 10 0) (layer Dwgs.User) (width 0.15))
                )
            `
        })
        const result = await ergogen.process({
            points: {zones: {matrix: null}},
            pcbs: {main: {footprints: {
                straight: {what: 'sheet_line', where: true},
                turned: {what: 'sheet_line', where: true, adjust: {shift: [40, 15], rotate: 20}}
            }}}
        })
        const text = result.pcbs.main
        const [w, h] = sheet_of(text)
        w.should.equal(420)
        h.should.equal(297)
        const modules = [...text.matchAll(/\(module\s+sheet_line\b[\s\S]*?\(at\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/g)]
        const box = new_box()
        const placed = modules.map(hit => {
            const x = +hit[1], y = +hit[2], r = +hit[3]
            const [dx, dy] = rot(10, 0, r)
            add(box, x, y)
            add(box, x + dx, y + dy)
            return [x, y, r]
        })
        const [cx, cy] = center_of(box)
        cx.should.be.closeTo(w / 2, 1e-6)
        cy.should.be.closeTo(h / 2, 1e-6)
        placed[0][2].should.be.closeTo(0, 1e-6)
        placed[1][2].should.be.closeTo(20, 1e-6)
        ;(placed[1][0] - placed[0][0]).should.be.closeTo(40, 1e-6)
        ;(placed[1][1] - placed[0][1]).should.be.closeTo(-15, 1e-6)
    })

    it('centers a rotated non-square pad using its absolute angle', async function() {
        ergogen.inject('footprint', 'sheet_pad', {
            params: {designator: 'P'},
            body: p => `
                (module sheet_pad (layer F.Cu) (tedit 0)
                    ${p.at}
                    (fp_line (start 0 0) (end 0 0) (layer Dwgs.User) (width 0.15))
                    (pad 1 smd rect (at 6 0 ${p.r}) (size 10 2) (layers F.Cu))
                )
            `
        })
        const text = (await ergogen.process({
            points: {zones: {matrix: null}},
            pcbs: {main: {footprints: {
                pad: {what: 'sheet_pad', where: true, adjust: {rotate: 90}}
            }}}
        })).pcbs.main
        const [w, h] = sheet_of(text)
        const at = text.match(/\(module\s+sheet_pad\b[\s\S]*?\(at\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/)
        const pad = text.match(/\(pad\s+\S+\s+\S+\s+\S+\s+\(at\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)\s+\(size\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/)
        const mx = +at[1], my = +at[2], mr = +at[3]
        const [pcx, pcy] = rot(+pad[1], +pad[2], mr)
        const box = new_box()
        add(box, mx, my)
        const hw = +pad[4] / 2, hh = +pad[5] / 2
        for (const [ax, ay] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
            const [rx, ry] = rot(ax, ay, +pad[3])
            add(box, mx + pcx + rx, my + pcy + ry)
        }
        const [cx, cy] = center_of(box)
        cx.should.be.closeTo(w / 2, 1e-6)
        cy.should.be.closeTo(h / 2, 1e-6)
    })

    it('includes arc extremes and global traces in the centered bounds', async function() {
        ergogen.inject('footprint', 'sheet_arc', {
            params: {designator: 'A', sweep: 180},
            body: p => `
                (module sheet_arc (layer F.Cu) (tedit 0)
                    ${p.at}
                    (fp_arc (start 0 0) (end 10 0) (angle ${p.sweep}) (layer Dwgs.User) (width 0.15))
                )
            `
        })
        ergogen.inject('footprint', 'sheet_trace', {
            params: {designator: 'T'},
            body: p => `
                (module sheet_trace (layer F.Cu) (tedit 0)
                    ${p.at}
                )
                (segment (start ${p.esxy(0, 0)}) (end ${p.esxy(20, 0)}) (width 0.2) (layer F.Cu) (net 0))
            `
        })
        for (const sweep of [180, -180]) {
            const text = (await ergogen.process({
                points: {zones: {matrix: null}},
                pcbs: {main: {footprints: {arc: {what: 'sheet_arc', where: true, params: {sweep}}}}}
            })).pcbs.main
            const [w, h] = sheet_of(text)
            const at = text.match(/\(at\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/)
            // a positive legacy angle is clockwise on screen, so this radius-10
            // semicircle bulges +Y and its center sits 5mm below the origin
            const bulge = sweep > 0 ? 5 : -5
            ;(+at[1]).should.be.closeTo(w / 2, 1e-6)
            ;(+at[2] + bulge).should.be.closeTo(h / 2, 1e-6)
        }
        const trace = (await ergogen.process({
            points: {zones: {matrix: null}},
            pcbs: {main: {footprints: {trace: {what: 'sheet_trace', where: true}}}}
        })).pcbs.main
        const [w, h] = sheet_of(trace)
        const seg = trace.match(/\(segment\s+\(start\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)\s+\(end\s+([-\d.eE+]+)\s+([-\d.eE+]+)\)/)
        const x1 = +seg[1], y1 = +seg[2], x2 = +seg[3], y2 = +seg[4]
        ;((x1 + x2) / 2).should.be.closeTo(w / 2, 1e-6)
        ;((y1 + y2) / 2).should.be.closeTo(h / 2, 1e-6)
        Math.hypot(x2 - x1, y2 - y1).should.be.closeTo(20, 1e-6)
        ;(y2 - y1).should.be.closeTo(0, 1e-6)
    })

    it('leaves a board that is already on the sheet center where it is', async function() {
        const text = (await ergogen.process({
            ...point([210, -148.5]),
            outlines: {edge: [{what: 'rectangle', where: true, size: [20, 10]}]},
            pcbs: {main: {outlines: {edge: {outline: 'edge'}}}}
        })).pcbs.main
        const box = outline_bounds(text)
        const [cx, cy] = center_of(box)
        cx.should.be.closeTo(210, 1e-6)
        cy.should.be.closeTo(148.5, 1e-6)
        box.minx.should.be.closeTo(200, 1e-6)
        box.maxx.should.be.closeTo(220, 1e-6)
        box.miny.should.be.closeTo(143.5, 1e-6)
        box.maxy.should.be.closeTo(153.5, 1e-6)
    })

    it('picks a larger sheet when the board does not fit A3', async function() {
        const board = async (size, template) => (await ergogen.process({
            points: {zones: {matrix: null}},
            outlines: {edge: [{what: 'rectangle', where: true, size}]},
            pcbs: {main: {template, outlines: {edge: {outline: 'edge'}}}}
        })).pcbs.main

        const cases = [
            [[450, 100], 'kicad5', [594, 420]],
            [[100, 350], 'kicad5', [594, 420]],
            [[700, 100], 'kicad5', [841, 594]],
            [[1000, 100], 'kicad5', [1189, 841]],
            [[1300, 200], 'kicad5', [1300, 200]],
            [[1300, 200], 'kicad8', [1300, 200]],
            [[450, 100], 'kicad8', [594, 420]]
        ]
        for (const [size, template, expected] of cases) {
            const text = await board(size, template)
            const declared = sheet_of(text)
            declared[0].should.be.closeTo(expected[0], 1e-6)
            declared[1].should.be.closeTo(expected[1], 1e-6)
            expect_centered(text)
        }
    })
})
