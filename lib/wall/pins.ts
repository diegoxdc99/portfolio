import type { Camera } from './camera'
import type { Field } from './field'
import type { Gl, Program } from './gl'
import type { Light } from './lights'

/** Two triangles for each one of the three faces that a pin can show. */
const FACES = [0, 4, 8].flatMap((first) => [0, 1, 2, 2, 1, 3].map((corner) => first + corner))

/** Draws the pins on screen. Their shape comes from the field, so nothing else is sent. */
export class Pins {
  private readonly faces: WebGLBuffer

  constructor(
    private readonly gl: Gl,
    private readonly program: Program,
  ) {
    this.faces = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.faces)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(FACES), gl.STATIC_DRAW)
  }

  /** Returns how many pins were drawn. */
  draw(field: Field, camera: Camera, light: Light): number {
    const { gl } = this
    const { layout } = field
    const { col, row, across, down } = camera.window(layout)
    this.program.use({
      ...field.textures,
      ...light,
      uCamera: camera.matrix,
      uEye: camera.eye,
      uGrid: [layout.cols, layout.rows],
      uCenter: [layout.cx, layout.cy],
      uFirst: [col, row],
      uAcross: across,
      uDepth: layout.depth,
    })
    gl.drawElementsInstanced(gl.TRIANGLES, FACES.length, gl.UNSIGNED_SHORT, 0, across * down)
    return across * down
  }

  dispose(): void {
    this.gl.deleteBuffer(this.faces)
  }
}
