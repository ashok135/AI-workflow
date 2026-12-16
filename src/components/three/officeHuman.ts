import * as THREE from "three";

export interface HumanStyle {
  skin: number;
  shirt: number;
  pants: number;
  hair: number;
  shoes: number;
  headphones?: boolean;
  glasses?: boolean;
  ponytail?: boolean;
}

export interface SeatedHumanRig {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  smokeGroup: THREE.Group;
  smokePuffs: THREE.Mesh[];
  breakProp: THREE.Group;
}

export const WORKER_HUMAN_STYLES: Record<string, HumanStyle> = {
  boss: { skin: 0xd99b78, shirt: 0x1e293b, pants: 0x0f172a, hair: 0x18181b, shoes: 0x111827, glasses: true },
  oracle: { skin: 0xe8b496, shirt: 0x2563eb, pants: 0x1e293b, hair: 0x271b16, shoes: 0x0f172a, ponytail: true },
  vm1: { skin: 0xd29470, shirt: 0xea580c, pants: 0x1e293b, hair: 0x171717, shoes: 0x1e293b },
  vm2: { skin: 0xebb99b, shirt: 0x7c3aed, pants: 0x1e293b, hair: 0x2c1d18, shoes: 0x0f172a, headphones: true },
  vm3: { skin: 0xd59773, shirt: 0x059669, pants: 0x1e293b, hair: 0x1c1917, shoes: 0x18181b, glasses: true },
  vm4: { skin: 0xdf9f7c, shirt: 0x0891b2, pants: 0x1e293b, hair: 0x262626, shoes: 0x0f172a },
};

export function createSeatedOfficeHuman(style: HumanStyle): SeatedHumanRig {
  const root = new THREE.Group();
  root.position.set(0, 0, 0.44);

  const skinMat = new THREE.MeshStandardMaterial({ color: style.skin, roughness: 0.58 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: style.shirt, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: style.pants, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: style.hair, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: style.shoes, roughness: 0.5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.54, 0);
  root.add(hipsPivot);

  // Smooth rounded pelvis
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), pantsMat);
  pelvis.scale.set(1.15, 0.72, 0.85);
  pelvis.castShadow = true;
  hipsPivot.add(pelvis);

  // Articulated legs (so they can bend 90° when sitting OR straighten when standing/jumping!)
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.1, -0.02, 0);
    hipsPivot.add(legPivot);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 12), pantsMat);
    thigh.position.set(0, -0.17, 0);
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.34, 0);
    legPivot.add(kneePivot);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.24, 8, 12), pantsMat);
    calf.position.set(0, -0.16, 0);
    calf.castShadow = true;
    kneePivot.add(calf);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.1, 8, 10), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.32, -0.045);
    shoe.castShadow = true;
    kneePivot.add(shoe);

    return { legPivot, kneePivot };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Smooth sculpted torso (capsule + rounded shoulders)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.05, 0);
  hipsPivot.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.28, 10, 16), shirtMat);
  torso.scale.set(1.18, 1.0, 0.78);
  torso.position.set(0, 0.26, 0);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.024, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.47, 0);
  torsoPivot.add(collar);

  // Head + Neck
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.5, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.1, 12), skinMat);
  neck.position.set(0, 0.04, 0);
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), skinMat);
  head.scale.set(0.95, 1.08, 0.98);
  head.position.set(0, 0.195, 0);
  head.castShadow = true;
  headPivot.add(head);

  // Eyes + subtle nose
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), eyeMat);
    eye.position.set(ex, 0.205, -0.135);
    headPivot.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), skinMat);
  nose.position.set(0, 0.185, -0.144);
  headPivot.add(nose);

  // Layered smooth hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.153, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.21, 0.012);
  hairCap.rotation.x = 0.24;
  headPivot.add(hairCap);

  if (style.ponytail) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 12), hairMat);
    bun.position.set(0, 0.2, 0.155);
    headPivot.add(bun);
  }

  if (style.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 });
    for (const gx of [-0.048, 0.048]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 8, 16), frameMat);
      rim.position.set(gx, 0.205, -0.144);
      headPivot.add(rim);
    }
  }

  if (style.headphones) {
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 22, Math.PI), bandMat);
    band.position.set(0, 0.21, 0);
    band.rotation.y = Math.PI / 2;
    headPivot.add(band);
    for (const hx of [-0.15, 0.15]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 14), bandMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.195, 0);
      headPivot.add(cup);
    }
  }

  // Smooth rounded arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.22, 0.42, 0);
    torsoPivot.add(shoulder);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), shirtMat);
    shoulder.add(shoulderBall);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.19, 8, 10), shirtMat);
    upperArm.position.set(0, -0.13, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.25, 0);
    shoulder.add(forearmPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.19, 8, 10), skinMat);
    forearm.position.set(0, -0.12, 0);
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), skinMat);
    hand.scale.set(0.85, 0.65, 1.15);
    hand.position.set(0, -0.25, -0.02);
    forearmPivot.add(hand);

    return { shoulder, forearmPivot };
  };

  const left = makeArm(-1);
  const right = makeArm(1);

  // Break-time prop (chill smoke stick + glowing ember) in right hand + rising smoke puffs
  const breakProp = new THREE.Group();
  breakProp.position.set(0, -0.25, -0.07);
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  stick.rotation.x = Math.PI / 2;
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.01, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  ember.position.set(0, 0, -0.048);
  breakProp.add(stick, ember);
  breakProp.visible = false;
  right.forearmPivot.add(breakProp);

  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(0, 0.02, -0.06);
  const smokePuffs = [0, 1, 2, 3].map((i) => {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.028 + i * 0.012, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 })
    );
    smokeGroup.add(puff);
    return puff;
  });
  breakProp.add(smokeGroup);

  return {
    root,
    hipsPivot,
    torsoPivot,
    headPivot,
    leftShoulder: left.shoulder,
    rightShoulder: right.shoulder,
    leftForearm: left.forearmPivot,
    rightForearm: right.forearmPivot,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    smokeGroup,
    smokePuffs,
    breakProp,
  };
}

export function animateSeatedOfficeHuman(
  rig: SeatedHumanRig,
  state: "working" | "ready" | "sleeping",
  t: number,
  phaseOffset: number
): void {
  const s = t + phaseOffset;

  if (state === "working") {
    // Seated right in the chair facing dual monitors, actively typing!
    rig.root.position.set(0, 0, 0.44);
    rig.root.rotation.y = 0;
    rig.hipsPivot.position.set(0, 0.54, 0);
    rig.breakProp.visible = false;

    // Legs bent 90 deg in sitting pose
    rig.leftLegPivot.rotation.x = Math.PI / 2 - 0.08;
    rig.rightLegPivot.rotation.x = Math.PI / 2 - 0.08;
    rig.leftKneePivot.rotation.x = -Math.PI / 2 + 0.08;
    rig.rightKneePivot.rotation.x = -Math.PI / 2 + 0.08;

    rig.torsoPivot.rotation.x = 0.12 + Math.sin(s * 2.6) * 0.015;
    rig.torsoPivot.rotation.z = Math.sin(s * 1.4) * 0.015;
    rig.headPivot.rotation.y = Math.sin(s * 1.55) * 0.16;
    rig.headPivot.rotation.x = 0.08 + Math.sin(s * 3.1) * 0.025;

    // Arms reaching forward to keyboard + rapid typing
    rig.leftShoulder.rotation.x = 0.42;
    rig.rightShoulder.rotation.x = 0.42;
    rig.leftShoulder.rotation.z = -0.06;
    rig.rightShoulder.rotation.z = 0.06;
    rig.leftForearm.rotation.x = 0.92 + Math.sin(s * 16.0) * 0.14;
    rig.rightForearm.rotation.x = 0.92 + Math.cos(s * 16.0) * 0.14;
    rig.leftForearm.rotation.y = 0.15;
    rig.rightForearm.rotation.y = -0.15;
  } else if (state === "sleeping") {
    // Seated slumped back in the chair with Zzz
    rig.root.position.set(0, 0, 0.44);
    rig.root.rotation.y = 0;
    rig.hipsPivot.position.set(0, 0.53, 0);
    rig.breakProp.visible = false;

    rig.leftLegPivot.rotation.x = Math.PI / 2 - 0.05;
    rig.rightLegPivot.rotation.x = Math.PI / 2 - 0.05;
    rig.leftKneePivot.rotation.x = -Math.PI / 2 + 0.05;
    rig.rightKneePivot.rotation.x = -Math.PI / 2 + 0.05;

    rig.torsoPivot.rotation.x = -0.18 + Math.sin(s * 0.9) * 0.02;
    rig.torsoPivot.rotation.z = 0.06;
    rig.headPivot.rotation.x = 0.25 + Math.sin(s * 0.9) * 0.03;
    rig.headPivot.rotation.y = 0.14;

    rig.leftShoulder.rotation.x = 0.08;
    rig.rightShoulder.rotation.x = 0.08;
    rig.leftShoulder.rotation.z = -0.08;
    rig.rightShoulder.rotation.z = 0.08;
    rig.leftForearm.rotation.x = 0.45;
    rig.rightForearm.rotation.x = 0.45;
  } else {
    // READY / NO WORK: Varied natural break behaviors per worker (walk & speak, sit & chat, or smoke break)
    const styleIdx = Math.round(phaseOffset / 1.15) % 3;

    if (styleIdx === 0) {
      // WALK & SPEAK: Strolls casually near desk/lounge, pauses to gesture & talk
      const cycle = (s * 0.35) % (Math.PI * 2);
      const walkX = 1.1 + Math.sin(cycle) * 0.85;
      const walkZ = 0.5 + Math.cos(cycle) * 0.55;
      const vx = Math.cos(cycle) * 0.85;
      const vz = -Math.sin(cycle) * 0.55;
      const walkingNow = Math.abs(Math.sin(cycle * 0.5)) > 0.25;

      rig.root.position.set(walkX, 0, walkZ);
      rig.root.rotation.y = walkingNow ? Math.atan2(vx, vz) : -0.35;
      rig.hipsPivot.position.set(0, 0.68 + (walkingNow ? Math.abs(Math.sin(s * 5.2)) * 0.025 : 0), 0);
      rig.breakProp.visible = false;

      if (walkingNow) {
        const stride = Math.sin(s * 5.2);
        rig.leftLegPivot.rotation.x = stride * 0.42;
        rig.rightLegPivot.rotation.x = -stride * 0.42;
        rig.leftKneePivot.rotation.x = Math.max(0, -stride * 0.45);
        rig.rightKneePivot.rotation.x = Math.max(0, stride * 0.45);
        rig.leftShoulder.rotation.x = -stride * 0.35;
        rig.rightShoulder.rotation.x = stride * 0.35;
        rig.leftShoulder.rotation.z = -0.1;
        rig.rightShoulder.rotation.z = 0.1;
        rig.leftForearm.rotation.x = 0.25;
        rig.rightForearm.rotation.x = 0.25;
        rig.torsoPivot.rotation.x = 0.04;
        rig.headPivot.rotation.y = Math.sin(s * 1.1) * 0.15;
      } else {
        // Pause & speak/gesture to teammate
        rig.leftLegPivot.rotation.x = 0.03;
        rig.rightLegPivot.rotation.x = -0.03;
        rig.leftKneePivot.rotation.x = 0;
        rig.rightKneePivot.rotation.x = 0;
        rig.torsoPivot.rotation.x = 0.02;
        rig.headPivot.rotation.y = Math.sin(s * 2.2) * 0.22;
        rig.headPivot.rotation.x = Math.sin(s * 4.5) * 0.06;
        rig.leftShoulder.rotation.x = 0.35 + Math.sin(s * 3.8) * 0.22;
        rig.rightShoulder.rotation.x = 0.45 + Math.cos(s * 3.8) * 0.25;
        rig.leftForearm.rotation.x = 0.75 + Math.sin(s * 4.5) * 0.2;
        rig.rightForearm.rotation.x = 0.8 + Math.cos(s * 4.5) * 0.2;
      }
    } else if (styleIdx === 1) {
      // SIT & SPEAK: Seated relaxed in chair, leaning back slightly & gesturing while chatting
      rig.root.position.set(0, 0, 0.44);
      rig.root.rotation.y = Math.sin(s * 0.45) * 0.28;
      rig.hipsPivot.position.set(0, 0.54, 0);
      rig.breakProp.visible = false;

      rig.leftLegPivot.rotation.x = Math.PI / 2 - 0.08;
      rig.rightLegPivot.rotation.x = Math.PI / 2 - 0.08;
      rig.leftKneePivot.rotation.x = -Math.PI / 2 + 0.08;
      rig.rightKneePivot.rotation.x = -Math.PI / 2 + 0.08;

      rig.torsoPivot.rotation.x = -0.05 + Math.sin(s * 1.3) * 0.02;
      rig.torsoPivot.rotation.z = Math.sin(s * 0.9) * 0.02;
      rig.headPivot.rotation.y = Math.sin(s * 1.6) * 0.26;
      rig.headPivot.rotation.x = Math.sin(s * 4.2) * 0.07;

      rig.leftShoulder.rotation.x = 0.18;
      rig.leftForearm.rotation.x = 0.55;
      rig.rightShoulder.rotation.x = 0.42 + Math.sin(s * 3.6) * 0.22;
      rig.rightShoulder.rotation.z = 0.14;
      rig.rightForearm.rotation.x = 0.78 + Math.cos(s * 4.1) * 0.22;
      rig.rightForearm.rotation.y = -0.22;
    } else {
      // SMOKE & CHILL BREAK: Stands beside desk, puffs smoke, occasional light stretch/hop
      const hopGate = Math.sin(s * 0.45) > 0.85 ? Math.max(0, Math.sin(s * 4.5)) * 0.16 : 0;
      rig.root.position.set(1.28, hopGate, 0.45);
      rig.root.rotation.y = -0.45 + Math.sin(s * 0.6) * 0.2;
      rig.hipsPivot.position.set(0, 0.68, 0);
      rig.breakProp.visible = true;

      rig.leftLegPivot.rotation.x = 0.04;
      rig.rightLegPivot.rotation.x = -0.04;
      rig.leftKneePivot.rotation.x = 0;
      rig.rightKneePivot.rotation.x = 0;

      rig.torsoPivot.rotation.x = 0.02 + Math.sin(s * 1.2) * 0.02;
      rig.torsoPivot.rotation.z = Math.sin(s * 0.9) * 0.025;
      rig.headPivot.rotation.y = Math.sin(s * 0.85) * 0.22;
      rig.headPivot.rotation.x = -0.04 + Math.sin(s * 1.5) * 0.04;

      rig.leftShoulder.rotation.x = 0.05;
      rig.leftShoulder.rotation.z = -0.12;
      rig.leftForearm.rotation.x = 0.22;

      const puffWave = Math.max(0, Math.sin(s * 0.9));
      rig.rightShoulder.rotation.x = 0.35 + puffWave * 0.45;
      rig.rightShoulder.rotation.z = 0.12;
      rig.rightForearm.rotation.x = 0.65 + puffWave * 0.75;
      rig.rightForearm.rotation.y = -0.2;

      rig.smokePuffs.forEach((puff, idx) => {
        const p = (t * 0.55 + idx * 0.25 + phaseOffset) % 1;
        puff.position.set(Math.sin(t * 2.2 + idx) * 0.045, p * 0.42, -p * 0.06);
        puff.scale.setScalar(0.6 + p * 1.3);
        (puff.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.5;
      });
    }
  }
}
