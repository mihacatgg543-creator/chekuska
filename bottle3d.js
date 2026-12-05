(function () {
  const canvas = document.getElementById('bottle-canvas');
  const container = document.getElementById('bottle-canvas-container');
  if (!canvas || !container || typeof THREE === 'undefined') return;

  // --- Рендерер и сцена ---
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(2.35, 1.05, 7.55);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.9;
  controls.maxDistance = 10.5;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.1;
  controls.target.set(0, 0.15, 0);

  // --- Процедурная студийная среда для реалистичных бликов на стекле ---
  function createStudioEnvironment() {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x07090e);

    const panelGeo = new THREE.PlaneGeometry(1, 1);
    const makePanel = (color, intensity, pos, scale, rot) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.scale.set(scale[0], scale[1], 1);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
    };

    // Левый тёплый софтбокс
    makePanel(0xfff1d0, 3.2, [-6, 2.5, 4], [4.5, 8], [0, Math.PI / 3, 0]);
    // Правый холодный контровый стрип
    makePanel(0xc8e4ff, 3.6, [6, 1.5, -2], [3.2, 9], [0, -Math.PI / 2.2, 0]);
    // Фронтальный мягкий блик
    makePanel(0xffffff, 1.4, [0, 4.5, 7], [7, 3.5], [Math.PI / 4, 0, 0]);
    // Нижний золотой отсвет
    makePanel(0xd9b552, 1.8, [0, -5, 2], [9, 6], [-Math.PI / 2.3, 0, 0]);
    // Задний вертикальный хайлайт для гранёного силуэта
    makePanel(0xffe6a8, 2.8, [-3.5, 1, -6], [2.4, 9], [0, 0.35, 0]);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }

  scene.environment = createStudioEnvironment();

  // Дополнительное студийное освещение
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));

  const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.0);
  keyLight.position.set(4, 6, 5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa7d0ff, 1.6);
  rimLight.position.set(-5, 3, -4);
  scene.add(rimLight);

  const bottomGoldLight = new THREE.PointLight(0xd9b552, 1.4, 8);
  bottomGoldLight.position.set(0, -2.0, 1.4);
  scene.add(bottomGoldLight);

  // --- Математика суперэллипса для формы настоящей плоской «чекушки» ---
  function superEllipsePoint(theta, rx, rz, p) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const exp = 2 / p;
    const x = Math.sign(c) * Math.pow(Math.abs(c), exp) * rx;
    const z = Math.sign(s) * Math.pow(Math.abs(s), exp) * rz;
    return [x, z];
  }

  function buildFlaskGeometry(profile, radialSegments = 72, thetaStart = 0, thetaLength = Math.PI * 2, flipWinding = false) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const ringCount = profile.length;

    for (let i = 0; i < ringCount; i++) {
      const { y, rx, rz, p } = profile[i];
      const v = i / (ringCount - 1);
      for (let j = 0; j <= radialSegments; j++) {
        const u = j / radialSegments;
        const theta = thetaStart + u * thetaLength;
        const [x, z] = superEllipsePoint(theta, rx, rz, p);
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    const stride = radialSegments + 1;
    for (let i = 0; i < ringCount - 1; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        if (flipWinding) {
          indices.push(a, d, b);
          indices.push(b, d, c);
        } else {
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  // Профиль бутылки 0.25 л (плоская фляжка с переходом в круглое горлышко)
  const bottleProfile = [
    { y: -1.56, rx: 0.001, rz: 0.001, p: 3.2 },
    { y: -1.65, rx: 0.66, rz: 0.33, p: 3.2 },
    { y: -1.57, rx: 0.80, rz: 0.41, p: 3.3 },
    { y: -1.42, rx: 0.84, rz: 0.43, p: 3.4 },
    { y: -0.90, rx: 0.845, rz: 0.435, p: 3.45 },
    { y: 0.00, rx: 0.845, rz: 0.435, p: 3.45 },
    { y: 0.48, rx: 0.83, rz: 0.425, p: 3.35 },
    { y: 0.68, rx: 0.77, rz: 0.40, p: 3.0 },
    { y: 0.86, rx: 0.62, rz: 0.35, p: 2.55 },
    { y: 1.02, rx: 0.40, rz: 0.29, p: 2.2 },
    { y: 1.13, rx: 0.27, rz: 0.27, p: 2.0 },
    { y: 1.46, rx: 0.258, rz: 0.258, p: 2.0 },
    { y: 1.50, rx: 0.29, rz: 0.29, p: 2.0 },
    { y: 1.55, rx: 0.265, rz: 0.265, p: 2.0 },
    { y: 1.65, rx: 0.265, rz: 0.265, p: 2.0 },
    { y: 1.65, rx: 0.19, rz: 0.19, p: 2.0 },
    { y: 1.52, rx: 0.19, rz: 0.19, p: 2.0 },
  ];

  // Профиль жидкости внутри
  const liquidProfile = [
    { y: -1.43, rx: 0.001, rz: 0.001, p: 3.2 },
    { y: -1.43, rx: 0.73, rz: 0.35, p: 3.3 },
    { y: -1.25, rx: 0.76, rz: 0.365, p: 3.4 },
    { y: -0.30, rx: 0.765, rz: 0.37, p: 3.45 },
    { y: 0.44, rx: 0.75, rz: 0.36, p: 3.35 },
    { y: 0.62, rx: 0.71, rz: 0.34, p: 3.1 },
    { y: 0.63, rx: 0.001, rz: 0.001, p: 3.1 },
  ];

  // --- Текстуры этикеток (высокое разрешение на Canvas) ---
  function createFrontLabelTexture(theme) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1280;
    const ctx = c.getContext('2d');

    // Фон этикетки
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1280);
    if (theme === 'obsidian') {
      bgGrad.addColorStop(0, '#0f1014');
      bgGrad.addColorStop(0.5, '#191b22');
      bgGrad.addColorStop(1, '#090a0d');
    } else if (theme === 'amber') {
      bgGrad.addColorStop(0, '#f3ebd8');
      bgGrad.addColorStop(1, '#e2d2b0');
    } else {
      bgGrad.addColorStop(0, '#faf7ef');
      bgGrad.addColorStop(1, '#ebe3cf');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1280);

    const isDark = theme === 'obsidian';
    const ink = isDark ? '#f5efe0' : '#18181b';
    const gold = '#c89e36';
    const accent = theme === 'amber' ? '#7a3418' : '#8f1d24';

    // Декоративные рамки
    ctx.strokeStyle = gold;
    ctx.lineWidth = 14;
    ctx.strokeRect(36, 36, 952, 1208);

    ctx.strokeStyle = isDark ? 'rgba(200,158,54,0.45)' : 'rgba(24,24,27,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 58, 908, 1164);

    // Верхний герб / эмблема
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(512, 185, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDark ? '#111216' : '#fffdf7';
    ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ч·25', 512, 201);

    ctx.fillStyle = gold;
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText('MAISON DU POCKET • EST. 2026', 512, 295);

    // Главный заголовок
    ctx.fillStyle = ink;
    ctx.font = '700 112px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('ЧЕКУШКА', 512, 435);

    // Плашка издания
    ctx.fillStyle = accent;
    ctx.fillRect(212, 480, 600, 64);
    ctx.fillStyle = '#fff9ee';
    ctx.font = '700 30px "Manrope", Arial, sans-serif';
    const editionName =
      theme === 'amber' ? 'КЕДРОВАЯ РЕЗЕРВ' : theme === 'obsidian' ? 'НОЧНОЙ ЛЮКС PRO' : 'ОСОБАЯ СЕРИЯ PRO';
    ctx.fillText(editionName, 512, 522);

    // Разделитель
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 605);
    ctx.lineTo(874, 605);
    ctx.stroke();

    // Центральный слоган
    ctx.fillStyle = ink;
    ctx.font = 'italic 600 48px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('«Идеальный баланс между', 512, 695);
    ctx.fillText('чуть-чуть и завтра на работу»', 512, 755);

    // Блок характеристик
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(110, 825, 804, 190);
    ctx.strokeStyle = 'rgba(200,158,54,0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 825, 804, 190);

    ctx.fillStyle = gold;
    ctx.font = '700 72px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('0.25 Л', 310, 920);
    ctx.fillText('38 ММ', 714, 920);

    ctx.fillStyle = isDark ? '#b9b4a8' : '#52525b';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('ЗОЛОТОЙ ОБЪЁМ', 310, 968);
    ctx.fillText('ПРОФИЛЬ В КАРМАН', 714, 968);

    // Нижняя строка ГОСТ
    ctx.fillStyle = ink;
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('ГОСТ 250-МЛ-PRO • ДУШЕВНАЯ КРЕПОСТЬ 100%', 512, 1110);

    ctx.fillStyle = gold;
    ctx.font = '500 22px "Manrope", Arial, sans-serif';
    ctx.fillText('Арт-пародия • Не для продажи • Берегите здоровье', 512, 1165);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return tex;
  }

  function createBackLabelTexture() {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 1100;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#f5f0e4';
    ctx.fillRect(0, 0, 900, 1100);

    ctx.strokeStyle = '#c59d38';
    ctx.lineWidth = 10;
    ctx.strokeRect(30, 30, 840, 1040);

    ctx.fillStyle = '#18181b';
    ctx.textAlign = 'center';
    ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('ПАСПОРТ КАРМАННОГО ФОРМАТА', 450, 125);

    ctx.textAlign = 'left';
    ctx.font = '600 28px "Manrope", Arial, sans-serif';
    const lines = [
      'СОСТАВ: родниковая искренность,',
      'плоский корпус 38 мм, один тост',
      'за всё хорошее и ни капли лишнего.',
      '',
      'СОВМЕСТИМОСТЬ:',
      '• Внутренний карман куртки',
      '• Хрустящий малосольный огурчик',
      '• Кухонные дебаты после 21:00',
      '',
      'УСЛОВИЯ ХРАНЕНИЯ:',
      'Хранить в прохладном месте,',
      'употреблять с умом и мерой (18+).',
    ];

    let y = 215;
    for (const line of lines) {
      ctx.fillStyle = line.endsWith(':') ? '#8f1d24' : '#27272a';
      ctx.fillText(line, 86, y);
      y += 46;
    }

    // Шуточный штрих-код
    ctx.fillStyle = '#111';
    let bx = 180;
    for (let i = 0; i < 46; i++) {
      const w = ((i * 7) % 3 === 0) ? 10 : ((i % 2 === 0) ? 6 : 3);
      ctx.fillRect(bx, 830, w, 130);
      bx += w + ((i % 4 === 0) ? 8 : 5);
    }
    ctx.textAlign = 'center';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('4 600250 000250 >  ЧЕКУШКА-PRO', 450, 1005);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return tex;
  }

  function createCapTopTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#755812';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 256, 210, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#2d2104';
    ctx.textAlign = 'center';
    ctx.font = '700 120px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('0.25', 256, 285);
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText('PRO EDITION', 256, 355);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createExciseTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 768;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1f5e42';
    ctx.fillRect(0, 0, 256, 768);
    ctx.strokeStyle = '#d9b552';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 740);

    ctx.save();
    ctx.translate(128, 384);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f4dc8f';
    ctx.textAlign = 'center';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('МАРКА Ч·25 • ДУШЕВНАЯ', 0, 12);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // --- Сборка иерархии бутылки ---
  const bottleRoot = new THREE.Group();
  scene.add(bottleRoot);

  // 1. Стеклянный корпус
  const glassGeom = buildFlaskGeometry(bottleProfile, 76);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4fbf9,
    metalness: 0.0,
    roughness: 0.05,
    transmission: 0.92,
    ior: 1.52,
    thickness: 0.65,
    transparent: true,
    opacity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.9,
  });
  const glassMesh = new THREE.Mesh(glassGeom, glassMat);
  bottleRoot.add(glassMesh);

  // 2. Жидкость внутри
  const liquidGroup = new THREE.Group();
  const liquidGeom = buildFlaskGeometry(liquidProfile, 64);
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff,
    metalness: 0.0,
    roughness: 0.08,
    transmission: 0.85,
    ior: 1.34,
    thickness: 0.5,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.4,
  });
  const liquidMesh = new THREE.Mesh(liquidGeom, liquidMat);
  liquidGroup.add(liquidMesh);

  // Пузырьки внутри жидкости
  const bubblesGroup = new THREE.Group();
  const bubbleGeo = new THREE.SphereGeometry(0.018, 10, 10);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transmission: 0.9,
    transparent: true,
    opacity: 0.65,
  });
  const bubbles = [];
  for (let i = 0; i < 34; i++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    const scale = 0.5 + Math.random() * 1.1;
    b.scale.setScalar(scale);
    const data = {
      mesh: b,
      x: (Math.random() - 0.5) * 1.15,
      z: (Math.random() - 0.5) * 0.45,
      y: -1.25 + Math.random() * 1.75,
      speed: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    };
    b.position.set(data.x, data.y, data.z);
    bubbles.push(data);
    bubblesGroup.add(b);
  }
  bubblesGroup.visible = false;
  liquidGroup.add(bubblesGroup);
  bottleRoot.add(liquidGroup);

  // 3. Передняя и задняя этикетки (по кривизне корпуса)
  const labelProfileFront = [
    { y: -1.16, rx: 0.852, rz: 0.441, p: 3.45 },
    { y: -0.60, rx: 0.853, rz: 0.442, p: 3.45 },
    { y: 0.00, rx: 0.853, rz: 0.442, p: 3.45 },
    { y: 0.36, rx: 0.844, rz: 0.436, p: 3.38 },
  ];

  // Передняя (+Z -> центр PI/2)
  const frontLabelGeom = buildFlaskGeometry(
    labelProfileFront,
    36,
    Math.PI * 0.5 + Math.PI * 0.28,
    -Math.PI * 0.56,
    true
  );
  const frontLabelMat = new THREE.MeshStandardMaterial({
    map: createFrontLabelTexture('classic'),
    roughness: 0.36,
    metalness: 0.14,
  });
  const frontLabelMesh = new THREE.Mesh(frontLabelGeom, frontLabelMat);

  // Задняя (-Z -> центр 3*PI/2)
  const backLabelGeom = buildFlaskGeometry(
    labelProfileFront,
    32,
    Math.PI * 1.5 + Math.PI * 0.25,
    -Math.PI * 0.50,
    true
  );
  const backLabelMat = new THREE.MeshStandardMaterial({
    map: createBackLabelTexture(),
    roughness: 0.48,
    metalness: 0.06,
  });
  const backLabelMesh = new THREE.Mesh(backLabelGeom, backLabelMat);

  // Шуточная акцизная марка сбоку горлышка
  const exciseGeo = new THREE.CylinderGeometry(0.266, 0.266, 0.52, 24, 1, true, -0.35, 0.7);
  const exciseMat = new THREE.MeshStandardMaterial({
    map: createExciseTexture(),
    roughness: 0.4,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const exciseMesh = new THREE.Mesh(exciseGeo, exciseMat);
  exciseMesh.position.y = 1.24;

  const labelsGroup = new THREE.Group();
  labelsGroup.add(frontLabelMesh, backLabelMesh, exciseMesh);
  bottleRoot.add(labelsGroup);

  // 4. Крышка с насечкой (бескозырка)
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 1.56, 0);

  const capMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.85,
    roughness: 0.22,
    envMapIntensity: 1.5,
  });

  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.282, 0.286, 0.34, 48, 1, true), capMat);
  capBody.position.y = 0.0;
  capGroup.add(capBody);

  const capTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.282, 48),
    new THREE.MeshStandardMaterial({
      map: createCapTopTexture(),
      metalness: 0.72,
      roughness: 0.25,
    })
  );
  capTop.rotation.x = -Math.PI / 2;
  capTop.position.y = 0.17;
  capGroup.add(capTop);

  // Насечки по окружности крышки
  const ribGeo = new THREE.BoxGeometry(0.016, 0.24, 0.02);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, capMat);
    rib.position.set(Math.cos(a) * 0.285, 0.02, Math.sin(a) * 0.285);
    rib.rotation.y = -a;
    capGroup.add(rib);
  }

  // Нижнее контрольное кольцо
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.284, 0.015, 10, 48), capMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = -0.175;
  capGroup.add(ringMesh);

  bottleRoot.add(capGroup);

  // 5. Премиум-подиум под бутылкой
  const plinthGroup = new THREE.Group();
  plinthGroup.position.y = -1.73;

  const plinthTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.48, 0.12, 64),
    new THREE.MeshStandardMaterial({
      color: 0x11141c,
      metalness: 0.65,
      roughness: 0.28,
    })
  );
  plinthGroup.add(plinthTop);

  const plinthGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.39, 0.014, 12, 72),
    new THREE.MeshStandardMaterial({
      color: 0xd9b552,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  plinthGoldRing.rotation.x = Math.PI / 2;
  plinthGoldRing.position.y = 0.06;
  plinthGroup.add(plinthGoldRing);

  scene.add(plinthGroup);

  // --- Состояние анимаций и управления ---
  const state = {
    capOpen: false,
    capProgress: 0,
    exploded: false,
    explodeProgress: 0,
    shakeTime: 0,
    bubbleTimer: 0,
  };

  function setSkin(skin) {
    frontLabelMat.map.dispose();
    frontLabelMat.map = createFrontLabelTexture(skin);
    frontLabelMat.needsUpdate = true;

    if (skin === 'amber') {
      glassMat.color.setHex(0xe8c589);
      glassMat.transmission = 0.88;
      liquidMat.color.setHex(0xd47e28);
      liquidMat.opacity = 0.92;
      capMat.color.setHex(0xc87533);
    } else if (skin === 'obsidian') {
      glassMat.color.setHex(0x1f222a);
      glassMat.transmission = 0.35;
      glassMat.roughness = 0.14;
      liquidMat.color.setHex(0xd8ecff);
      capMat.color.setHex(0xe2be5e);
    } else {
      glassMat.color.setHex(0xf4fbf9);
      glassMat.transmission = 0.92;
      glassMat.roughness = 0.05;
      liquidMat.color.setHex(0xeaf6ff);
      liquidMat.opacity = 0.88;
      capMat.color.setHex(0xd4af37);
    }
  }

  function triggerShake() {
    state.shakeTime = 1.1;
    state.bubbleTimer = 5.0;
    bubblesGroup.visible = true;
  }

  function toggleCap() {
    state.capOpen = !state.capOpen;
    return state.capOpen;
  }

  function toggleExplode() {
    state.exploded = !state.exploded;
    return state.exploded;
  }

  function setAutoRotate(val) {
    controls.autoRotate = Boolean(val);
    return controls.autoRotate;
  }

  // Экспортируем API для UI
  window.Chekushka3D = {
    setSkin,
    triggerShake,
    toggleCap,
    toggleExplode,
    setAutoRotate,
  };

  // --- Ресайз ---
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);

  // Скрыть подсказку после первого взаимодействия
  const hint = document.getElementById('canvas-hint');
  controls.addEventListener('start', () => {
    if (hint) hint.style.opacity = '0.25';
  });

  // --- Главный цикл анимации ---
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    // Плавное открытие/закручивание крышки
    const targetCap = state.capOpen ? 1 : 0;
    state.capProgress += (targetCap - state.capProgress) * Math.min(1, dt * 7);

    // Плавный разбор слоёв
    const targetExp = state.exploded ? 1 : 0;
    state.explodeProgress += (targetExp - state.explodeProgress) * Math.min(1, dt * 6);

    // Позиция крышки с эффектом откручивания (удерживаем в границах кадра)
    capGroup.position.y = 1.56 + Math.max(state.capProgress * 0.36, state.explodeProgress * 0.34) + Math.min(state.capProgress, state.explodeProgress) * 0.08;
    capGroup.position.x = state.capProgress * 0.28;
    capGroup.rotation.y = state.capProgress * Math.PI * 2.5;
    capGroup.rotation.z = -state.capProgress * 0.32;

    // Разъезд слоёв
    labelsGroup.position.z = state.explodeProgress * 0.72;
    liquidGroup.position.x = -state.explodeProgress * 1.05;
    glassMesh.position.y = state.explodeProgress * 0.04;

    // Эффект встряхивания бутылки
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      const amp = state.shakeTime * 0.16;
      bottleRoot.rotation.z = Math.sin(elapsed * 32) * amp;
      bottleRoot.rotation.x = Math.cos(elapsed * 26) * amp * 0.5;
      bottleRoot.position.y = Math.abs(Math.sin(elapsed * 22)) * amp * 0.5;
    } else {
      bottleRoot.rotation.z *= 0.88;
      bottleRoot.rotation.x *= 0.88;
      bottleRoot.position.y = Math.sin(elapsed * 1.5) * 0.025;
    }

    // Пузырьки внутри
    if (state.bubbleTimer > 0) {
      state.bubbleTimer = Math.max(0, state.bubbleTimer - dt);
      for (const b of bubbles) {
        b.y += b.speed * dt;
        if (b.y > 0.56) b.y = -1.32;
        b.mesh.position.y = b.y;
        b.mesh.position.x = b.x + Math.sin(elapsed * 4 + b.phase) * 0.03;
      }
      if (state.bubbleTimer <= 0.01) {
        bubblesGroup.visible = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animate();
})();
