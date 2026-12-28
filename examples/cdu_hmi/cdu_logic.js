var flow = 0, tSupply = 0, tReturn = 0;
var simTimer = null;
var simTick = 0;

function isSimOn() {
  return !!app.get("simOn", false);
}

function readNum(path, fallback) {
  var v = tags.get(path);
  return (typeof v === "number" && isFinite(v)) ? v : fallback;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

function renderPower() {
  var dt = tReturn - tSupply;
  var kw = flow * dt * 0.0697;
  var unit = app.get("tempUnit", "C");
  var dtShown = (unit === "F") ? dt * 1.8 : dt;
  var label = (unit === "F") ? "F" : "C";
  var src = isSimOn() ? "[SIM]" : "127.0.0.1:5020";
  var text = "ΔT " + dtShown.toFixed(1) + " " + label + "   " + kw.toFixed(2) + " kW    " + src;
  var node = ui.byId("calc-power");
  if (node) node.setText(text);
}

function syncSimButton() {
  var btn = ui.byId("sim-btn");
  if (!btn) return;
  if (isSimOn()) {
    btn.addClass("primary");
    btn.setText("Sim: ON");
  } else {
    btn.removeClass("primary");
    btn.setText("Sim: OFF");
  }
}

function stepSim() {
  simTick += 1;
  tags.set("CDU/Sys/Heartbeat", (simTick % 2) === 0);

  var pumps = ["CDU/P01", "CDU/P02", "CDU/P03"];
  var totalHz = 0;
  var runningCount = 0;
  for (var i = 0; i < pumps.length; ++i) {
    var run = !!tags.get(pumps[i] + "/Run");
    var hz = readNum(pumps[i] + "/Freq_Hz", run ? 42 : 0);
    var targetHz = run ? 45.0 : 0.0;
    if (hz < targetHz) hz = Math.min(targetHz, hz + 4.5);
    else if (hz > targetHz) hz = Math.max(targetHz, hz - 4.5);
    hz = round1(hz);
    tags.set(pumps[i] + "/Freq_Hz", hz);
    totalHz += hz;
    if (run) runningCount += 1;
  }
  tags.set("CDU/Sys/Running", runningCount > 0);

  var vPri = clamp(readNum("CDU/Valve_Primary", 62), 0, 100);
  var vByp = clamp(readNum("CDU/Valve_Bypass", 20), 0, 100);

  var curFlow = readNum("CDU/Flow_LPM", 260);
  var ripple = Math.sin(simTick * 0.45) * 2.5;
  var targetFlow = clamp(totalHz * 3.1 * (1.0 - 0.25 * (vByp / 100.0)) + ripple, 0, 400);
  var nextFlow = round1(curFlow + (targetFlow - curFlow) * 0.35);
  tags.set("CDU/Flow_LPM", nextFlow);

  var curDp = readNum("CDU/DeltaP_bar", 1.8);
  var targetDp = clamp((nextFlow / 160.0) * 1.1, 0, 5.0);
  var nextDp = round2(curDp + (targetDp - curDp) * 0.35);
  tags.set("CDU/DeltaP_bar", nextDp);
  tags.set("CDU/P_Outlet1", round2(0.8 + nextDp * 1.4));

  var sp = clamp(readNum("CDU/SP/Temp_C", 30), 20, 45);
  var curSup = readNum("CDU/T_Supply", sp);
  var coolOffset = (1.0 - vPri / 100.0) * 8.5 + (runningCount === 0 ? 5.0 : 0.0);
  var targetSup = clamp(sp + coolOffset - 2.0 + Math.sin(simTick * 0.25) * 0.3, 18, 65);
  var nextSup = round1(curSup + (targetSup - curSup) * 0.25);
  tags.set("CDU/T_Supply", nextSup);
  tags.set("CDU/T_Supply2", round1(nextSup + 0.3));

  var heatKw = 55.0;
  var targetDt = (nextFlow > 15.0) ? (heatKw / (nextFlow * 0.0697)) : 14.0;
  var targetRet = clamp(nextSup + targetDt, 22, 68);
  var curRet = readNum("CDU/T_Return", targetRet);
  tags.set("CDU/T_Return", round1(curRet + (targetRet - curRet) * 0.3));

  var curLvl = readNum("CDU/TankLevel_mm", 720);
  var targetLvl = clamp(760 - runningCount * 35 + Math.sin(simTick * 0.2) * 12, 120, 950);
  tags.set("CDU/TankLevel_mm", round1(curLvl + (targetLvl - curLvl) * 0.2));
}

function startSimLoop() {
  if (simTimer !== null) return;
  stepSim();
  simTimer = setInterval(stepSim, 500);
}

function stopSimLoop() {
  if (simTimer !== null) {
    clearInterval(simTimer);
    simTimer = null;
  }
}

function toggleSim() {
  var next = !isSimOn();
  app.set("simOn", next);
  if (next) startSimLoop();
  else stopSimLoop();
  syncSimButton();
  renderPower();
}

function onFlow(v) { flow = (typeof v === "number") ? v : 0; renderPower(); }
function onSupply(v) { tSupply = (typeof v === "number") ? v : 0; renderPower(); }
function onReturn(v) { tReturn = (typeof v === "number") ? v : 0; renderPower(); }

tags.on("CDU/Flow_LPM", onFlow);
tags.on("CDU/T_Supply", onSupply);
tags.on("CDU/T_Return", onReturn);
onFlow(tags.get("CDU/Flow_LPM"));
onSupply(tags.get("CDU/T_Supply"));
onReturn(tags.get("CDU/T_Return"));
syncSimButton();
if (isSimOn()) startSimLoop();

function nudgeTemp(delta) {
  var cur = tags.get("CDU/SP/Temp_C");
  if (cur === null || typeof cur !== "number") cur = 0;
  var next = Math.round((cur + delta) * 10) / 10;
  if (next < 20) next = 20;
  if (next > 45) next = 45;
  tags.set("CDU/SP/Temp_C", next);
}

function toggleTempUnit() {
  var unit = app.get("tempUnit", "C");
  unit = (unit === "F") ? "C" : "F";
  app.set("tempUnit", unit);
  renderPower();
}
