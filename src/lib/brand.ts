/**
 * The pixel glasses from the logo on a 20x5 grid. The logo tilts them about 7 degrees.
 * Returns SVG shapes in grid units, so callers can scale and rotate the group.
 */
export const GLASSES = (ink = '#111111', shine = '#ffffff') => {
  const px = (rows: [number, number, number][], fill: string) => rows.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1.02" fill="${fill}"/>`).join('');
  const lens = (x: number): [number, number, number][] => [[x, 1, 8], [x, 2, 8], [x + 1, 3, 6], [x + 2, 4, 4]];
  const glint = (x: number): [number, number, number][] => [[x + 1, 1, 2], [x + 2, 2, 2]];
  return px([[0, 0, 20], ...lens(2), ...lens(11)], ink) + px([...glint(2), ...glint(11)], shine);
};
export const GLASSES_BOX = { w: 20, h: 5.02 };
