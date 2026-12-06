var slides = [
  ["assets/coast.jpg", "North coast", "Dusk over still water"],
  ["assets/forest.jpg", "Pine ridge", "Late light through the trees"],
  ["assets/city.jpg", "Harbor night", "Windows along the quay"],
  ["assets/dunes.jpg", "Red dunes", "Wind over the last ridge"],
  ["assets/lake.jpg", "Still lake", "Moon on the far shore"]
];

var index = 0;
var playing = true;
var fitCover = true;
var dragging = false;
var previewDir = 0;
var animating = false;

function two(n) {
  return (n < 10 ? "0" : "") + n;
}

function paintClock() {
  var d = new Date();
  var clock = ui.byId("clock");
  if (clock) clock.setText(two(d.getHours()) + ":" + two(d.getMinutes()));
  var date = ui.byId("date");
  if (date) {
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var months = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];
    date.setText(days[d.getDay()] + ", " + months[d.getMonth()] + " " + d.getDate());
  }
}

function photoNode() { return ui.byId("photo"); }
function incomingNode() { return ui.byId("incoming"); }

function show(i) {
  var n = slides.length;
  index = ((i % n) + n) % n;
  var slide = slides[index];
  var photo = photoNode();
  if (photo) photo.setAttr("src", slide[0]);
  var title = ui.byId("title");
  if (title) title.setText(slide[1]);
  var place = ui.byId("place");
  if (place) place.setText(slide[2]);
  var count = ui.byId("count");
  if (count) count.setText((index + 1) + "  /  " + n);
  var k;
  for (k = 0; k < n; k++) {
    var thumb = ui.byId("thumb" + k);
    if (!thumb) continue;
    if (k === index) thumb.addClass("on");
    else thumb.removeClass("on");
  }
}

function rest() {
  var photo = photoNode();
  var incoming = incomingNode();
  if (photo) photo.setAttr("style", "left:0px;");
  if (incoming) incoming.setAttr("style", "left:100%;");
  previewDir = 0;
  animating = false;
  dragging = false;
}

function preview(dir) {
  var incoming = incomingNode();
  if (!incoming) return;
  var n = slides.length;
  var i = ((index + dir) % n + n) % n;
  incoming.setAttr("src", slides[i][0]);
  incoming.setAttr("fit", fitCover ? "cover" : "contain");
}

function placePx(dx, width, dir) {
  var photo = photoNode();
  var incoming = incomingNode();
  if (photo) photo.setAttr("style", "left:" + dx + "px;");
  if (incoming) incoming.setAttr("style", "left:" + (dx + dir * width) + "px;");
}

function placePct(pct, dir) {
  var photo = photoNode();
  var incoming = incomingNode();
  if (photo) photo.setAttr("style", "left:" + pct + "%;");
  var side = dir < 0 ? -100 : 100;
  if (incoming) incoming.setAttr("style", "left:" + (pct + side) + "%;");
}

function ease(t) {
  return t * t * (3 - 2 * t);
}

function runAnim(from, to, width, dir, commit, usePct) {
  var steps = 14;
  var i = 0;
  animating = true;
  function frame() {
    if (!animating) return;
    i += 1;
    var t = i / steps;
    if (t > 1) t = 1;
    var x = from + (to - from) * ease(t);
    if (usePct) placePct(x, dir);
    else placePx(x, width, dir);
    if (i < steps) setTimeout(frame, 16);
    else {
      if (commit) show(index + dir);
      rest();
    }
  }
  setTimeout(frame, 16);
}

function startSlide(dir) {
  if (dragging || animating || dir === 0) return;
  previewDir = dir;
  preview(dir);
  runAnim(0, dir > 0 ? -100 : 100, 0, dir, true, true);
}

function dragMove(dx, width) {
  if (!(width > 1) || animating) return;
  var dir = dx < 0 ? 1 : -1;
  if (dir !== previewDir) {
    previewDir = dir;
    preview(dir);
  }
  if (dx > width) dx = width;
  if (dx < -width) dx = -width;
  dragging = true;
  placePx(dx, width, dir);
}

function dragEnd(dx, width) {
  if (!dragging || animating) return;
  dragging = false;
  if (!(width > 1)) {
    rest();
    return;
  }
  var dir = previewDir === 0 ? (dx < 0 ? 1 : -1) : previewDir;
  if (dx > width) dx = width;
  if (dx < -width) dx = -width;
  var minTravel = width * 0.22;
  if (minTravel < 48) minTravel = 48;
  var commit = Math.abs(dx) >= minTravel;
  var target = commit ? (dir > 0 ? -width : width) : 0;
  runAnim(dx, target, width, dir, commit, false);
}

function next() { startSlide(1); }
function prev() { startSlide(-1); }

function go(i) {
  if (dragging || animating) return;
  show(i);
  rest();
}

function togglePlay() {
  playing = !playing;
  var button = ui.byId("play");
  if (button) button.setText(playing ? "Pause" : "Play");
}

function toggleFit() {
  fitCover = !fitCover;
  var mode = fitCover ? "cover" : "contain";
  var photo = photoNode();
  var incoming = incomingNode();
  if (photo) photo.setAttr("fit", mode);
  if (incoming) incoming.setAttr("fit", mode);
  var button = ui.byId("fitbtn");
  if (button) button.setText(fitCover ? "Cover" : "Contain");
}

function arm() {
  setInterval(function () {
    if (playing && !dragging && !animating) next();
  }, 4000);
  setInterval(paintClock, 1000);
}

show(0);
paintClock();
setTimeout(arm, 20);
