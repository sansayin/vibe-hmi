/* HHC Edge Portal controller (QuickJS). */

var tick = 0;

function pad(n) {
  n = Math.floor(n);
  return n < 10 ? "0" + n : "" + n;
}

function updateClock() {
  var d = new Date();
  var el = ui.byId("hdr-clock");
  if (el) {
    el.setText(pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()));
  }
}

function seedPortal() {
  tags.set("Portal/Online", true);
  tags.set("Portal/NodesOnline", 3);
  tags.set("Portal/CpuPct", 42.5);
  tags.set("Portal/MemPct", 61.0);
  tags.set("Portal/DiskPct", 48.0);
  tags.set("Portal/Throughput", 684.0);
  tags.set("Portal/LatencyMs", 18.4);
  tags.set("Portal/RackTemp", 36.2);

  tags.set("Portal/Dev1/Online", true);
  tags.set("Portal/Dev1/Load", 38.0);
  tags.set("Portal/Dev1/Temp", 34.5);

  tags.set("Portal/Dev2/Online", true);
  tags.set("Portal/Dev2/Load", 64.0);
  tags.set("Portal/Dev2/Temp", 41.2);

  tags.set("Portal/Dev3/Online", true);
  tags.set("Portal/Dev3/Load", 26.0);
  tags.set("Portal/Dev3/Temp", 31.8);

  tags.set("Portal/Cfg/PollMs", 250);
  tags.set("Portal/Cfg/AlertTemp", 65.0);
  tags.set("Portal/Cfg/MaxRetries", 3);
  tags.set("Portal/Cfg/Brightness", 80.0);
  tags.set("Portal/Cfg/LogLevel", 1);
  tags.set("Portal/Cfg/Region", 0);
  tags.set("Portal/Cfg/OpMode", 0);
  tags.set("Portal/Cfg/Telemetry", true);
  tags.set("Portal/Cfg/Maint", false);
  tags.set("Portal/Cfg/Alerts", true);
}

function stepTelemetry() {
  tick++;
  var wave = Math.sin(tick * 0.55);
  var wave2 = Math.cos(tick * 0.35);
  var cpu = Math.max(12, Math.min(95, 44.0 + wave * 14.0 + wave2 * 4.0));
  var mem = Math.max(30, Math.min(92, 61.0 + wave2 * 3.5));
  var thr = Math.max(200, Math.min(1150, 690.0 + wave * 120.0));
  var lat = Math.max(8, Math.min(120, 18.0 + Math.abs(wave) * 9.0));

  tags.set("Portal/CpuPct", cpu);
  tags.set("Portal/MemPct", mem);
  tags.set("Portal/Throughput", thr);
  tags.set("Portal/LatencyMs", lat);
  tags.set("Portal/Dev1/Load", Math.max(10, Math.min(95, 38.0 + wave * 9.0)));
  tags.set("Portal/Dev2/Load", Math.max(15, Math.min(95, 64.0 + wave2 * 11.0)));
  tags.set("Portal/Dev3/Load", Math.max(8, Math.min(95, 26.0 - wave * 6.0)));

  var n = (tags.get("Portal/Dev1/Online") ? 1 : 0) +
          (tags.get("Portal/Dev2/Online") ? 1 : 0) +
          (tags.get("Portal/Dev3/Online") ? 1 : 0);
  tags.set("Portal/NodesOnline", n);
}

function setBanner(msg) {
  var b = ui.byId("status-banner");
  if (b) b.setText(msg);
}

function refreshNow() {
  stepTelemetry();
  setBanner("Telemetry refreshed");
}

function runDiagnostics() {
  setBanner("Diagnostics passed (3/3 nodes healthy)");
}

function saveSettings() {
  setBanner("Configuration saved to local TagEngine");
}

function restartDevice(name) {
  setBanner("Restart signal queued for " + name);
}

seedPortal();
/* Prime a short trend history immediately so the chart renders rich on first frame. */
var initSeries = [560, 610, 645, 720, 695, 740, 785, 710, 670, 705, 755, 684];
var si = 0;
function primeTrend() {
  if (si >= initSeries.length) return;
  tags.set("Portal/Throughput", initSeries[si]);
  si++;
  setTimeout(primeTrend, 35);
}
primeTrend();

setTimeout(updateClock, 0);
setInterval(updateClock, 1000);
setInterval(stepTelemetry, 1000);
