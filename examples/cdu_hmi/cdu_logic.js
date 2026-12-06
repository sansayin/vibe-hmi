var flow = 0, tSupply = 0, tReturn = 0;

function renderPower() {
  var dt = tReturn - tSupply;
  var kw = flow * dt * 0.0697;
  var unit = app.get("tempUnit", "C");
  var dtShown = (unit === "F") ? dt * 1.8 : dt;
  var label = (unit === "F") ? "F" : "C";
  var text = "ΔT " + dtShown.toFixed(1) + " " + label + "   " + kw.toFixed(2) + " kW    127.0.0.1:5020";
  var node = ui.byId("calc-power");
  if (node) node.setText(text);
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
