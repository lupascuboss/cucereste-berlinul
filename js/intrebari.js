export const CATEGORII = { geografie: 'Geografie', istorie: 'Istorie', stiinta: 'Știință', natura: 'Natură și animale', corp: 'Corpul uman', film: 'Filme și seriale', muzica: 'Muzică', sport: 'Sport', jocuri: 'Jocuri și internet', mancare: 'Mâncare și băutură', arta: 'Artă și literatură', tehnologie: 'Tehnologie și spațiu', mitologie: 'Mituri și religii', limbi: 'Limbi și cuvinte', acasa: 'România și Moldova', berlin: 'Berlin și Germania', economie: 'Bani și societate' };
/** citește fișierele din intrebari/: „întrebare|corect|greșit|greșit|greșit” și „întrebare|număr|unitate” */
export async function citeste(text) {
  const linii = async f => (await text(`intrebari/${f}.txt`)).split('\n').filter(l => l.trim()).map(l => l.split('|').map(x => x.trim()));
  const chei = Object.keys(CATEGORII), [num, ...g] = await Promise.all(['numere', ...chei].map(linii));
  return { num: num.map(([q, n, u]) => [q, +n, u]), cat: Object.fromEntries(chei.map((c, i) => [c, g[i]])) };
}
