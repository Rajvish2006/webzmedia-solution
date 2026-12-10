import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createAnalyticsCardTexture,
  createContactShadowTexture,
  createMainViewportTexture,
  createMobileScreenTexture,
  createStudioFloorGridTexture,
} from './proceduralTextures';

export type StudioViewMode = 'studio' | 'exploded' | 'architecture';
export type StudioFinish = 'sage' | 'forest' | 'emerald';

const FINISH_COLORS: Record<StudioFinish, { primary: number; metalness: number; roughness: number }> = {
  sage: { primary: 0xdcfce7, metalness: 0.8, roughness: 0.2 },
  forest: { primary: 0x196144, metalness: 0.72, roughness: 0.24 },
  emerald: { primary: 0x22c55e, metalness: 0.68, roughness: 0.22 },
};

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedPlateShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

export class AgencyStudioController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;

  private rootGroup = new THREE.Group();
  private mainBoardGroup = new THREE.Group();
  private glassLayerGroup = new THREE.Group();
  private analyticsGroup = new THREE.Group();
  private mobileGroup = new THREE.Group();
  private ringMesh!: THREE.Mesh;
  private calibrationNodes!: THREE.InstancedMesh;

  private chassisMaterial: THREE.MeshStandardMaterial;
  private accentMaterial: THREE.MeshStandardMaterial;
  private glassMaterial: THREE.MeshPhysicalMaterial;

  private disposables: Array<{ dispose: () => void }> = [];

  private targetExplode = 0;
  private currentExplode = 0;
  private targetCameraPos = new THREE.Vector3(0.45, 1.3, 5.25);
  private cameraTransitionActive = false;
  private userInteracting = false;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  constructor(container: HTMLElement, onContextLost?: () => void) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (onContextLost) onContextLost();
    });

    container.appendChild(this.renderer.domElement);

    // Luminous botanical emerald backdrop matching the lighter hero stage
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x114932);
    this.scene.fog = new THREE.Fog(0x114932, 9.5, 20);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    this.camera.position.copy(this.targetCameraPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableZoom = false;
    this.controls.enablePan = false;
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 0.14, 0);

    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      this.cameraTransitionActive = false;
    });
    this.controls.addEventListener('end', () => {
      this.userInteracting = false;
    });

    const finish = FINISH_COLORS.sage;
    this.chassisMaterial = new THREE.MeshStandardMaterial({
      color: finish.primary,
      metalness: finish.metalness,
      roughness: finish.roughness,
    });
    this.accentMaterial = new THREE.MeshStandardMaterial({
      color: 0x25d366,
      metalness: 0.84,
      roughness: 0.18,
    });
    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xd1fae5,
      metalness: 0.05,
      roughness: 0.08,
      transmission: this.isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: this.isSoftwareGl ? 0.24 : 0.9,
      ior: 1.5,
      thickness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    });
    this.disposables.push(this.chassisMaterial, this.accentMaterial, this.glassMaterial);

    this.setupLighting();
    this.buildArchitectureModel();
    this.scene.add(this.rootGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.tick();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xecfdf5, 0x165e40, 1.15);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.35);
    keyLight.position.set(4.5, 6.2, 4.8);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 1.6);
    rimLight.position.set(-4.5, 3.2, -3.5);
    this.scene.add(rimLight);
  }

  private buildArchitectureModel(): void {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const mainScreenTex = createMainViewportTexture(maxAnisotropy);
    const analyticsTex = createAnalyticsCardTexture(maxAnisotropy);
    const mobileTex = createMobileScreenTexture(maxAnisotropy);
    const shadowTex = createContactShadowTexture();
    const gridTex = createStudioFloorGridTexture(maxAnisotropy);
    this.disposables.push(mainScreenTex, analyticsTex, mobileTex, shadowTex, gridTex);

    // 1. Grounded studio pedestal, radial calibration grid & contact shadow
    const shadowPlaneGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.43;
    this.rootGroup.add(shadowPlane);
    this.disposables.push(shadowPlaneGeo, shadowPlaneMat);

    const gridPlaneGeo = new THREE.PlaneGeometry(6.2, 6.2);
    const gridPlaneMat = new THREE.MeshBasicMaterial({
      map: gridTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const gridPlane = new THREE.Mesh(gridPlaneGeo, gridPlaneMat);
    gridPlane.rotation.x = -Math.PI / 2;
    gridPlane.position.y = -1.41;
    this.rootGroup.add(gridPlane);
    this.disposables.push(gridPlaneGeo, gridPlaneMat);

    const pedestalGeo = new THREE.CylinderGeometry(1.48, 1.65, 0.14, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x196144,
      roughness: 0.42,
      metalness: 0.42,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -1.33;
    pedestal.receiveShadow = !this.isSoftwareGl;
    this.rootGroup.add(pedestal);
    this.disposables.push(pedestalGeo, pedestalMat);

    const pedestalTrimGeo = new THREE.TorusGeometry(1.49, 0.022, 16, 64);
    const pedestalTrim = new THREE.Mesh(pedestalTrimGeo, this.accentMaterial);
    pedestalTrim.rotation.x = Math.PI / 2;
    pedestalTrim.position.y = -1.25;
    this.rootGroup.add(pedestalTrim);
    this.disposables.push(pedestalTrimGeo);

    // 2. Primary Web Viewport Chassis
    const chassisShape = createRoundedPlateShape(3.15, 2.05, 0.14);
    const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
    chassisGeo.center();
    const chassisMesh = new THREE.Mesh(chassisGeo, this.chassisMaterial);
    chassisMesh.castShadow = !this.isSoftwareGl;
    chassisMesh.receiveShadow = !this.isSoftwareGl;
    this.mainBoardGroup.add(chassisMesh);
    this.disposables.push(chassisGeo);

    const screenGeo = new THREE.PlaneGeometry(2.94, 1.84);
    const screenMat = new THREE.MeshStandardMaterial({
      map: mainScreenTex,
      roughness: 0.24,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.082;
    this.mainBoardGroup.add(screenMesh);
    this.disposables.push(screenGeo, screenMat);

    const neckGeo = new THREE.BoxGeometry(0.32, 0.86, 0.09);
    const neckMesh = new THREE.Mesh(neckGeo, this.chassisMaterial);
    neckMesh.position.set(0, -1.0, -0.06);
    neckMesh.castShadow = !this.isSoftwareGl;
    this.mainBoardGroup.add(neckMesh);
    this.disposables.push(neckGeo);

    this.mainBoardGroup.position.set(0, 0.22, 0);
    this.rootGroup.add(this.mainBoardGroup);

    // 3. Optical Glass UI Overlay Layer
    const glassShape = createRoundedPlateShape(2.45, 1.48, 0.1);
    const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    glassGeo.center();
    const glassMesh = new THREE.Mesh(glassGeo, this.glassMaterial);
    glassMesh.renderOrder = 4;
    this.glassLayerGroup.add(glassMesh);

    const glassFrameGeo = new THREE.EdgesGeometry(glassGeo);
    const glassFrameMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.55 });
    const glassEdges = new THREE.LineSegments(glassFrameGeo, glassFrameMat);
    this.glassLayerGroup.add(glassEdges);

    this.glassLayerGroup.position.set(-0.18, 0.28, 0.24);
    this.rootGroup.add(this.glassLayerGroup);
    this.disposables.push(glassGeo, glassFrameGeo, glassFrameMat);

    // 4. Analytics & Meta/WhatsApp Telemetry Board
    const analyticsShape = createRoundedPlateShape(1.58, 1.06, 0.08);
    const analyticsGeo = new THREE.ExtrudeGeometry(analyticsShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    analyticsGeo.center();
    const analyticsBacking = new THREE.Mesh(analyticsGeo, this.chassisMaterial);
    analyticsBacking.castShadow = !this.isSoftwareGl;
    this.analyticsGroup.add(analyticsBacking);

    const analyticsFaceGeo = new THREE.PlaneGeometry(1.46, 0.96);
    const analyticsFaceMat = new THREE.MeshStandardMaterial({
      map: analyticsTex,
      roughness: 0.28,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const analyticsFace = new THREE.Mesh(analyticsFaceGeo, analyticsFaceMat);
    analyticsFace.position.z = 0.05;
    this.analyticsGroup.add(analyticsFace);

    this.analyticsGroup.position.set(1.22, 0.72, 0.38);
    this.analyticsGroup.rotation.y = -0.26;
    this.rootGroup.add(this.analyticsGroup);
    this.disposables.push(analyticsGeo, analyticsFaceGeo, analyticsFaceMat);

    // 5. Mobile WhatsApp Funnel Companion Device
    const phoneShape = createRoundedPlateShape(0.76, 1.46, 0.09);
    const phoneGeo = new THREE.ExtrudeGeometry(phoneShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.014,
      bevelThickness: 0.014,
    });
    phoneGeo.center();
    const phoneBody = new THREE.Mesh(phoneGeo, this.chassisMaterial);
    phoneBody.castShadow = !this.isSoftwareGl;
    this.mobileGroup.add(phoneBody);

    const phoneFaceGeo = new THREE.PlaneGeometry(0.68, 1.36);
    const phoneFaceMat = new THREE.MeshStandardMaterial({
      map: mobileTex,
      roughness: 0.22,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const phoneFace = new THREE.Mesh(phoneFaceGeo, phoneFaceMat);
    phoneFace.position.z = 0.048;
    this.mobileGroup.add(phoneFace);

    this.mobileGroup.position.set(-1.34, -0.24, 0.56);
    this.mobileGroup.rotation.y = 0.32;
    this.rootGroup.add(this.mobileGroup);
    this.disposables.push(phoneGeo, phoneFaceGeo, phoneFaceMat);

    // 6. Metallic Architectural Orbit Ring
    const ringGeo = new THREE.TorusGeometry(2.18, 0.018, 16, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.88,
      roughness: 0.18,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.rotation.x = Math.PI * 0.42;
    this.ringMesh.rotation.y = -0.22;
    this.ringMesh.position.y = 0.1;
    this.rootGroup.add(this.ringMesh);
    this.disposables.push(ringGeo, ringMat);

    // 7. InstancedMesh Architectural Signal Nodes
    const nodeGeo = new THREE.SphereGeometry(0.04, 12, 12);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x25d366,
      metalness: 0.78,
      roughness: 0.2,
    });
    this.calibrationNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, 24);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const radius = 2.18;
      _vec3A.set(Math.cos(angle) * radius, 0.1 + Math.sin(angle * 2) * 0.18, Math.sin(angle) * radius);
      const s = 0.85 + (i % 3) * 0.15;
      _scale.set(s, s, s);
      _mat4.compose(_vec3A, _quat, _scale);
      this.calibrationNodes.setMatrixAt(i, _mat4);
    }
    this.calibrationNodes.instanceMatrix.needsUpdate = true;
    this.calibrationNodes.computeBoundingSphere();
    this.rootGroup.add(this.calibrationNodes);
    this.disposables.push(nodeGeo, nodeMat);
  }

  public setViewMode(mode: StudioViewMode): void {
    if (mode === 'studio') {
      this.targetExplode = 0;
      this.targetCameraPos.set(0.45, 1.3, 5.25);
    } else if (mode === 'exploded') {
      this.targetExplode = 1;
      this.targetCameraPos.set(1.65, 1.5, 5.45);
    } else {
      this.targetExplode = 0.55;
      this.targetCameraPos.set(-2.3, 2.25, 4.9);
    }
    this.cameraTransitionActive = true;
  }

  public setFinish(finish: StudioFinish): void {
    const spec = FINISH_COLORS[finish];
    this.chassisMaterial.color.setHex(spec.primary);
    this.chassisMaterial.metalness = spec.metalness;
    this.chassisMaterial.roughness = spec.roughness;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.currentExplode = THREE.MathUtils.damp(this.currentExplode, this.targetExplode, 5.5, dt);
    const ex = this.currentExplode;

    this.mainBoardGroup.position.z = THREE.MathUtils.lerp(0, -0.35, ex);
    this.glassLayerGroup.position.set(
      THREE.MathUtils.lerp(-0.18, -0.32, ex),
      THREE.MathUtils.lerp(0.28, 0.42, ex),
      THREE.MathUtils.lerp(0.24, 0.85, ex)
    );
    this.analyticsGroup.position.set(
      THREE.MathUtils.lerp(1.22, 1.72, ex),
      THREE.MathUtils.lerp(0.72, 0.96, ex),
      THREE.MathUtils.lerp(0.38, 0.72, ex)
    );
    this.mobileGroup.position.set(
      THREE.MathUtils.lerp(-1.34, -1.78, ex),
      THREE.MathUtils.lerp(-0.24, -0.18, ex),
      THREE.MathUtils.lerp(0.56, 0.96, ex)
    );

    if (this.cameraTransitionActive) {
      _vec3B.copy(this.targetCameraPos);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _vec3B.x, 5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _vec3B.y, 5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _vec3B.z, 5, dt);
      if (this.camera.position.distanceTo(_vec3B) < 0.02) {
        this.cameraTransitionActive = false;
      }
    }

    if (!this.userInteracting && !this.reducedMotion) {
      this.rootGroup.rotation.y += dt * 0.16;
      this.calibrationNodes.rotation.y -= dt * 0.24;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
