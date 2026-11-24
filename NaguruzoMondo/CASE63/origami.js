'use strict';
(() => {
    const add = (a, b) => a.map((v, i) => v + b[i]);
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const mul = (a, s) => a.map(v => v * s);
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const point = (x, y) => [x, y, 0];
    const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
    function rotate(p, a, b, angle) {
        const axis = sub(b, a), u = mul(axis, 1 / Math.hypot(...axis)), v = sub(p, a);
        return add(a, add(add(mul(v, Math.cos(angle)), mul(cross(u, v), Math.sin(angle))), mul(u, dot(u, v) * (1 - Math.cos(angle)))));
    }
    function clip(vertices, distance, keepPositive) {
        const result = [];
        for (let i = 0; i < vertices.length; i++) {
            const a = vertices[i], b = vertices[(i + 1) % vertices.length];
            const da = distance(a.p), db = distance(b.p);
            if (keepPositive ? da >= -1e-9 : da <= 1e-9) result.push(a);
            if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) {
                const t = da / (da - db);
                result.push({ p: lerp(a.p, b.p, t), source: lerp(a.source, b.source, t) });
            }
        }
        return result;
    }
    const onBoard = p => [.5 + p[0] * .5, .5 + p[1] * .5];
    function createModel() {
        const v = (x, y) => ({ p: point(x, y), source: point(x, y) });
        let faces = [
            { half: -1, tags: [], vertices: [v(-1,-1),v(0,-1),v(0,1),v(-1,1)] },
            { half: 1, tags: [], vertices: [v(0,-1),v(1,-1),v(1,1),v(0,1)] }
        ];
        const nose = point(0, -1);
        const definitions = [
            { a: nose, b: point(-1,0), side: 1, angle: Math.PI },
            { a: nose, b: point(1,0), side: -1, angle: -Math.PI },
            { a: point(-1,-.05), b: point(1,-.05), side: -1, angle: Math.PI },
            { a: point(-.2526315789473684,-.05), b: point(-.9710526315789474,1), side: 1, angle: Math.PI },
            { a: point(.2526315789473684,-.05), b: point(.9710526315789474,1), side: -1, angle: -Math.PI },
            { a: point(-1,.65), b: point(1,.65), side: 1, onlyMovedIn: 2, angle: -Math.PI },
            { a: point(0,-1), b: point(0,1.2), side: 1, angle: Math.PI },
            { a: point(0,-.05), b: point(.18,1.12), side: -1, half: 1, angle: Math.PI / 2 },
            { a: point(0,-.05), b: point(.18,1.12), side: -1, half: -1, angle: -Math.PI / 2 }
        ];
        const steps = definitions.map((definition, id) => {
            const { a, b, side } = definition, d = sub(b, a);
            const distance = p => side * (d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]));
            const split = [], creases = [], creaseAssignments = [];
            function assignCrease(a, b, face) {
                let normalZ=0;
                for(let i=0;i<face.vertices.length;i++) {
                    const p=face.vertices[i].p,q=face.vertices[(i+1)%face.vertices.length].p;
                    normalZ+=p[0]*q[1]-p[1]*q[0];
                }
                creases.push([a,b]);
                creaseAssignments.push({a,b,type:definition.angle*side*normalZ>0?'valley':'mountain'});
            }
            for (const face of faces) {
                if ((definition.half && face.half !== definition.half) ||
                    (definition.onlyMovedIn !== undefined && !face.tags.includes(definition.onlyMovedIn))) {
                    split.push({ ...face, moving: false }); continue;
                }
                const values = face.vertices.map(vertex => distance(vertex.p));
                if (values.every(value => value <= 1e-9)) { split.push({ ...face, moving: false }); continue; }
                if (values.every(value => value >= -1e-9)) { split.push({ ...face, moving: true }); continue; }
                const fixed = clip(face.vertices, distance, false), moving = clip(face.vertices, distance, true);
                if (fixed.length >= 3) split.push({ ...face, vertices: fixed, moving: false });
                if (moving.length >= 3) split.push({ ...face, vertices: moving, moving: true });
                const ends = moving.filter(vertex => Math.abs(distance(vertex.p)) < 1e-8);
                if (ends.length >= 2 && Math.hypot(...sub(ends[0].source, ends[1].source)) > 1e-8) {
                    assignCrease(ends[0].source, ends[1].source,face);
                }
            }
            const shared = new Map();
            for (const face of split) for (let j = 0; j < face.vertices.length; j++) {
                const a = face.vertices[j], b = face.vertices[(j + 1) % face.vertices.length];
                if (Math.abs(distance(a.p)) > 1e-8 || Math.abs(distance(b.p)) > 1e-8) continue;
                const key = [a.source,b.source].map(p=>p.map(v=>v.toFixed(8)).join(',')).sort().join(':');
                const previous = shared.get(key);
                if (previous && previous.moving !== face.moving) assignCrease(a.source,b.source,face.moving?face:previous.face);
                else shared.set(key, { moving: face.moving,face });
            }
            faces = split.map(face => ({ half: face.half, tags: face.moving ? [...face.tags,id] : face.tags, vertices: face.vertices.map(vertex => ({
                source: vertex.source, p: face.moving ? rotate(vertex.p, a, b, definition.angle) : vertex.p
            })) }));
            return { ...definition, id, faces: split, creases, creaseAssignments };
        });
        return { steps, finalFaces: faces };
    }
    function pose(model, index, progress) {
        if (index >= model.steps.length) return model.finalFaces.map(face => face.vertices.map(v=>v.p));
        const step = model.steps[index];
        return step.faces.map(face => face.vertices.map(v => face.moving ? rotate(v.p, step.a, step.b, step.angle * progress) : v.p));
    }
    function texturedPose(model, index, progress) {
        if(index >= model.steps.length)return model.finalFaces.map(face=>face.vertices);
        const step=model.steps[index];
        return step.faces.map(face=>face.vertices.map(v=>({source:v.source,p:face.moving?rotate(v.p,step.a,step.b,step.angle*progress):v.p})));
    }
    globalThis.PaperFold = { createModel, pose, texturedPose, onBoard, rotate };
    if (typeof module !== 'undefined') module.exports = globalThis.PaperFold;
})();
