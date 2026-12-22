// Читаем только данные и логику, в том же порядке, что и браузер.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { compileFunction } = require('node:vm');
const read = (file) => readFileSync(join(__dirname, '..', file), 'utf8');
const scripts = Array.from(
  read('index.html').matchAll(/<script defer src="((?:data|roster)\/[^"]+\.js)"/g),
  (match) => read(match[1])
);
const expose = `
  return {
    createRosterStore, compatibleRows, talents, talentEffects, factionNames, createUnit, createRoster,
    rosterText, parseRoster, generateRoster, availableTalents, unitProfiles, talentGroups,
    rules, sections, compendium, scenarioBook, scenarios, factionOptions, changeRosterSetting,
    assessRoster, minimumBudget, availablePrices, scenarioExtras
  };
`;
module.exports = compileFunction(scripts.join('\n') + '\n' + expose)();
