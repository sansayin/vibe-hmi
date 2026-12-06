/* Four screens, one script.
   Tags are the data. Built-in widgets draw them.
   The script only fills the clock text, seeds the demo tags, and turns pages.

   A tag write is delivered on the host's next poll. setText drains writes
   that are still waiting, so the clock text is painted on a later turn. */

var faces = ["clock.hmi", "analog.hmi", "move.hmi", "outdoors.hmi", "heart.hmi"];

function pad(n) {
  n = Math.floor(n);
  return n < 10 ? "0" + n : "" + n;
}

function paintClock() {
  var d = new Date();
  var h = d.getHours();
  var m = d.getMinutes();
  var s = d.getSeconds();
  var time = ui.byId("time");
  var sec = ui.byId("sec");
  var day = ui.byId("day");
  var dial = ui.byId("dial");
  if (time) time.setText(pad(h) + ":" + pad(m));
  if (sec) sec.setText(pad(s));
  if (day) {
    var days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    var months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN",
                  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    day.setText(days[d.getDay()] + "  " + months[d.getMonth()] + " " + d.getDate());
  }
  if (dial) {
    dial.setAttr("hour", "" + h);
    dial.setAttr("minute", "" + m);
    dial.setAttr("second", "" + s);
    dial.setAttr("day", "" + d.getDate());
  }
  tags.set("Watch/Second", s);
}

function seed() {
  tags.set("Watch/Steps", 7640);
  tags.set("Watch/Move", 42);
  tags.set("Watch/Energy", 380);
  tags.set("Watch/Temp", 18);
  tags.set("Watch/Heart", 72);
  tags.set("Watch/Battery", 81);
}

function faceIndex() {
  var stage = ui.byId("stage");
  var name = stage ? stage.getAttr("face") : "";
  var i;
  for (i = 0; i < faces.length; i++) {
    if (faces[i].indexOf(name) === 0) return i;
  }
  return 0;
}

function turn(event) {
  if (!event || Math.abs(event.dx) < 48) return;
  var dir = event.dx < 0 ? 1 : -1;
  var next = (faceIndex() + dir + faces.length) % faces.length;
  ui.nav(faces[next]);
}

function playHeart() {
  if (!ui.byId("bpm")) return;
  var series = [62, 66, 74, 92, 108, 96, 84, 76, 72, 78, 94, 88, 74, 68, 72];
  var i = 0;
  function step() {
    if (i >= series.length) return;
    tags.set("Watch/Heart", series[i]);
    i++;
    setTimeout(step, 40);
  }
  step();
}

seed();
setTimeout(paintClock, 0);
setInterval(paintClock, 1000);
playHeart();
