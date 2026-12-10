import { useEffect, useRef } from 'react'

// An exploded isometric cache stack, drawn in the same ink and amber as the product mark.
export function StackIllustration() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!ctx || !element) return
    const scale = Math.min(window.devicePixelRatio || 1, 3)
    element.width = 356 * scale
    element.height = 166 * scale
    ctx.scale(scale, scale)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    type Point = [number, number]
    function path(points: Point[], stroke: string, fill?: string, width = 1) {
      if (!ctx) return
      ctx.beginPath()
      points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
      if (fill) {
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()
      }
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
    const ink = '#403b31'
    // Fade the drafting grid into the page at its edges.
    for (let x = 4; x < 356; x += 9) {
      for (let y = 5; y < 166; y += 9) {
        const fade = 1 - (((x - 178) / 175) ** 2 + ((y - 85) / 90) ** 2)
        if (fade <= 0) continue
        ctx.fillStyle = `rgba(105,100,82,${0.27 * fade})`
        ctx.fillRect(x, y, 1.3, 1.3)
      }
    }
    const project = (u: number, v: number, y: number): Point => [
      178 + (u - v) * 60,
      y + (u + v) * 27,
    ]
    ctx.setLineDash([3, 4])
    for (const [u, v] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ]) {
      path([project(u, v, 22), project(u, v, 94)], '#a6a08f')
    }
    ctx.setLineDash([])
    function slab(y: number, depth: number, colors: [string, string, string]) {
      const a = project(0, 0, y),
        b = project(1, 0, y),
        c = project(1, 1, y),
        d = project(0, 1, y)
      path([d, c, [c[0], c[1] + depth], [d[0], d[1] + depth]], ink, colors[1], 1.15)
      path([c, b, [b[0], b[1] + depth], [c[0], c[1] + depth]], ink, colors[2], 1.15)
      path([a, b, c, d], ink, colors[0], 1.2)
    }
    slab(86, 6, ['#edece7', '#cfcec7', '#b5b5ad'])
    slab(64, 5, ['#faf9f4', '#e3e1d6', '#cfcec3'])
    slab(42, 5, ['#fffdf6', '#e9e5d7', '#d1ccbb'])
    slab(14, 7, ['#f8c65b', '#edb04a', '#d9a042'])
    const cell = (u: number, v: number, fill: string) =>
      path(
        [
          project(u, v, 14),
          project(u + 0.25, v, 14),
          project(u + 0.25, v + 0.25, 14),
          project(u, v + 0.25, 14),
        ],
        '#9a772f',
        fill,
        0.6,
      )
    cell(0.25, 0, '#ffdc8b')
    cell(0.5, 0.5, '#fbd47c')
    cell(0, 0.75, '#f4bd4c')
    for (const i of [0.25, 0.5, 0.75]) {
      path([project(i, 0, 14), project(i, 1, 14)], '#9d7830', undefined, 0.65)
      path([project(0, i, 14), project(1, i, 14)], '#9d7830', undefined, 0.65)
    }
    const traces: Point[][] = [
      [
        [122, 103],
        [105, 112],
        [83, 102],
        [63, 102],
      ],
      [
        [233, 91],
        [253, 81],
        [273, 90],
        [292, 90],
      ],
      [
        [198, 24],
        [218, 14],
        [240, 14],
      ],
      [
        [152, 134],
        [137, 142],
        [117, 142],
      ],
    ]
    traces.forEach((points) => {
      path(points, '#b6ad94', undefined, 0.9)
      const [x, y] = points[points.length - 1]
      ctx.beginPath()
      ctx.arc(x, y, 2.4, 0, Math.PI * 2)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.strokeStyle = '#aa9a77'
      ctx.stroke()
    })
    for (const [x, y] of [
      [91, 53],
      [265, 122],
    ]) {
      path(
        [
          [x - 3, y],
          [x + 3, y],
        ],
        '#aaa591',
      )
      path(
        [
          [x, y - 3],
          [x, y + 3],
        ],
        '#aaa591',
      )
    }
  }, [])
  return (
    <canvas
      className="stack-illustration"
      ref={canvas}
      width="356"
      height="166"
      aria-hidden="true"
    />
  )
}
