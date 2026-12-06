var story = [
  ["Demo/Flow", 22],
  ["Demo/Flow", 41],
  ["Demo/Flow", 63],
  ["Demo/Flow", 84],
  ["Demo/Flow", 71],
  ["Demo/Flow", 72],
  ["Demo/Temp", 36.5],
  ["Demo/Level", 18],
  ["Demo/Level", 44],
  ["Demo/Level", 61],
  ["Demo/Level", 41],
  ["Demo/Power", 88],
  ["Demo/Hot", 40],
  ["Demo/Hot", 74],
  ["Demo/Hot", 92],
  ["Demo/Warm", 68],
  ["Demo/Cool", 12],
  ["Demo/Cool", 33],
  ["Demo/Cool", 48],
  ["Demo/Run", true],
  ["Demo/Warn", true],
  ["Demo/Alarm", true],
  ["Demo/Off", false]
];

function step(i) {
  if (i >= story.length) return;
  tags.set(story[i][0], story[i][1]);
  setTimeout(function () { step(i + 1); }, 30);
}

setTimeout(function () { step(0); }, 20);

function nudge(name, delta) {
  var cur = tags.get(name);
  if (cur === null || typeof cur !== "number") cur = 0;
  var next = Math.round((cur + delta) * 10) / 10;
  if (next > 100) next = 0;
  if (next < 0) next = 100;
  tags.set(name, next);
}
