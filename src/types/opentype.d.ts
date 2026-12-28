declare module 'opentype.js' {
  export interface Path { toPathData(decimals?: number): string }
  export interface Font {
    getPath(text: string, x: number, y: number, size: number): Path;
    getAdvanceWidth(text: string, size: number): number;
  }
  // The package is CommonJS, so everything hangs off the default export.
  const opentype: { parse(buffer: ArrayBuffer): Font };
  export default opentype;
}
