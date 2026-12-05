// The picture in the home page header: sound on the left becomes notation on the right.
// It is an inline SVG that takes its colors from the page and its notes from Bravura,
// the font the staff uses.
const line = '#9aa694'
const staff = [66, 78, 90, 102, 114]
const notes = [[204, 102], [240, 90], [276, 96], [312, 114]]

export function homeArt() {
  const bars = Array.from({ length: 19 }, (_, index) => {
    const t = index / 18
    const height = 10 + 62 * Math.sin(Math.PI * t) ** 1.3 * (0.62 + 0.38 * Math.cos(index * 2.1))
    return `<rect x="${12 + index * 8}" y="${90 - height / 2}" width="4" height="${height}" rx="2" fill="var(--green)" opacity="${0.35 + 0.65 * t}"/>`
  }).join('')
  return `<svg viewBox="0 0 360 180" role="img" aria-label="A sound wave on the left turning into written notes on a staff" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="art-fade" gradientUnits="userSpaceOnUse" x1="150" x2="215" y1="0" y2="0"><stop offset="0" stop-color="${line}" stop-opacity="0"/><stop offset="1" stop-color="${line}"/></linearGradient></defs>
    ${bars}${staff.map(y => `<path d="M150 ${y}H352" stroke="url(#art-fade)" stroke-width="1.2"/>`).join('')}
    <path d="M348 66V114" stroke="${line}" stroke-width="1.2"/><path d="M352 66V114" stroke="${line}" stroke-width="3.2"/>
    ${notes.map(([x, y], index) => `<text x="${x}" y="${y}" font-family="Bravura" font-size="48" fill="var(--${index === 3 ? 'green' : 'ink'})">&#xE1D5;</text>`).join('')}</svg>`
}
