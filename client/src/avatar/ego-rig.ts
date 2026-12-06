import * as T from "three";

export interface EgoFlightPose {
  airborne: boolean;
  altitude: number;
  pitch: number;
  roll: number;
  yaw: number;
  airspeed: number;
  pitchInput: number;
  rollInput: number;
  yawInput: number;
  throttle?: number;
}

export interface EgoUpdateInput {
  active: boolean;
  mode: string | null;
  x: number;
  y: number;
  z: number;
  bearing: number;
  cameraPitch: number;
  avatarYaw: number;
  rideLean: number;
  rideDistance: number;
  speed: number;
  clock: number;
  flight?: EgoFlightPose | null;
}

export interface EgoRig {
  group: T.Group;
  update(input: EgoUpdateInput): void;
}

const { clamp } = T.MathUtils;
const UP = new T.Vector3(0, 1, 0);

function makeMaterials() {
  const skin = new T.MeshStandardMaterial({
    color: "#f8c7a2", roughness: 0.72, metalness: 0.02, emissive: "#3a2216", emissiveIntensity: 0.22,
  });
  const skinShade = new T.MeshStandardMaterial({
    color: "#e6a785", roughness: 0.76, metalness: 0.02, emissive: "#2e1a12", emissiveIntensity: 0.18,
  });
  const sleeve = new T.MeshStandardMaterial({
    color: "#f8efd6", roughness: 0.84, metalness: 0.02, emissive: "#332e22", emissiveIntensity: 0.18,
  });
  const cuff = new T.MeshStandardMaterial({
    color: "#2f6e77", roughness: 0.72, metalness: 0.04, emissive: "#11282c", emissiveIntensity: 0.22,
  });
  const cuffTrim = new T.MeshStandardMaterial({
    color: "#4d9499", roughness: 0.65, metalness: 0.08, emissive: "#152c2e", emissiveIntensity: 0.2,
  });
  const darkMetal = new T.MeshStandardMaterial({ color: "#2c3940", roughness: 0.44, metalness: 0.3 });
  const brushedMetal = new T.MeshStandardMaterial({ color: "#c4cec8", roughness: 0.34, metalness: 0.4 });
  const rubber = new T.MeshStandardMaterial({ color: "#253037", roughness: 0.85, metalness: 0.05 });
  const leather = new T.MeshStandardMaterial({ color: "#684334", roughness: 0.74, metalness: 0.06, emissive: "#1c100b", emissiveIntensity: 0.18 });
  const brass = new T.MeshStandardMaterial({ color: "#ddb35c", roughness: 0.32, metalness: 0.45, emissive: "#382a10", emissiveIntensity: 0.2 });
  const scarlet = new T.MeshStandardMaterial({ color: "#be342f", roughness: 0.38, metalness: 0.18, emissive: "#2c0b09", emissiveIntensity: 0.2 });
  return {
    skin, skinShade, sleeve, cuff, cuffTrim, darkMetal, brushedMetal, rubber, leather, brass, scarlet,
  };
}

type Palette = ReturnType<typeof makeMaterials>;

function buildTube(
  parent: T.Object3D,
  material: T.Material,
  a: [number, number, number],
  b: [number, number, number],
  rBottom: number,
  rTop = rBottom,
  segments = 12,
) {
  const start = new T.Vector3(...a);
  const end = new T.Vector3(...b);
  const delta = end.clone().sub(start);
  const length = Math.max(0.001, delta.length());
  const mesh = new T.Mesh(new T.CylinderGeometry(rTop, rBottom, length, segments), material);
  mesh.position.lerpVectors(start, end, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, delta.divideScalar(length));
  parent.add(mesh);
  return mesh;
}

/**
 * 精致的第一人称握持手部与前臂：
 * - 手掌、卷曲四指、拇指、腕部、深青袖口、暖米色外套前臂。
 * - `side`: -1 左手，+1 右手；`gripAxis`: "y" 竖握驾驶盘手柄 / "x" 横握手把。
 */
function buildGrippingHand(
  side: -1 | 1,
  gripAxis: "x" | "y",
  m: Palette,
) {
  const hand = new T.Group();
  hand.name = side < 0 ? "ego-left-hand" : "ego-right-hand";

  // Smooth sculpted back-of-hand (dorsum) bridging seamlessly into the wrist & curled fingers.
  const palm = new T.Mesh(new T.SphereGeometry(0.040, 14, 12), m.skin);
  if (gripAxis === "y") {
    palm.scale.set(0.68, 1.06, 1.12);
    palm.position.set(side * 0.020, -0.002, 0.020);
  } else {
    palm.scale.set(1.06, 0.64, 1.08);
    palm.position.set(0, 0.018, 0.020);
  }
  hand.add(palm);

  // Seamless wrist bridge connecting palm cleanly to the teal cuff (no joint gap).
  const wristBridge = new T.Mesh(new T.CylinderGeometry(0.028, 0.032, 0.048, 12), m.skin);
  wristBridge.rotation.x = Math.PI / 2;
  wristBridge.position.set(gripAxis === "y" ? side * 0.020 : 0.004 * side, gripAxis === "y" ? -0.008 : 0.010, 0.052);
  hand.add(wristBridge);

  // Cohesive curled fingers hugging snugly around the yoke horn / handlebar grip.
  const fingerBaseGeo = new T.CapsuleGeometry(0.0082, 0.022, 4, 8);
  const fingerTipGeo = new T.CapsuleGeometry(0.0076, 0.018, 4, 8);
  for (let i = 0; i < 4; i++) {
    const offset = (i - 1.5) * 0.0168;
    const finger = new T.Group();
    if (gripAxis === "y") {
      // Vertical yoke grip: fingers arc neatly from outer back-of-hand around the front of the horn.
      finger.position.set(side * 0.012, offset, -0.006);
      const prox = new T.Mesh(fingerBaseGeo, m.skin);
      prox.rotation.set(0.22, 0, side * 1.38);
      prox.position.set(-side * 0.011, 0, -0.010);
      const dist = new T.Mesh(fingerTipGeo, m.skinShade);
      dist.rotation.set(-0.35, 0, side * 1.48);
      dist.position.set(-side * 0.024, 0, 0.004);
      finger.add(prox, dist);
    } else {
      // Horizontal handlebar grip: fingers arch smoothly over the top and wrap forward/down around grip.
      finger.position.set(offset, 0.015, -0.008);
      const prox = new T.Mesh(fingerBaseGeo, m.skin);
      prox.rotation.x = Math.PI / 2 + 0.32;
      prox.position.set(0, -0.005, -0.012);
      const dist = new T.Mesh(fingerTipGeo, m.skinShade);
      dist.rotation.x = Math.PI - 0.28;
      dist.position.set(0, -0.022, -0.016);
      finger.add(prox, dist);
    }
    hand.add(finger);
  }

  // Natural tucked thumb hugging cleanly around the upper-inner contour of the grip.
  const thumb = new T.Mesh(new T.CapsuleGeometry(0.009, 0.026, 4, 8), m.skin);
  if (gripAxis === "y") {
    thumb.position.set(-side * 0.006, 0.036, 0.014);
    thumb.rotation.set(0.32, 0, side * 0.92);
  } else {
    thumb.position.set(-side * 0.034, 0.012, 0.008);
    thumb.rotation.set(0.45, 0, -side * 1.28);
  }
  hand.add(thumb);

  // Wrist anchor used to aim forearm cleanly back toward the pilot/rider's shoulder.
  const wrist = new T.Object3D();
  wrist.position.set(
    gripAxis === "y" ? side * 0.020 : side * 0.004,
    gripAxis === "y" ? -0.008 : 0.010,
    0.058,
  );
  hand.add(wrist);

  // Separate forearm rig aimed every frame from wrist -> shoulder (+Z points toward shoulder via Object3D.lookAt).
  const forearm = new T.Group();
  const cuffMesh = new T.Mesh(new T.CylinderGeometry(0.041, 0.035, 0.058, 14), m.cuff);
  cuffMesh.rotation.x = Math.PI / 2;
  cuffMesh.position.z = 0.026;
  const cuffBand = new T.Mesh(new T.TorusGeometry(0.0355, 0.0042, 6, 16), m.cuffTrim);
  cuffBand.position.z = 0.002;
  const sleeveMesh = new T.Mesh(new T.CylinderGeometry(0.056, 0.041, 0.38, 14), m.sleeve);
  sleeveMesh.rotation.x = Math.PI / 2;
  sleeveMesh.position.z = 0.23;
  forearm.add(cuffMesh, cuffBand, sleeveMesh);

  return { hand, wrist, forearm };
}

function aimForearm(
  forearm: T.Group,
  wristWorldPos: T.Vector3,
  shoulderLocal: T.Vector3,
  root: T.Object3D,
) {
  const wristLocal = root.worldToLocal(wristWorldPos.clone());
  forearm.position.copy(wristLocal);
  forearm.lookAt(root.localToWorld(shoulderLocal.clone()));
}

/**
 * 北京一号第一人称座舱内饰：
 * 含仪表面板、随俯仰/滚转实时动作的机械姿态仪、空速/高度/航向指针表、双发油门推杆、双柄驾驶盘与握持双手。
 */
function buildPlaneCockpit(m: Palette) {
  const root = new T.Group();
  root.name = "ego-plane-cockpit";
  root.visible = false;

  const panelMat = new T.MeshStandardMaterial({ color: "#263238", roughness: 0.62, metalness: 0.25 });
  const subPlateMat = new T.MeshStandardMaterial({ color: "#43535b", roughness: 0.45, metalness: 0.38 });
  const dialFaceMat = new T.MeshStandardMaterial({ color: "#1a2328", roughness: 0.55, metalness: 0.15 });
  const glassLensMat = new T.MeshStandardMaterial({
    color: "#cde6f2", transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0.3,
  });

  // Curved leather glare shield & main instrument panel seated cleanly under the windshield.
  const panel = new T.Mesh(new T.BoxGeometry(0.66, 0.23, 0.05), panelMat);
  panel.position.set(0, 0.99, -0.81);
  panel.rotation.x = -0.14;
  root.add(panel);

  const subPlate = new T.Mesh(new T.BoxGeometry(0.58, 0.175, 0.012), subPlateMat);
  subPlate.position.set(0, 0.995, -0.783);
  subPlate.rotation.x = -0.14;
  root.add(subPlate);

  const coaming = new T.Mesh(new T.CylinderGeometry(0.036, 0.042, 0.70, 12), m.leather);
  coaming.rotation.z = Math.PI / 2;
  coaming.position.set(0, 1.11, -0.80);
  root.add(coaming);

  // Crisp engraved "北京-1" nameplate above the center attitude indicator.
  const plaque = new T.Mesh(new T.BoxGeometry(0.102, 0.024, 0.008), m.brass);
  plaque.position.set(0, 1.076, -0.774);
  plaque.rotation.x = -0.14;
  root.add(plaque);
  let plaqueMap: T.CanvasTexture | null = null;
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    const ctx = cv.getContext?.("2d");
    if (ctx && typeof ctx.fillText === "function") {
      cv.width = 256;
      cv.height = 64;
      ctx.fillStyle = "#b4332e";
      ctx.fillRect(4, 4, 248, 56);
      ctx.strokeStyle = "#e8c468";
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, 244, 52);
      ctx.fillStyle = "#fff6df";
      ctx.font = 'bold 34px "KaiTi","STKaiti","Microsoft YaHei",serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("北京-1", 128, 34);
      plaqueMap = new T.CanvasTexture(cv);
      plaqueMap.colorSpace = T.SRGBColorSpace;
    }
  }
  const plaqueFace = new T.Mesh(
    new T.PlaneGeometry(0.094, 0.021),
    plaqueMap ? new T.MeshBasicMaterial({ map: plaqueMap }) : m.scarlet,
  );
  plaqueFace.position.set(0, 1.076, -0.769);
  plaqueFace.rotation.x = -0.14;
  root.add(plaqueFace);

  // Live Mechanical Attitude Indicator (ADI) centered at (0, 1.01, -0.774).
  const adiGroup = new T.Group();
  adiGroup.position.set(0, 1.005, -0.774);
  adiGroup.rotation.x = -0.14;
  root.add(adiGroup);

  const adiBezel = new T.Mesh(new T.TorusGeometry(0.045, 0.0085, 8, 22), m.darkMetal);
  adiGroup.add(adiBezel);
  const adiBack = new T.Mesh(new T.CircleGeometry(0.043, 20), dialFaceMat);
  adiBack.position.z = -0.003;
  adiGroup.add(adiBack);

  const horizonPivot = new T.Group();
  horizonPivot.name = "ego-adi-horizon";
  adiGroup.add(horizonPivot);
  const skyHalf = new T.Mesh(
    new T.CircleGeometry(0.034, 18, 0, Math.PI),
    new T.MeshBasicMaterial({ color: "#5aa5d8" }),
  );
  skyHalf.position.z = 0.001;
  const earthHalf = new T.Mesh(
    new T.CircleGeometry(0.034, 18, Math.PI, Math.PI),
    new T.MeshBasicMaterial({ color: "#9b6a42" }),
  );
  earthHalf.position.z = 0.001;
  const horizonLine = new T.Mesh(
    new T.BoxGeometry(0.068, 0.0035, 0.002),
    new T.MeshBasicMaterial({ color: "#f6f2e2" }),
  );
  horizonLine.position.z = 0.002;
  horizonPivot.add(skyHalf, earthHalf, horizonLine);

  // Fixed golden aircraft reference wings inside the ADI bezel.
  const adiRef = new T.Mesh(
    new T.BoxGeometry(0.046, 0.004, 0.002),
    new T.MeshBasicMaterial({ color: "#f6c95a" }),
  );
  adiRef.position.z = 0.004;
  const adiDot = new T.Mesh(
    new T.CircleGeometry(0.0045, 10),
    new T.MeshBasicMaterial({ color: "#f6c95a" }),
  );
  adiDot.position.z = 0.0045;
  const adiGlass = new T.Mesh(new T.CircleGeometry(0.044, 18), glassLensMat);
  adiGlass.position.z = 0.0055;
  adiGroup.add(adiRef, adiDot, adiGlass);

  // Helper to build crisp printed analog dial with subtle glow & live rotating needle.
  function makeDial(x: number, y: number, radius: number, needleColor: string, label: string) {
    const dial = new T.Group();
    dial.position.set(x, y, -0.774);
    dial.rotation.x = -0.14;
    root.add(dial);
    dial.add(new T.Mesh(new T.TorusGeometry(radius, 0.0052, 8, 20), m.brushedMetal));
    let faceMat: T.Material = dialFaceMat;
    if (typeof document !== "undefined") {
      const cv = document.createElement("canvas");
      const ctx = cv.getContext?.("2d");
      if (ctx && typeof ctx.fillText === "function") {
        cv.width = cv.height = 128;
        ctx.fillStyle = "#162126";
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = "#c8dad6";
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          ctx.lineWidth = i % 3 === 0 ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(64 + Math.sin(a) * 42, 64 - Math.cos(a) * 42);
          ctx.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56);
          ctx.stroke();
        }
        ctx.fillStyle = "#95b9bc";
        ctx.font = "bold 18px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, 64, 94);
        const tex = new T.CanvasTexture(cv);
        tex.colorSpace = T.SRGBColorSpace;
        faceMat = new T.MeshBasicMaterial({ map: tex });
      }
    }
    const face = new T.Mesh(new T.CircleGeometry(radius * 0.94, 20), faceMat);
    face.position.z = -0.001;
    dial.add(face);
    const needlePivot = new T.Group();
    needlePivot.position.z = 0.0025;
    const needle = new T.Mesh(
      new T.BoxGeometry(0.0034, radius * 0.74, 0.0015),
      new T.MeshBasicMaterial({ color: needleColor }),
    );
    needle.position.y = radius * 0.27;
    needlePivot.add(needle);
    const pin = new T.Mesh(new T.CircleGeometry(0.0046, 8), m.brushedMetal);
    pin.position.z = 0.001;
    needlePivot.add(pin);
    dial.add(needlePivot);
    const lens = new T.Mesh(new T.CircleGeometry(radius * 0.94, 16), glassLensMat);
    lens.position.z = 0.0045;
    dial.add(lens);
    return needlePivot;
  }

  const airspeedNeedle = makeDial(-0.115, 1.008, 0.036, "#f7f3e4", "SPD");
  const altimeterNeedle = makeDial(0.115, 1.008, 0.036, "#f7f3e4", "ALT");
  const rpmNeedle = makeDial(-0.205, 0.985, 0.030, "#f5be5b", "RPM");
  const compassNeedle = makeDial(0.205, 0.985, 0.030, "#ee6d56", "HDG");

  // Center-right Twin Engine Throttle Quadrant (authentic Beijing-1 twin-prop controls!).
  const quadrant = new T.Group();
  quadrant.position.set(0.19, 0.87, -0.64);
  root.add(quadrant);
  const housing = new T.Mesh(new T.BoxGeometry(0.078, 0.075, 0.13), m.darkMetal);
  quadrant.add(housing);
  const throttleLevers: T.Group[] = [];
  for (const offset of [-0.018, 0.018]) {
    const lever = new T.Group();
    lever.position.set(offset, 0.02, 0);
    quadrant.add(lever);
    const rod = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.088, 8), m.brushedMetal);
    rod.position.y = 0.044;
    const knob = new T.Mesh(new T.SphereGeometry(0.013, 10, 8), m.scarlet);
    knob.position.y = 0.092;
    lever.add(rod, knob);
    throttleLevers.push(lever);
  }

  // Dual-Horn Aircraft Control Yoke (pushes/pulls with pitch, rotates with roll!).
  const yokeColumn = new T.Group();
  yokeColumn.name = "ego-flight-yoke";
  yokeColumn.position.set(0, 0.955, -0.60);
  root.add(yokeColumn);

  const shaft = new T.Mesh(new T.CylinderGeometry(0.017, 0.019, 0.30, 12), m.brushedMetal);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.14;
  yokeColumn.add(shaft);

  const yokeWheel = new T.Group();
  yokeColumn.add(yokeWheel);

  // Center yoke hub with classic scarlet medallion.
  const hub = new T.Mesh(new T.BoxGeometry(0.095, 0.056, 0.032), m.darkMetal);
  yokeWheel.add(hub);
  const medallion = new T.Mesh(new T.CircleGeometry(0.018, 14), m.scarlet);
  medallion.position.z = 0.017;
  yokeWheel.add(medallion);
  const medallionRing = new T.Mesh(new T.TorusGeometry(0.018, 0.0028, 6, 14), m.brass);
  medallionRing.position.z = 0.0175;
  yokeWheel.add(medallionRing);

  // Horizontal yoke crossbar & twin curved horns with pilot hands gripping them!
  buildTube(yokeWheel, m.darkMetal, [-0.155, -0.018, 0], [0.155, -0.018, 0], 0.015, 0.015, 10);
  const leftHand = buildGrippingHand(-1, "y", m);
  const rightHand = buildGrippingHand(1, "y", m);
  for (const [side, pilotHand] of [[-1, leftHand], [1, rightHand]] as const) {
    // Lower curve into vertical sculpted horn grip.
    buildTube(yokeWheel, m.darkMetal, [side * 0.152, -0.018, 0], [side * 0.168, 0.025, 0.004], 0.015, 0.016, 10);
    buildTube(yokeWheel, m.rubber, [side * 0.168, 0.025, 0.004], [side * 0.162, 0.135, 0.008], 0.017, 0.016, 10);
    const cap = new T.Mesh(new T.SphereGeometry(0.017, 10, 8), m.darkMetal);
    cap.position.set(side * 0.162, 0.138, 0.008);
    yokeWheel.add(cap);
    pilotHand.hand.position.set(side * 0.165, 0.075, 0.006);
    yokeWheel.add(pilotHand.hand);
    root.add(pilotHand.forearm);
  }

  const leftShoulder = new T.Vector3(-0.26, 0.82, -0.06);
  const rightShoulder = new T.Vector3(0.26, 0.82, -0.06);
  const tmpWrist = new T.Vector3();

  return {
    root,
    update(input: EgoUpdateInput) {
      const f = input.flight;
      if (!f) return;
      root.position.set(input.x, f.altitude, input.z);
      root.rotation.order = "YXZ";
      root.rotation.set(f.pitch, input.avatarYaw, f.roll);

      // Animate mechanical attitude indicator (pitch vertical shift + bank roll rotation).
      horizonPivot.rotation.z = -f.roll;
      const pitchShift = clamp(f.pitch * 0.010, -0.010, 0.010);
      horizonPivot.position.y = -pitchShift;

      // Animate analog gauge needles.
      airspeedNeedle.rotation.z = 2.1 - clamp(f.airspeed / 36, 0, 1) * 4.2;
      altimeterNeedle.rotation.z = -(f.altitude / 100) * Math.PI * 2;
      const rpmNorm = f.airborne ? clamp(0.35 + (f.airspeed / 34) * 0.65, 0.25, 1) : 0.15;
      rpmNeedle.rotation.z = 1.9 - rpmNorm * 3.8;
      compassNeedle.rotation.z = f.yaw;

      // Animate twin throttle levers.
      const throttle = f.throttle ?? (f.airborne ? clamp(f.airspeed / 34, 0.12, 1) : 0.08);
      const leverAngle = 0.45 - throttle * 0.95;
      for (const lever of throttleLevers) lever.rotation.x = leverAngle;

      // Animate control yoke push/pull (pitch) & rotation (roll) + connected hands/forearms.
      yokeColumn.position.z = -0.60 + f.pitchInput * 0.052;
      yokeWheel.rotation.z = f.rollInput * 0.54;

      root.updateMatrixWorld(true);
      leftHand.wrist.getWorldPosition(tmpWrist);
      aimForearm(leftHand.forearm, tmpWrist, leftShoulder, root);
      rightHand.wrist.getWorldPosition(tmpWrist);
      aimForearm(rightHand.forearm, tmpWrist, rightShoulder, root);
    },
  };
}

/**
 * 电动车 / 自行车 / 滑板车 第一人称车把、仪表与骑行双手。
 */
function buildGroundHandlebars(m: Palette) {
  const root = new T.Group();
  root.name = "ego-ground-rig";
  root.visible = false;

  const steerPivot = new T.Group();
  root.add(steerPivot);

  // ---- E-Bike Handlebar, Fairing, Mirrors & Live Digital Speedometer ----
  const ebike = new T.Group();
  ebike.name = "ego-ebike";
  steerPivot.add(ebike);

  const ebikePaint = new T.MeshStandardMaterial({ color: "#346a65", roughness: 0.42, metalness: 0.18 });
  const ebikeAccent = new T.MeshStandardMaterial({ color: "#e1e5d8", roughness: 0.55, metalness: 0.08 });
  const mirrorGlass = new T.MeshStandardMaterial({
    color: "#a8cde0",
    emissive: "#557b8f",
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Sculpted handlebar cowling & upper fairing nose.
  const cowl = new T.Mesh(new T.BoxGeometry(0.30, 0.11, 0.14), ebikePaint);
  cowl.position.set(0, -0.055, -0.05);
  cowl.rotation.x = 0.22;
  ebike.add(cowl);
  const cowlCrown = new T.Mesh(new T.BoxGeometry(0.24, 0.045, 0.13), ebikeAccent);
  cowlCrown.position.set(0, -0.005, -0.065);
  cowlCrown.rotation.x = 0.28;
  ebike.add(cowlCrown);
  const visor = new T.Mesh(
    new T.BoxGeometry(0.22, 0.075, 0.012),
    new T.MeshStandardMaterial({ color: "#223438", transparent: true, opacity: 0.62, roughness: 0.15 }),
  );
  visor.position.set(0, 0.045, -0.105);
  visor.rotation.x = 0.48;
  ebike.add(visor);

  // Live Digital LCD Speedometer & Battery Cluster (CanvasTexture).
  let speedCanvas: HTMLCanvasElement | null = null;
  let speedCtx: CanvasRenderingContext2D | null = null;
  let speedTexture: T.CanvasTexture | null = null;
  let lastSpeedText = "";
  if (typeof document !== "undefined") {
    const cv = document.createElement("canvas");
    const ctx = cv.getContext?.("2d");
    if (ctx && typeof ctx.fillText === "function") {
      cv.width = 256;
      cv.height = 128;
      speedCanvas = cv;
      speedCtx = ctx;
      speedTexture = new T.CanvasTexture(cv);
      speedTexture.colorSpace = T.SRGBColorSpace;
    }
  }
  const dashFrame = new T.Mesh(new T.BoxGeometry(0.158, 0.086, 0.022), m.darkMetal);
  dashFrame.position.set(0, 0.018, -0.022);
  dashFrame.rotation.x = -0.78;
  ebike.add(dashFrame);
  const dashScreen = new T.Mesh(
    new T.PlaneGeometry(0.138, 0.068),
    speedTexture
      ? new T.MeshBasicMaterial({ map: speedTexture })
      : new T.MeshBasicMaterial({ color: "#152b30" }),
  );
  dashScreen.position.set(0, 0.026, -0.013);
  dashScreen.rotation.x = -0.78;
  ebike.add(dashScreen);

  function drawEbikeDash(kmh: number) {
    if (!speedCtx || !speedCanvas || !speedTexture) return;
    const text = kmh.toFixed(0).padStart(2, "0");
    if (text === lastSpeedText) return;
    lastSpeedText = text;
    const ctx = speedCtx;
    ctx.fillStyle = "#102127";
    ctx.fillRect(0, 0, 256, 128);
    // Subtle cyan top bezel glow line.
    ctx.fillStyle = "#48b6a3";
    ctx.fillRect(12, 10, 232, 4);
    // Battery bars (5 emerald bars).
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < 4 ? "#59d494" : "#3a6e63";
      ctx.fillRect(16 + i * 16, 24, 12, 18);
    }
    ctx.fillStyle = "#8fd4c6";
    ctx.font = "600 18px monospace";
    ctx.textAlign = "right";
    ctx.fillText("READY", 240, 39);
    // Large speed readout.
    ctx.fillStyle = "#f2fbf8";
    ctx.font = "700 62px monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, 118, 104);
    ctx.fillStyle = "#8cbcb6";
    ctx.font = "600 22px monospace";
    ctx.textAlign = "left";
    ctx.fillText("km/h", 172, 102);
    speedTexture.needsUpdate = true;
  }
  drawEbikeDash(0);

  // Swept e-bike handlebars, grips, switch pods, brake levers & twin rearview mirrors!
  const ebikeBrakes: T.Group[] = [];
  for (const side of [-1, 1] as const) {
    buildTube(ebike, m.darkMetal, [side * 0.10, -0.018, -0.02], [side * 0.20, 0.004, 0.008], 0.014);
    buildTube(ebike, m.rubber, [side * 0.20, 0.004, 0.008], [side * 0.34, 0.004, 0.042], 0.0195);
    // Grip end-cap chrome ring.
    const cap = new T.Mesh(new T.SphereGeometry(0.0195, 10, 8), m.brushedMetal);
    cap.position.set(side * 0.343, 0.004, 0.043);
    ebike.add(cap);
    // Switchgear cluster beside inner grip.
    const pod = new T.Mesh(new T.BoxGeometry(0.036, 0.044, 0.046), m.darkMetal);
    pod.position.set(side * 0.185, 0.006, 0.005);
    ebike.add(pod);
    if (side < 0) {
      const hornBtn = new T.Mesh(new T.BoxGeometry(0.014, 0.014, 0.012), m.scarlet);
      hornBtn.position.set(-0.182, 0.014, 0.028);
      ebike.add(hornBtn);
    }
    // Pivoting silver brake lever ahead of the grip.
    const leverPivot = new T.Group();
    leverPivot.position.set(side * 0.185, -0.002, -0.028);
    ebike.add(leverPivot);
    buildTube(leverPivot, m.brushedMetal, [0, 0, 0], [side * 0.11, -0.004, 0.022], 0.006, 0.005, 8);
    ebikeBrakes.push(leverPivot);

    // Classic campus e-bike rearview mirror stalk & oval mirror frame.
    buildTube(ebike, m.darkMetal, [side * 0.17, 0.022, -0.015], [side * 0.26, 0.115, -0.045], 0.0055);
    buildTube(ebike, m.darkMetal, [side * 0.26, 0.115, -0.045], [side * 0.34, 0.132, -0.045], 0.005);
    const mirrorBack = new T.Mesh(new T.SphereGeometry(0.048, 12, 10), m.darkMetal);
    mirrorBack.scale.set(1.25, 0.82, 0.26);
    mirrorBack.position.set(side * 0.365, 0.138, -0.048);
    mirrorBack.rotation.y = -side * 0.32;
    ebike.add(mirrorBack);
    const mirrorFace = new T.Mesh(new T.CircleGeometry(0.044, 14), mirrorGlass);
    mirrorFace.scale.set(1.20, 0.78, 1);
    mirrorFace.position.set(side * 0.362, 0.138, -0.036);
    mirrorFace.rotation.y = -side * 0.32;
    ebike.add(mirrorFace);
  }

  // ---- Bicycle Handlebar, Stem, Classic Brass Bell & Brake Levers ----
  const bike = new T.Group();
  bike.name = "ego-bike";
  steerPivot.add(bike);

  const bikePaint = new T.MeshStandardMaterial({ color: "#496f80", roughness: 0.45, metalness: 0.28 });
  buildTube(bike, bikePaint, [0, -0.20, -0.03], [0, -0.015, -0.015], 0.017);
  const stemClamp = new T.Mesh(new T.CylinderGeometry(0.023, 0.023, 0.048, 12), m.darkMetal);
  stemClamp.rotation.z = Math.PI / 2;
  stemClamp.position.set(0, -0.005, -0.012);
  bike.add(stemClamp);
  for (const side of [-1, 1] as const) {
    buildTube(bike, m.brushedMetal, [0, -0.005, -0.012], [side * 0.18, 0.012, 0.008], 0.0125);
    buildTube(bike, m.rubber, [side * 0.18, 0.012, 0.008], [side * 0.325, 0.012, 0.034], 0.017);
    buildTube(bike, m.brushedMetal, [side * 0.175, -0.002, -0.018], [side * 0.275, -0.008, 0.002], 0.0055);
  }
  // Classic shiny brass campus bicycle bell on the left bar!
  const bellBase = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.01, 14), m.darkMetal);
  bellBase.position.set(-0.135, 0.016, -0.002);
  const bellDome = new T.Mesh(new T.SphereGeometry(0.025, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.brass);
  bellDome.position.set(-0.135, 0.021, -0.002);
  bike.add(bellBase, bellDome);
  // Subtle front basket top wire rim at the lower front edge.
  buildTube(bike, m.darkMetal, [-0.14, -0.145, -0.16], [0.14, -0.145, -0.16], 0.0045);
  buildTube(bike, m.darkMetal, [-0.14, -0.145, -0.16], [-0.15, -0.145, -0.32], 0.0045);
  buildTube(bike, m.darkMetal, [0.14, -0.145, -0.16], [0.15, -0.145, -0.32], 0.0045);

  // ---- Kick Scooter Handlebar & Stem ----
  const scooter = new T.Group();
  scooter.name = "ego-scooter";
  steerPivot.add(scooter);

  const scooterPaint = new T.MeshStandardMaterial({ color: "#69988b", roughness: 0.45, metalness: 0.22 });
  buildTube(scooter, m.brushedMetal, [0, -0.26, -0.03], [0, -0.008, -0.006], 0.016);
  const scooterClamp = new T.Mesh(new T.BoxGeometry(0.052, 0.044, 0.046), scooterPaint);
  scooterClamp.position.set(0, -0.004, -0.006);
  scooter.add(scooterClamp);
  const scooterLed = new T.Mesh(new T.PlaneGeometry(0.034, 0.018), new T.MeshBasicMaterial({ color: "#8ce6c8" }));
  scooterLed.position.set(0, 0.019, -0.004);
  scooterLed.rotation.x = -Math.PI / 2 + 0.15;
  scooter.add(scooterLed);
  for (const side of [-1, 1] as const) {
    buildTube(scooter, m.brushedMetal, [0, 0, -0.006], [side * 0.15, 0.004, 0], 0.012);
    buildTube(scooter, m.rubber, [side * 0.15, 0.004, 0], [side * 0.285, 0.004, 0.012], 0.017);
  }

  // Shared refined rider hands & forearms gripping whichever ground handlebar is active!
  const leftHand = buildGrippingHand(-1, "x", m);
  const rightHand = buildGrippingHand(1, "x", m);
  steerPivot.add(leftHand.hand, rightHand.hand);
  root.add(leftHand.forearm, rightHand.forearm);

  const leftShoulder = new T.Vector3(-0.24, -0.16, 0.44);
  const rightShoulder = new T.Vector3(0.24, -0.16, 0.44);
  const tmpWrist = new T.Vector3();
  let smoothSteer = 0;

  return {
    root,
    update(input: EgoUpdateInput) {
      const mode = input.mode;
      const isEbike = mode === "ebike";
      const isBike = mode === "bike";
      const isScooter = mode === "scooter";
      ebike.visible = isEbike;
      bike.visible = isBike;
      scooter.visible = isScooter;

      // Anchor smoothly below the rider's eye line so road & buildings stay clear ahead,
      // and looking up dips the handlebars cleanly below the viewport.
      const eyeY = input.y + (isEbike ? 1.56 : isBike ? 1.54 : 1.62);
      const sx = Math.sin(input.bearing);
      const sz = Math.cos(input.bearing);
      const lookPitch = clamp((input.cameraPitch - 0.28) * 0.55, -0.35, 0.45);
      const speedNorm = clamp(input.speed / 8.3, 0, 1);
      const bob = isBike
        ? Math.sin(input.rideDistance * 3.1) * 0.012 * speedNorm
        : Math.sin(input.clock * 9.5) * 0.0045 * speedNorm;
      const lateralSway = isBike ? Math.cos(input.rideDistance * 1.55) * 0.014 * speedNorm : 0;

      // Place handlebar rig ~0.50m ahead and ~0.245m below eye level in rider heading frame.
      const forwardDist = isScooter ? 0.47 : 0.52;
      const dropY = 0.245 + lookPitch * 0.20 - bob;
      root.position.set(
        input.x - sx * forwardDist + Math.cos(input.bearing) * lateralSway,
        eyeY - dropY,
        input.z - sz * forwardDist - Math.sin(input.bearing) * lateralSway,
      );
      root.rotation.order = "YXZ";
      root.rotation.set(0.10 - lookPitch * 0.28, input.bearing, input.rideLean * 0.45);

      const targetSteer = clamp(input.rideLean * 1.15, -0.26, 0.26);
      smoothSteer += (targetSteer - smoothSteer) * 0.25;
      steerPivot.rotation.y = smoothSteer;

      // Position left & right hands onto the exact grip locations of each vehicle.
      const gripX = isEbike ? 0.275 : isBike ? 0.258 : 0.222;
      const gripY = isBike ? 0.014 : 0.006;
      const gripZ = isEbike ? 0.028 : isBike ? 0.022 : 0.006;
      leftHand.hand.position.set(-gripX, gripY, gripZ);
      rightHand.hand.position.set(gripX, gripY, gripZ);
      leftHand.hand.rotation.set(0, isEbike ? 0.22 : isBike ? 0.16 : 0.08, 0);
      rightHand.hand.rotation.set(0, isEbike ? -0.22 : isBike ? -0.16 : -0.08, 0);

      if (isEbike) {
        drawEbikeDash(input.speed * 3.6);
        const braking = speedNorm < 0.08 ? 0.16 : 0;
        for (const lever of ebikeBrakes) lever.rotation.y = braking;
      }

      root.updateMatrixWorld(true);
      leftHand.wrist.getWorldPosition(tmpWrist);
      aimForearm(leftHand.forearm, tmpWrist, leftShoulder, root);
      rightHand.wrist.getWorldPosition(tmpWrist);
      aimForearm(rightHand.forearm, tmpWrist, rightShoulder, root);
    },
  };
}

export function createEgoRig(): EgoRig {
  const group = new T.Group();
  group.name = "ego-view-rig";
  const materials = makeMaterials();
  const planeCockpit = buildPlaneCockpit(materials);
  const groundBars = buildGroundHandlebars(materials);
  group.add(planeCockpit.root, groundBars.root);

  return {
    group,
    update(input) {
      if (!input.active) {
        planeCockpit.root.visible = false;
        groundBars.root.visible = false;
        return;
      }
      const isPlane = input.mode === "plane" && Boolean(input.flight);
      const isBarVehicle = input.mode === "ebike" || input.mode === "bike" || input.mode === "scooter";
      planeCockpit.root.visible = isPlane;
      groundBars.root.visible = isBarVehicle;
      if (isPlane) planeCockpit.update(input);
      else if (isBarVehicle) groundBars.update(input);
    },
  };
}
