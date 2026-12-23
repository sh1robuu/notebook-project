// IUPAC CIAAW, Abridged Standard Atomic Weights 2024 (central values only).
// https://ciaaw.org/abridged-atomic-weights.htm
// Each line is one atomic number in ascending order. Missing weights are intentional.
const data = `H Hydrogen 1.0080 Hiđro
He Helium 4.0026 Heli
Li Lithium 6.94 Liti
Be Beryllium 9.0122 Beri
B Boron 10.81 Bo
C Carbon 12.011 Cacbon
N Nitrogen 14.007 Nitơ
O Oxygen 15.999 Oxi
F Fluorine 18.998 Flo
Ne Neon 20.180
Na Sodium 22.990 Natri
Mg Magnesium 24.305 Magie
Al Aluminium 26.982 Nhôm
Si Silicon 28.085 Silic
P Phosphorus 30.974 Photpho
S Sulfur 32.06 Lưu huỳnh
Cl Chlorine 35.45 Clo
Ar Argon 39.95
K Potassium 39.098 Kali
Ca Calcium 40.078 Canxi
Sc Scandium 44.956
Ti Titanium 47.867 Titan
V Vanadium 50.942 Vanadi
Cr Chromium 51.996 Crom
Mn Manganese 54.938 Mangan
Fe Iron 55.845 Sắt
Co Cobalt 58.933 Coban
Ni Nickel 58.693 Niken
Cu Copper 63.546 Đồng
Zn Zinc 65.38 Kẽm
Ga Gallium 69.723
Ge Germanium 72.630
As Arsenic 74.922 Asen
Se Selenium 78.971 Selen
Br Bromine 79.904 Brom
Kr Krypton 83.798
Rb Rubidium 85.468
Sr Strontium 87.62
Y Yttrium 88.906
Zr Zirconium 91.222
Nb Niobium 92.906
Mo Molybdenum 95.95
Tc Technetium
Ru Ruthenium 101.07
Rh Rhodium 102.91
Pd Palladium 106.42
Ag Silver 107.87 Bạc
Cd Cadmium 112.41
In Indium 114.82
Sn Tin 118.71 Thiếc
Sb Antimony 121.76 Antimon
Te Tellurium 127.60
I Iodine 126.90 Iot
Xe Xenon 131.29
Cs Caesium 132.91
Ba Barium 137.33 Bari
La Lanthanum 138.91
Ce Cerium 140.12
Pr Praseodymium 140.91
Nd Neodymium 144.24
Pm Promethium
Sm Samarium 150.36
Eu Europium 151.96
Gd Gadolinium 157.25
Tb Terbium 158.93
Dy Dysprosium 162.50
Ho Holmium 164.93
Er Erbium 167.26
Tm Thulium 168.93
Yb Ytterbium 173.05
Lu Lutetium 174.97
Hf Hafnium 178.49
Ta Tantalum 180.95
W Tungsten 183.84 Vonfram
Re Rhenium 186.21
Os Osmium 190.23
Ir Iridium 192.22
Pt Platinum 195.08 Bạch kim
Au Gold 196.97 Vàng
Hg Mercury 200.59 Thủy ngân
Tl Thallium 204.38
Pb Lead 207.2 Chì
Bi Bismuth 208.98
Po Polonium
At Astatine
Rn Radon
Fr Francium
Ra Radium
Ac Actinium
Th Thorium 232.04
Pa Protactinium 231.04
U Uranium 238.03 Urani
Np Neptunium
Pu Plutonium
Am Americium
Cm Curium
Bk Berkelium
Cf Californium
Es Einsteinium
Fm Fermium
Md Mendelevium
No Nobelium
Lr Lawrencium
Rf Rutherfordium
Db Dubnium
Sg Seaborgium
Bh Bohrium
Hs Hassium
Mt Meitnerium
Ds Darmstadtium
Rg Roentgenium
Cn Copernicium
Nh Nihonium
Fl Flerovium
Mc Moscovium
Lv Livermorium
Ts Tennessine
Og Oganesson`;

const ends = [2, 10, 18, 36, 54, 86, 118];
export const elements = data.split("\n").map((line, index) => {
  const [symbol, name, weight, ...alias] = line.trim().split(" ");
  const z = index + 1;
  const period = ends.findIndex((end) => z <= end) + 1;
  const offset = z - (ends[period - 2] ?? 0);
  const series =
    period >= 6 && offset >= 3 && offset <= 17
      ? period === 6
        ? "Lanthanoid"
        : "Actinoid"
      : null;
  const group = series
    ? null
    : offset === 1 || (offset === 2 && period > 1)
      ? offset
      : 18 - ends[period - 1] + z;
  const row = series ? period + 2 : period;
  const column = group ?? offset;
  const block =
    z === 2 || (group && group <= 2)
      ? "s"
      : !group
        ? "series"
        : group < 13
          ? "d"
          : "p";
  return {
    symbol,
    name,
    z,
    period,
    group,
    series,
    block,
    row,
    column,
    alias: alias.join(" "),
    weight: weight?.replace(".", ",") ?? null,
  };
});
export type ChemicalElement = (typeof elements)[number];
function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d");
}
export function searchElements(value: string) {
  const q = normalize(value);
  if (!q) return elements;
  const exact = elements.find(
    (e) =>
      String(e.z) === q ||
      e.symbol.toLowerCase() === q ||
      normalize(e.alias) === q ||
      normalize(e.name) === q,
  );
  return exact
    ? [exact]
    : elements.filter((e) =>
        [e.symbol, e.name, e.alias].some((text) => normalize(text).includes(q)),
      );
}
export function locationText(e: ChemicalElement) {
  return `Chu kì ${e.period} · ${e.series ? "Dãy " + e.series : "Nhóm " + e.group}`;
}
export function elementTitle(e: ChemicalElement) {
  return e.alias ? `${e.name} (${e.alias})` : e.name;
}
export function insertElementText(e: ChemicalElement) {
  return `${e.symbol} — ${elementTitle(e)}\nZ = ${e.z} · ${locationText(e)}${e.weight ? "\nNguyên tử khối chuẩn ≈ " + e.weight : ""}`;
}
