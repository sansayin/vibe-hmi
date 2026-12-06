/* Dual-Dial Sport EV Instrument Cluster — TagEngine-Driven Simulation (QuickJS)
 *
 * All telemetry lives in TagEngine (EV/* tags).
 *   Hold [S]     -> Accelerate (sweeps both RPM & km/h needles smoothly at 60fps!)
 *   Hold [B]     -> Brake + Regen (sweeps needles down, illuminates red brake LED)
 *   [1][2][3][4] -> ECO / NORMAL / SPORT / BOOST
 *   [A] / [D]    -> Left / Right Turn Signal blinkers
 *   [L]          -> Toggle High Beam
 */

var turnLeftEnabled  = false;
var turnRightEnabled = false;
var blinkPhase       = false;
var keyAccelHeld     = false;
var keyBrakeHeld     = false;

function readNum(path, fallback) {
  var v = tags.get(path);
  return (typeof v === "number" && isFinite(v)) ? v : fallback;
}

function readBool(path) {
  return !!tags.get(path);
}

function modeParams(modeId) {
  if (modeId === 0) return { name: "ECO",    maxSpeed: 150.0, accelRate: 2.4, rpmScale: 0.025 };
  if (modeId === 1) return { name: "NORMAL", maxSpeed: 205.0, accelRate: 3.6, rpmScale: 0.028 };
  if (modeId === 3) return { name: "BOOST",  maxSpeed: 280.0, accelRate: 6.4, rpmScale: 0.031 };
  return                   { name: "SPORT",  maxSpeed: 250.0, accelRate: 5.0, rpmScale: 0.030 };
}

function updateModeHighlight(modeId, modeName, accelOn, brakeOn) {
  var ids = ["m-eco", "m-normal", "m-sport", "m-boost"];
  for (var i = 0; i < ids.length; ++i) {
    var el = ui.byId(ids[i]);
    if (!el) continue;
    if (i === modeId) {
      el.removeClass("mode-tab");
      el.addClass("mode-tab-active");
    } else {
      el.removeClass("mode-tab-active");
      el.addClass("mode-tab");
    }
  }
  var ml = ui.byId("mode-lbl");
  if (ml) ml.setText(modeName);
  var pl = ui.byId("pedal-lbl");
  if (pl) {
    if (accelOn)      pl.setText("ACCEL");
    else if (brakeOn) pl.setText("REGEN");
    else              pl.setText("ON");
  }
}

function updateBlinkers() {
  blinkPhase = !blinkPhase;
  tags.set("EV/TurnLeft",  turnLeftEnabled  && blinkPhase);
  tags.set("EV/TurnRight", turnRightEnabled && blinkPhase);
}

function seedTagEngineIfEmpty() {
  if (!readBool("EV/Ready")) {
    tags.set("EV/Ready", true);
    tags.set("EV/HighBeam", false);
    tags.set("EV/TurnLeft", false);
    tags.set("EV/TurnRight", false);
    tags.set("EV/DriveMode", 2); /* 0=ECO, 1=NORMAL, 2=SPORT, 3=BOOST */
    tags.set("EV/Gear", 3);
    tags.set("EV/SpeedKmh", 108.0);
    tags.set("EV/MotorKrpm", 3.4);
    tags.set("EV/PowerKw", 72.0);
    tags.set("EV/RegenKw", 0.0);
    tags.set("EV/SocPct", 94.0);
    tags.set("EV/RangeKm", 528.0);
    tags.set("EV/MotorTemp", 64.0);
    tags.set("EV/CabinTemp", 18.0);
    tags.set("EV/OdoKm", 14852.2);
    tags.set("EV/TripAKm", 862.2);
    tags.set("EV/TripBKm", 1436.9);
    tags.set("EV/AccelActive", false);
    tags.set("EV/BrakeActive", false);
    tags.set("EV/HighTempWarn", false);
  }
}

function stepPhysicsFromTags() {
  if (!readBool("EV/Ready")) return;
  var dt = 0.05; /* 50 ms */

  /* Read live state directly from TagEngine */
  var modeId    = Math.round(readNum("EV/DriveMode", 2));
  var mp        = modeParams(modeId);
  var speed     = readNum("EV/SpeedKmh", 0.0);
  var power     = readNum("EV/PowerKw", 0.0);
  var regen     = readNum("EV/RegenKw", 0.0);
  var soc       = readNum("EV/SocPct", 94.0);
  var odo       = readNum("EV/OdoKm", 14852.2);
  var tripA     = readNum("EV/TripAKm", 862.2);
  var motorTemp = readNum("EV/MotorTemp", 64.0);
  var accelOn   = keyAccelHeld || readBool("EV/AccelActive");
  var brakeOn   = keyBrakeHeld || readBool("EV/BrakeActive");

  if (accelOn && soc > 0.5) {
    var headroom = Math.max(0.14, 1.0 - (speed / (mp.maxSpeed * 1.10)));
    speed = Math.min(mp.maxSpeed, speed + mp.accelRate * headroom);
    power += (260.0 - power) * 0.35;
    regen += (0.0 - regen) * 0.45;
  } else if (brakeOn) {
    var prevSpeed = speed;
    var decel = (speed > 8.0) ? 6.2 : 3.0;
    speed = Math.max(0.0, speed - decel);
    power += (0.0 - power) * 0.50;
    var targetRegen = (prevSpeed > 4.0) ? Math.min(110.0, prevSpeed * 0.55) : 0.0;
    regen += (targetRegen - regen) * 0.40;
  } else {
    var drag = 0.16 + (speed * speed) * 0.000032;
    if (speed > 0.0) speed = Math.max(0.0, speed - drag);
    var cruisePwr = (speed > 2.0) ? (speed * 0.32) : 0.0;
    power += (cruisePwr - power) * 0.20;
    regen += (0.0 - regen) * 0.25;
  }

  /* Energy & thermal integration */
  var netPower = power - regen * 0.85;
  soc = Math.max(0.0, Math.min(100.0, soc - netPower * 0.00018));
  var distKm = (speed / 3600.0) * dt;
  odo   += distKm;
  tripA += distKm;
  motorTemp += ((48.0 + power * 0.22) - motorTemp) * 0.025;

  speed     = Math.max(0.0, Math.min(280.0, speed));
  power     = Math.max(0.0, Math.min(320.0, power));
  regen     = Math.max(0.0, Math.min(120.0, regen));
  motorTemp = Math.max(20.0, Math.min(120.0, motorTemp));

  /* Sport RPM needle surges slightly higher under throttle for lively feedback */
  var throttleSurge = accelOn ? 1.15 : 0.0;
  var krpm = Math.max(0.0, Math.min(8.0, speed * mp.rpmScale + throttleSurge));
  var rangeKm = soc * 5.6;

  /* Publish all updated telemetry back to TagEngine */
  tags.set("EV/SpeedKmh", speed);
  tags.set("EV/MotorKrpm", krpm);
  tags.set("EV/PowerKw", power);
  tags.set("EV/RegenKw", regen);
  tags.set("EV/SocPct", soc);
  tags.set("EV/RangeKm", rangeKm);
  tags.set("EV/MotorTemp", motorTemp);
  tags.set("EV/OdoKm", odo);
  tags.set("EV/TripAKm", tripA);
  tags.set("EV/HighTempWarn", motorTemp >= 90.0);

  updateModeHighlight(modeId, mp.name, accelOn, brakeOn);
}

/* Driver keyboard controls -> write directly to TagEngine */
function onKeyDown(key) {
  if (key === "s" || key === "S") {
    keyAccelHeld = true;
    keyBrakeHeld = false;
    tags.set("EV/AccelActive", true);
    tags.set("EV/BrakeActive", false);
  } else if (key === "b" || key === "B") {
    keyBrakeHeld = true;
    keyAccelHeld = false;
    tags.set("EV/BrakeActive", true);
    tags.set("EV/AccelActive", false);
  } else if (key === "1") {
    tags.set("EV/DriveMode", 0);
  } else if (key === "2") {
    tags.set("EV/DriveMode", 1);
  } else if (key === "3") {
    tags.set("EV/DriveMode", 2);
  } else if (key === "4") {
    tags.set("EV/DriveMode", 3);
  } else if (key === "a" || key === "A") {
    turnLeftEnabled = !turnLeftEnabled;
    if (turnLeftEnabled) turnRightEnabled = false;
    tags.set("EV/TurnLeft", turnLeftEnabled);
    tags.set("EV/TurnRight", false);
  } else if (key === "d" || key === "D") {
    turnRightEnabled = !turnRightEnabled;
    if (turnRightEnabled) turnLeftEnabled = false;
    tags.set("EV/TurnRight", turnRightEnabled);
    tags.set("EV/TurnLeft", false);
  } else if (key === "l" || key === "L") {
    tags.set("EV/HighBeam", !readBool("EV/HighBeam"));
  }
}

function onKeyUp(key) {
  if (key === "s" || key === "S") {
    keyAccelHeld = false;
    tags.set("EV/AccelActive", false);
  } else if (key === "b" || key === "B") {
    keyBrakeHeld = false;
    tags.set("EV/BrakeActive", false);
  }
}

seedTagEngineIfEmpty();
setInterval(stepPhysicsFromTags, 50);
setInterval(updateBlinkers, 450);
