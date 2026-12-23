const paths = {
  mail: 'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM2.5 6l9.5 7 9.5-7',
  hive: 'M4 20v-7a8 8 0 0 1 16 0v7M2 20h20M12 5V2M6 8h12M4 12h16M4 16h5m6 0h5M9 20v-3a3 3 0 0 1 6 0v3',
  upload: 'M3 15v5h18v-5M12 16V3m-6 6 6-6 6 6',
  download: 'M3 15v5h18v-5M12 3v13m-6-6 6 6 6-6',
  book: 'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15',
  swords: 'M3 3l5 1 12 15-1 1L4 8zM14 20l6-6m-3 4 4 4M14 8l3-4 5-1-1 5-4 4M9 14l-6 7m1-7 6 6',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  moon: 'M21 13a9 9 0 1 1-10-11 8 8 0 0 0 10 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  x: 'm5 5 14 14M5 19 19 5',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  arrow: 'M3 12h18m-6-6 6 6-6 6',
  expand: 'm8 7 4-4 4 4M8 17l4 4 4-4M3 12h18',
  link: 'm10 13 4-4M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3M10 8l3-3a4.25 4.25 0 0 1 6 6l-3 3',
  hour: 'M5 3h14M5 21h14M7 3v3q0 3 5 6-5 3-5 6v3M17 3v3q0 3-5 6 5 3 5 6v3M8 7h8m-8 11h8',
  boot: 'm7 3 10 1-2 9 3 2q4 1 3 5H4v-5L7 3ZM5 17h16M12 7l4 1m-5 2 5 1',
  bow: 'M3 3q16 1 18 18L3 3Zm1 17L20 4m-5 0h5v5M3 16l1 4 4 1',
  horse: 'M6 21c1-4 6-4 6-9l-4 2-2 2-4-3 5-8 2-3 2 3c9-1 10 10 10 16H6ZM8 9h.5M14 5q5 4 3 12',
  fire: 'M12 2c2 6-4 6-3 11-2-1-3-3-3-4C0 18 8 22 12 22S24 17 17 8c0 3-1 4-2 4C17 7 14 4 12 2Z',
  shield: 'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3ZM12 6v12',
  chest: 'M2 11V8q0-4 4-4h12q4 0 4 4v12H2v-9h8m4 0h8M6 4v16M18 4v16M10 10h4v4h-4z',
  crown: 'M3 6l5 5 4-8 4 8 5-5-2 11H5L3 6Zm2 14h14',
  flag: 'M5 22V3m0 1c6-5 9 5 16 0v10c-7 5-10-5-16 0',
  users: 'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2q0-4 7-4t7 4v2M16 4q6 4 0 8m2 3q4 1 4 6',
  helmet: 'M3 14v-2a9 9 0 0 1 18 0v2H3Zm1 0v6l4 1v-7m8 0v7l4-1v-6M12 2v16M3 11h18',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4',
  copy: 'M9 8h12v13H9zM5 16H3V3h12v2',
  check: 'M3 12l6 6L21 5',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  edit: 'm3 21 1-5L17 3l4 4L8 20zM14 6l4 4',
  coins:
    'M16 6a7 3 0 1 1-14 0 7 3 0 1 1 14 0M2 6v8q1 3 7 3M2 10q1 3 8 3M16 6v3m6 7a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
  heart: 'M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6z',
};

// У эмблем сплошной силуэт, чтобы мелкие детали читались на карточке отряда.
const emblemPaths = {
  aquila: `
    M13.5 10 14 7.5Q12.7 6.6 11 8q-.2-2.6 2.3-3L12 3.8Q18 2.4 18.7 8l.4 2
    Q26 8 31.5 2q0 4.5-7 8.8l6-2.6q-1 4-8 6.4l5.8-1.2q-1.4 3.4-8.3 4
    l-2 3 2 1.6h5v2H7v-2h5l2-1.6-2-3q-6.9-.6-8.3-4l5.8 1.2q-7-2.4-8-6.4l6 2.6
    Q.5 6.5.5 2q5.5 6 13 8Z
    M13 25.5h6l1.5 3-3 .8L16 31l-1.5-1.7-3-.8Z`,
  viking: `
    M6 3 10 7 7.5 10Q4 12 5 16 .5 14 .5 7.5 4 8 6 3Z
    M26 3 22 7 24.5 10Q28 12 27 16 31.5 14 31.5 7.5 28 8 26 3Z
    M8.5 13Q9 7 13.7 5.5L13 13ZM23.5 13Q23 7 18.3 5.5L19 13Z
    M15.3 3h1.4l.9 10h-3.2Z
    M7 14.5h18v2h-1v5l-4 3v-4l-2-.5-1 5.5h-2L14 20l-2 .5v4l-4-3v-5H7Z
    M10 16.5v2.7l4-1v-.8ZM22 16.5v2.7l-4-1v-.8Z
    M8 23.5 10 25l-4 4-2-1.5ZM24 23.5 22 25l4 4 2-1.5Z`,
};

function icon(name) {
  if (emblemPaths[name])
    return `<svg class="icon i-${name}" aria-hidden="true" viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd"><path d="${emblemPaths[name]}"/></svg>`;
  return `<svg class="icon i-${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
