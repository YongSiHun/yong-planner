const { assert, test } = require('../support/test.cjs');
const {
  formatScheduleContent,
  formatScheduleTime,
  timeFromFields,
  boundedClockInput,
} = require('../../src/features/planner/services/time.ts');
const { applyDailyNote, dailyNoteItems } = require('../../src/features/planner/services/note.ts');
const { copyNotesToDates } = require('../../src/features/planner/services/noteSelection.ts');
const { emptyData } = require('../../src/features/planner/types/index.ts');
const { createBackup, parseBackup } = require('../../src/services/backup/index.ts');
test('time format changes display while preserving canonical time', () => {
  assert.equal(formatScheduleContent('밥먹기', '13:00', '24h'), '13시 밥먹기');
  assert.equal(formatScheduleContent('밥먹기', '13:00', '12h'), '오후 1시 밥먹기');
  assert.equal(formatScheduleTime('00:30', '12h'), '오전 12시 30분');
  assert.equal(formatScheduleTime('12:00', '12h'), '오후 12시');
  assert.equal(timeFromFields('12', '00', 'am', '12h'), '00:00');
  assert.equal(timeFromFields('1', '30', 'pm', '12h'), '13:30');
  assert.equal(timeFromFields('24', '00', 'am', '24h'), null);
  assert.equal(timeFromFields('1', '60', 'am', '24h'), null);
});
test('inserting and deleting schedules keeps times attached to existing IDs', () => {
  const date = '2026-11-07';
  let id = 0;
  const nextId = () => 'item-' + ++id;
  let data = applyDailyNote(emptyData(), date, '회의,식사', nextId);
  data.dailyPlanItems[1].time = '13:00';
  const timedId = data.dailyPlanItems[1].id;
  data = applyDailyNote(data, date, '회의,장보기,식사', nextId);
  assert.equal(dailyNoteItems(data, date)[2].id, timedId);
  assert.equal(dailyNoteItems(data, date)[2].time, '13:00');
  data = applyDailyNote(data, date, '장보기,식사', nextId);
  assert.equal(dailyNoteItems(data, date)[1].id, timedId);
  const copied = copyNotesToDates(data, new Set([timedId]), ['2026-11-08'], nextId);
  assert.equal(dailyNoteItems(copied, '2026-11-08')[0].time, '13:00');
});
test('new backups retain times and legacy backups remain readable', () => {
  const legacy = emptyData();
  assert.deepEqual(
    parseBackup(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...legacy })),
    legacy,
  );
  let data = applyDailyNote(legacy, '2026-11-07', '식사', () => 'meal');
  data.dailyPlanItems[0].time = '13:00';
  data.settings.timeFormat = '12h';
  assert.deepEqual(
    parseBackup(createBackup(data)),
    require('../../src/services/backup/validation.ts').validateData(data),
  );
});

test('leading Korean and colon times become structured times without duplicating the prefix', () => {
  const { parseScheduleTimePrefix } = require('../../src/features/planner/services/time.ts');
  for (const text of ['13시 10분 회의', '13:10 회의', '13시10분 회의']) {
    assert.deepEqual(parseScheduleTimePrefix(text), { time: '13:10', content: '회의' });
    const data = applyDailyNote(emptyData(), '2026-11-07', text, () => 'meeting');
    assert.equal(data.dailyPlanItems[0].time, '13:10');
    assert.equal(data.dailyPlanItems[0].content, '회의');
    assert.equal(
      formatScheduleContent(data.dailyPlanItems[0].content, data.dailyPlanItems[0].time, '12h'),
      '오후 1시 10분 회의',
    );
    assert.equal(
      applyDailyNote(data, '2026-11-07', text, () => 'new'),
      data,
    );
  }
  assert.deepEqual(parseScheduleTimePrefix('0시 아침'), { time: '00:00', content: '아침' });
  for (const text of [
    '24:10 회의',
    '13:60 회의',
    '회의 13:10',
    '13시 99분 회의',
    '13:10 ',
    '13시 10분까지 회의',
  ]) {
    assert.deepEqual(parseScheduleTimePrefix(text), { content: text });
  }
});

test('comma-separated time input preserves IDs, overrides time, and survives restore and copy', () => {
  let id = 0;
  const nextId = () => String(++id);
  const date = '2026-11-07';
  let data = applyDailyNote(emptyData(), date, '13:10 회의,18시 운동', nextId);
  const ids = dailyNoteItems(data, date).map((item) => item.id);
  data = applyDailyNote(data, date, '14시 20분 회의,18시 운동', nextId);
  assert.deepEqual(
    dailyNoteItems(data, date).map((item) => item.id),
    ids,
  );
  assert.deepEqual(
    dailyNoteItems(data, date).map((item) => item.time),
    ['14:20', '18:00'],
  );
  data = applyDailyNote(data, date, '회의 내용 수정,운동', nextId);
  assert.equal(dailyNoteItems(data, date)[0].time, '14:20');
  data = parseBackup(createBackup(data));
  data = copyNotesToDates(data, new Set([ids[0]]), ['2026-11-08'], nextId);
  assert.equal(dailyNoteItems(data, '2026-11-08')[0].time, '14:20');
});

test('inline time deletion clears the stored time and alarm without touching other chips', () => {
  const { noteEditText } = require('../../src/features/planner/services/note.ts');
  let id = 0;
  const nextId = () => 'time-' + ++id;
  const date = '2026-11-08';
  let data = applyDailyNote(emptyData(), date, '회의,운동', nextId);
  data.dailyPlanItems[0] = {
    ...data.dailyPlanItems[0],
    time: '13:10',
    alarm: true,
    important: true,
  };
  data.dailyPlanItems[1].time = '18:00';
  const originalIds = data.dailyPlanItems.map((item) => item.id);
  assert.equal(noteEditText('회의,운동', ['13:10', '18:00']), '13:10 회의,18:00 운동');
  data = applyDailyNote(data, date, '회의,18:00 운동', nextId, true);
  assert.deepEqual(
    data.dailyPlanItems.map((item) => item.id),
    originalIds,
  );
  assert.equal(data.dailyPlanItems[0].time, null);
  assert.equal(data.dailyPlanItems[0].alarm, undefined);
  assert.equal(data.dailyPlanItems[0].important, true);
  assert.equal(data.dailyPlanItems[1].time, '18:00');
  data = applyDailyNote(data, date, '14:20 회의,18:00 운동', nextId, true);
  assert.equal(data.dailyPlanItems[0].time, '14:20');
  assert.deepEqual(
    parseBackup(createBackup(data)),
    require('../../src/services/backup/validation.ts').validateData(data),
  );
});

test('hour and minute input clamps to supported ranges without allowing decimals or letters', () => {
  assert.equal(boundedClockInput('0', '9', 1, 12), '1');
  assert.equal(boundedClockInput('13', '9', 1, 12), '12');
  assert.equal(boundedClockInput('0', '9', 0, 23), '0');
  assert.equal(boundedClockInput('13', '9', 0, 23), '13');
  assert.equal(boundedClockInput('26', '9', 0, 23), '23');
  assert.equal(boundedClockInput('-1', '9', 0, 23), '0');
  assert.equal(boundedClockInput('60', '00', 0, 59), '59');
  assert.equal(boundedClockInput('99999', '00', 0, 59), '59');
  assert.equal(boundedClockInput('', '9', 1, 12), '');
  assert.equal(boundedClockInput('1.5', '9', 1, 12), '9');
  assert.equal(boundedClockInput('abc', '9', 1, 12), '9');
});

test('modal preview keeps one newline between dates and removes empty rows without changing content', () => {
  const { formatSchedulePreview } = require('../../src/features/planner/services/time.ts');
  const items = [
    { date: '2026-11-08', content: '회의\n\n', time: '09:00' },
    { date: '2026-11-08', content: '  ', time: null },
    { date: '2026-11-09', content: '\r\n운동\r\n\r\n장보기\n', time: null },
    { date: '2026-11-10', content: '', time: '10:00' },
    { date: '2026-11-11', content: '식사', time: '13:00' },
  ];
  const original = structuredClone(items);
  assert.equal(formatSchedulePreview(items), '9시 회의\n운동\n장보기\n13시 식사');
  assert.equal(formatSchedulePreview(items, '12h'), '오전 9시 회의\n운동\n장보기\n오후 1시 식사');
  assert.equal(formatSchedulePreview([]), '');
  assert.deepEqual(items, original);
});

test('single digit colon minutes normalize, persist and display in Korean', () => {
  const { parseScheduleTimePrefix } = require('../../src/features/planner/services/time.ts');
  for (const [text, time] of [
    ['16:5 meeting', '16:05'],
    ['0:0 meeting', '00:00'],
    ['9:9 meeting', '09:09'],
  ]) {
    assert.deepEqual(parseScheduleTimePrefix(text), { content: 'meeting', time });
    const data = applyDailyNote(emptyData(), '2026-11-07', text, () => 'meeting');
    assert.equal(data.dailyPlanItems[0].time, time);
    assert.equal(data.dailyPlanItems[0].content, 'meeting');
  }
  assert.equal(formatScheduleTime('16:05'), '16\uC2DC 5\uBD84');
  for (const text of ['16:60 meeting', '16:005 meeting', '24:5 meeting']) {
    assert.deepEqual(parseScheduleTimePrefix(text), { content: text });
  }
});
