import type { MPMask } from "@mediapipe/tasks-vision";

export interface SilhouetteMask {
  width: number;
  height: number;
  alpha: Uint8ClampedArray;
}

const MASK_STEP = 4;
const PERSON_THRESHOLD = 0.5;

const alphaOf = (confidence: number) =>
  confidence >= PERSON_THRESHOLD ? 255 : 0;

export const toSilhouetteMask = (
  confidence: Float32Array,
  width: number,
  height: number,
  step: number = MASK_STEP,
): SilhouetteMask => {
  const outWidth = Math.ceil(width / step);
  const outHeight = Math.ceil(height / step);
  const alpha = new Uint8ClampedArray(outWidth * outHeight);
  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      alpha[y * outWidth + x] = alphaOf(
        confidence[y * step * width + x * step],
      );
    }
  }
  return { width: outWidth, height: outHeight, alpha };
};

export const fromRedChannel = (
  rgba: Uint8Array,
  width: number,
  height: number,
): SilhouetteMask => {
  const alpha = new Uint8ClampedArray(width * height);
  for (let index = 0; index < alpha.length; index++) {
    alpha[index] = alphaOf(rgba[index * 4] / 255);
  }
  return { width, height, alpha };
};

export const showsPerson = (mask: SilhouetteMask | null | undefined): boolean =>
  mask?.alpha.some((value) => value > 0) ?? false;

const readTexture = (
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  sourceWidth: number,
  sourceHeight: number,
): SilhouetteMask | null => {
  const width = Math.ceil(sourceWidth / MASK_STEP);
  const height = Math.ceil(sourceHeight / MASK_STEP);
  const previousRead = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  const previousDraw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
  const previousRenderbuffer = gl.getParameter(gl.RENDERBUFFER_BINDING);
  const scissor = gl.isEnabled(gl.SCISSOR_TEST);
  const source = gl.createFramebuffer();
  const target = gl.createFramebuffer();
  const storage = gl.createRenderbuffer();

  try {
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, source);
    gl.framebufferTexture2D(
      gl.READ_FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
    gl.bindRenderbuffer(gl.RENDERBUFFER, storage);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height);
    gl.framebufferRenderbuffer(
      gl.DRAW_FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.RENDERBUFFER,
      storage,
    );
    const ready = [gl.READ_FRAMEBUFFER, gl.DRAW_FRAMEBUFFER].every(
      (buffer) => gl.checkFramebufferStatus(buffer) === gl.FRAMEBUFFER_COMPLETE,
    );
    if (!ready) return null;

    gl.blitFramebuffer(
      0,
      0,
      sourceWidth,
      sourceHeight,
      0,
      0,
      width,
      height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    );
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target);
    const rgba = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    return fromRedChannel(rgba, width, height);
  } finally {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previousRead);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, previousDraw);
    gl.bindRenderbuffer(gl.RENDERBUFFER, previousRenderbuffer);
    if (scissor) gl.enable(gl.SCISSOR_TEST);
    gl.deleteFramebuffer(source);
    gl.deleteFramebuffer(target);
    gl.deleteRenderbuffer(storage);
  }
};

export const readSilhouette = (
  mask: MPMask,
  canvas: HTMLCanvasElement,
): SilhouetteMask | null => {
  if (!mask.hasWebGLTexture()) {
    return toSilhouetteMask(mask.getAsFloat32Array(), mask.width, mask.height);
  }
  const gl = canvas.getContext("webgl2");
  return gl
    ? readTexture(gl, mask.getAsWebGLTexture(), mask.width, mask.height)
    : null;
};
