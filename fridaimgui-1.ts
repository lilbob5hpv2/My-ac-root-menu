declare const Il2Cpp: any;

declare const console: any;

const MENU_TITLE     = "astraeus debug imgui";
const DISCORD_URL    = "https://discord.gg/UxUGNmTKJG";
const MENU_VERSION   = "v1.0";
const MENU_HOLD_X    = false;
const SHOW_LASER     = true;
const THEME          = "Crimson";
const ROW_LAYOUT     = true;
const WINDOW_WIDTH   = 960;
const WINDOW_PATTERN = true;
const SPIRAL_SPIN    = 30;
const SPIRAL_CENTER  = 0.12;
const HUD_ENABLED    = true;
const HUD_OFFSET     = [0.30, 0.16, 1.0];
const HUD_FONT       = 22;
const UI_SCALE       = 0.00042;
const WRIST_MENU     = true;
const WRIST_OFFSET   = [0.12, 0.04, 0.02];
const ROUNDING       = 7;
const PAGE_HEIGHT    = 470;
const ALWAYS_ON_TOP  = true;
const STABILIZE      = true;
const SCROLL_SPEED   = 900;
const UI_IDLE_RATE   = 2;
const UI_STILL_RATE  = 8;
const SHAPES         = "mesh";
const SPAWN_DISTANCE = 0.45;
const RAY_PITCH_DEG  = 0;
const TRIG_THRESH    = 0.55;
const FONT_PREFERENCE = ["LiberationSans", "Roboto-Regular", "RobotoMono-Medium"];

const EXTRA_FRAME_HOOKS = ["HurricaneVR.Framework.Core.Player.HVRPlayerController",
	"UnityEngine.XR.Interaction.Toolkit.ActionBasedController", "UnityEngine.XR.Interaction.Toolkit.XRController",
	"UnityEngine.SpatialTracking.TrackedPoseDriver", "UnityEngine.InputSystem.XR.TrackedPoseDriver", "Valve.VR.SteamVR_Behaviour_Pose",
	"UnityEngine.EventSystems.EventSystem"];
const POINTER_MODE   = "auto";
const OPEN_GESTURE   = true;
const POKE_REACH     = 0.07;

const CONTROLLER_COMPONENTS = [
	"UnityEngine.SpatialTracking.TrackedPoseDriver", "UnityEngine.InputSystem.XR.TrackedPoseDriver",
	"UnityEngine.XR.Interaction.Toolkit.ActionBasedController", "UnityEngine.XR.Interaction.Toolkit.XRController",
	"HurricaneVR.Framework.Core.Grabbers.HVRHandGrabber", "Valve.VR.SteamVR_Behaviour_Pose", "Autohand.Hand", "OVRGrabber",
];

const PLAYER_CLASS_CANDIDATES = ["Player", "GorillaLocomotion.Player"];
const PLAYER_HOOK_METHODS     = ["LateUpdate", "Update"];
const HAND_MEMBERS: [string, string][] = [
	["get_leftHandAnchor", "get_rightHandAnchor"],
	["leftHandTransform", "rightHandTransform"],
	["get_LeftHand", "get_RightHand"],
	["leftControllerTransform", "rightControllerTransform"],
];

function ref<T>(v: T): { v: T } { return { v }; }

/* The whole Animal Company mod suite lives inside Il2Cpp.perform() further down
   (see the "ANIMAL COMPANY MOD SUITE" section). These two entry points are the
   bridges the imgui framework calls: onUpdate() every frame, drawMenu() when a
   full UI pass runs. */

function onUpdate(): void {
	try {
		const t = (globalThis as any).acTick;
		if (typeof t === "function") t();
	} catch (e) { console.log("[ac] tick error: " + e); }
}

function drawMenu(ui: any): void {
	const draw = (globalThis as any).acDrawMenu;
	if (typeof draw !== "function") {
		if (ui.begin(MENU_TITLE)) ui.text("binding to the game...");
		ui.end();
		return;
	}
	try { draw(ui); }
	catch (e) {
		if (ui.begin(MENU_TITLE)) {
			ui.text("menu error - see console", [1, 0.5, 0.5, 1]);
			ui.text("" + e, [1, 0.7, 0.7, 1]);
		}
		ui.end();
		console.log("[ac] drawMenu error: " + e);
	}
}

function drawHud(hud: any): void {
	hud.line(hud.app);
	hud.line("FPS: " + hud.col(hud.fps.toFixed(0), hud.fps >= 65 ? hud.GOOD : hud.fps >= 45 ? hud.WARN : hud.BAD));
	if (hud.battery >= 0) {
		const pct = Math.round(hud.battery * 100);
		hud.line("BAT: " + hud.col(pct + "%", pct > 40 ? hud.GOOD : pct > 15 ? hud.WARN : hud.BAD));
	}
	hud.line(hud.session());
}

console.log("[imgui] loading");

Il2Cpp.perform(() => {
	const log = (m: string) => console.log("[imgui] " + m);
	const _errs = new Set<string>();
	function errOnce(tag: string, e: any) {
		const k = tag + ": " + e;
		if (!_errs.has(k)) { _errs.add(k); log(k); }
	}

	try {

	let _excHook: any = null;
	(globalThis as any).rrexc = (on: boolean = true) => {
		if (!on) { if (_excHook) { _excHook.detach(); _excHook = null; } return false; }
		if (_excHook) return true;
		try {
			const cxa = Il2Cpp.module.findExportByName("__cxa_throw") ?? Module.findGlobalExportByName("__cxa_throw");
			if (cxa) _excHook = Interceptor.attach(cxa, function (args: any) {
				try {
					const ex = new Il2Cpp.Object(args[0].readPointer());
					let msg = "";
					try { const f = ex.tryField("_message"); msg = f?.value?.content ?? ""; } catch {}
					log("C# exception: " + ex.class.name + (msg ? ": " + msg : ""));
				} catch {}
			});
		} catch (e) { log("rrexc: " + e); }
		return !!_excHook;
	};

	function needAsm(name: string): any {
		const a = Il2Cpp.domain.tryAssembly(name);
		if (!a) throw new Error("[imgui] LOAD FAILED: assembly " + name + " not in this game");
		return a.image;
	}
	function need(img: any, name: string): any {
		const k = img.tryClass(name);
		if (!k) throw new Error("[imgui] LOAD FAILED: class " + name + " not in " + img.name + " (stripped?)");
		return k;
	}
	const asmCS   = Il2Cpp.domain.tryAssembly("Assembly-CSharp")?.image ?? null;
	const asmCore = needAsm("UnityEngine.CoreModule");
	const asmPhys = Il2Cpp.domain.tryAssembly("UnityEngine.PhysicsModule")?.image ?? null;
	const asmUIM  = needAsm("UnityEngine.UIModule");
	const asmUI   = needAsm("UnityEngine.UI");
	const asmText = needAsm("UnityEngine.TextRenderingModule");

	const GameObject   = need(asmCore, "UnityEngine.GameObject");
	const UEObject     = need(asmCore, "UnityEngine.Object");
	const Vector3      = need(asmCore, "UnityEngine.Vector3");
	const Vector2      = need(asmCore, "UnityEngine.Vector2");
	const Quaternion   = need(asmCore, "UnityEngine.Quaternion");
	const ColorCls     = need(asmCore, "UnityEngine.Color");
	const Renderer     = need(asmCore, "UnityEngine.Renderer");
	const Shader       = need(asmCore, "UnityEngine.Shader");
	const Resources    = need(asmCore, "UnityEngine.Resources");
	const Collider     = asmPhys ? asmPhys.tryClass("UnityEngine.Collider") : null;
	const TransformCls = need(asmCore, "UnityEngine.Transform");
	const Canvas       = need(asmUIM,  "UnityEngine.Canvas");
	const CanvasScaler = need(asmUI,   "UnityEngine.UI.CanvasScaler");
	const UIText       = need(asmUI,   "UnityEngine.UI.Text");
	const Font         = need(asmText, "UnityEngine.Font");
	const Camera       = asmCore.tryClass("UnityEngine.Camera");

	function hookMethodOf(k: any): any {
		for (const n of PLAYER_HOOK_METHODS) { const m = k.tryMethod(n, 0); if (m) return m; }
		return null;
	}
	function findClassAnywhere(name: string): any {
		const k = asmCS ? asmCS.tryClass(name) : null;
		if (k) return k;
		for (const a of Il2Cpp.domain.assemblies) {
			try { const c = a.image.tryClass(name); if (c) return c; } catch {}
		}
		return null;
	}
	const _SKIP_ASM = /^(mscorlib|netstandard|System|Mono\.|UnityEngine|Unity\.|Newtonsoft)/;
	(globalThis as any).rrfind = (pattern: string = "player|rig|locomotion|avatar|character", max: number = 40) => {
		const re = new RegExp(pattern, "i");
		let n = 0;
		for (const a of Il2Cpp.domain.assemblies) {
			if (_SKIP_ASM.test(a.name)) continue;
			let classes: any[] = [];
			try { classes = a.image.classes; } catch { continue; }
			for (const k of classes) {
				try {
					if (k.name.includes("<") || !re.test(k.name)) continue;
					const upd = PLAYER_HOOK_METHODS.filter(m => { try { return !!k.tryMethod(m, 0); } catch { return false; } });
					const hands: string[] = [];
					try { for (const f of k.fields) if (!f.isStatic && /hand|controller|anchor|eye|head/i.test(f.name)) hands.push(f.name); } catch {}
					try { for (const m of k.methods) if (/^get_.*(hand|controller|anchor|eye|head)/i.test(m.name)) hands.push(m.name); } catch {}
					console.log("  " + a.name + " :: " + k.type.name + "  [" + upd.join("/") + "]" + (hands.length ? "  " + hands.slice(0, 6).join(", ") : ""));
					if (++n >= max) return n + " shown";
				} catch {}
			}
		}
		return n + " found";
	};

	let PlayerCls: any = null;
	for (const n of PLAYER_CLASS_CANDIDATES) {
		const k = findClassAnywhere(n);
		if (k && hookMethodOf(k)) { PlayerCls = k; break; }
	}

	function M(o: any, name: string, argc: number): any {
		const cache = o.__m ?? (o.__m = Object.create(null));
		const key = name + "#" + argc;
		let m = cache[key];
		if (m === undefined) {
			try { m = o.method(name, argc); m.__fails = 0; } catch (e) { errOnce(name, e); m = null; }
			cache[key] = m;
		}
		return m;
	}
	const paused = (m: any) => !!m.__until && Date.now() < m.__until;
	function call(obj: any, name: string, ...args: any[]): any {
		const m = obj ? M(obj, name, args.length) : null;
		if (!m || paused(m)) return null;
		try { const r = m.invoke(...args); m.__fails = 0; return r; }
		catch (e) {
			errOnce(name, e);
			if (++m.__fails >= 3) {
				m.__fails = 0; m.__until = Date.now() + 3000;
				if (!m.__warned) { m.__warned = true; log(name + " keeps failing (scene change?) - pausing it 3s at a time"); }
			}
			return null;
		}
	}
	function get3(t: any, name: string): number[] | null {
		const m = t ? M(t, name, 0) : null;
		if (!m || paused(m)) return null;
		try { return xyz(m.invoke()); } catch { return null; }
	}
	function keep<T>(o: T): T { try { (o as any).ref(false); } catch {} return o; }
	function protectAsset<T>(o: T): T {
		try { (o as any).method("set_hideFlags", 1).invoke(61); } catch {}
		try { persist(o); } catch {}
		return keep(o);
	}
	let cachedPtrOff = -2;
	function alive(o: any): boolean {
		if (!o) return false;
		try { if (o.isNull()) return false; } catch { return false; }
		if (cachedPtrOff === -2) { try { cachedPtrOff = UEObject.field("m_CachedPtr").offset; } catch { cachedPtrOff = -1; } }
		if (cachedPtrOff < 0) return true;
		try { return !o.handle.add(cachedPtrOff).readPointer().isNull(); } catch { return false; }
	}
	const ddolM = UEObject.tryMethod("DontDestroyOnLoad", 1);
	function persist(go: any) { if (ddolM && go) { try { ddolM.invoke(go); } catch (e) { errOnce("DontDestroyOnLoad", e); } } }
	function destroy(o: any) { try { if (o && !o.isNull()) UEObject.method("Destroy", 1).invoke(o); } catch {} }

	function vt(klass: any, floats: number[]): any {
		const p = Memory.alloc(floats.length * 4);
		for (let i = 0; i < floats.length; i++) p.add(i * 4).writeFloat(floats[i]);
		return new Il2Cpp.ValueType(p, klass.type);
	}
	let structArrays = false, structProbed = false;
	const v3  = (x: number, y: number, z: number): any => structArrays ? [x, y, z] : vt(Vector3, [x, y, z]);
	const v2  = (x: number, y: number): any => structArrays ? [x, y] : vt(Vector2, [x, y]);
	const qt  = (q: number[]): any => structArrays ? q : vt(Quaternion, q);
	const col = (c: number[]): any => structArrays ? c : vt(ColorCls, c);
	function probeStructArrays(t: any) {
		if (structProbed) return;
		structProbed = true;
		try {
			const set = M(t, "set_localPosition", 1), get = M(t, "get_localPosition", 0);
			if (set && get) {
				set.invoke([1.25, -2.5, 3.75]);
				const r = xyz(get.invoke());
				structArrays = Math.abs(r[0] - 1.25) < 1e-4 && Math.abs(r[1] + 2.5) < 1e-4 && Math.abs(r[2] - 3.75) < 1e-4;
			}
		} catch { structArrays = false; }
		try { M(t, "set_localPosition", 1).invoke(v3(0, 0, 0)); } catch {}
		log("struct arguments: " + (structArrays ? "plain arrays (fast path)" : "ValueType"));
	}
	function xyz(v: any): number[] {
		return [v.handle.readFloat(), v.handle.add(4).readFloat(), v.handle.add(8).readFloat()];
	}

	function bindTo(m: any, obj: any): any {
		if (typeof m.bind === "function") return m.bind(obj);
		if (typeof m.withHolder === "function") return m.withHolder(obj);
		return null;
	}
	function typedOverload(klass: any, name: string): any {
		for (const m of klass.methods)
			if (m.name === name && m.parameterCount === 1 && m.parameters[0].type.name === "System.Type") return m;
		return null;
	}
	const _compStrategy: { [k: string]: number } = {};
	function componentCall(name: string, go: any, klass: any): any {
		const strategies: (() => any)[] = [
			() => { const m = go.method(name, 1); if (m.parameters[0].type.name !== "System.Type") throw 0; return m.invoke(klass.type.object); },
			() => { const b = bindTo(typedOverload(GameObject, name), go); if (!b) throw 0; return b.invoke(klass.type.object); },
			() => go.method(name, 0).inflate(klass).invoke(),
		];
		const known = _compStrategy[name];
		if (known !== undefined) {
			try { return strategies[known](); } catch (e) { errOnce(name + "(" + klass.name + ")", e); return null; }
		}
		for (let i = 0; i < strategies.length; i++) {
			try { const r = strategies[i](); if (r && !r.isNull()) { _compStrategy[name] = i; return r; } } catch {}
		}
		errOnce(name, "no calling style worked for " + klass.name);
		return null;
	}
	const getComp = (go: any, k: any) => componentCall("GetComponent", go, k);
	const addComp = (go: any, k: any) => componentCall("AddComponent", go, k);

	function newGO(name: string): any {
		try {
			const go = GameObject.new();
			try { go.method("set_name", 1).invoke(Il2Cpp.string(name)); } catch {}
			return keep(go);
		} catch (e) { errOnce("GameObject.new", e); }
		const go = GameObject.method("CreatePrimitive", 1).invoke(3);
		const r = getComp(go, Renderer); if (r) call(r, "set_enabled", false);
		if (Collider) destroy(getComp(go, Collider));
		return keep(go);
	}

	let menuShader: any = null, menuShaderName = "";
	let font: any = null;
	let fontVer = 0;
	let loadedFonts: { name: string; font: any }[] = [];
	let resReady = false;
	function initResources() {
		if (resReady) return;
		resReady = true;
		for (const sn of ["UI/Default", "Sprites/Default", "Hidden/Internal-Colored", "Unlit/Transparent", "Unlit/Color", "UI/Default Font", "GUI/Text Shader"]) {
			try { const s = Shader.method("Find").invoke(Il2Cpp.string(sn)); if (s && !s.isNull()) { menuShader = keep(s); menuShaderName = sn; log("shader: " + sn); break; } } catch {}
		}
		if (!menuShader) log("no unlit shader found - panels may render pink");
		try {
			const findAll = Resources.tryMethod ? Resources.tryMethod("FindObjectsOfTypeAll", 1) : null;
			if (findAll) {
				const arr = findAll.inflate ? findAll.inflate(Font).invoke() : findAll.invoke(Font.type.object);
				const n2 = arr ? arr.length : 0;
				for (let i = 0; i < n2; i++) {
					try {
						const f = arr.get(i);
						if (!f || f.isNull()) continue;
						const nm = String(f.method("get_name").invoke().content);
						if (!loadedFonts.some(x => x.name === nm)) loadedFonts.push({ name: nm, font: keep(f) });
					} catch {}
				}
			}
		} catch (e) { errOnce("font scan", e); }
		for (const pref of FONT_PREFERENCE) {
			const f = loadedFonts.find(x => x.name.toLowerCase() === pref.toLowerCase());
			if (f) { font = f.font; log("font: " + f.name); break; }
		}
		if (!font) for (const b of ["LegacyRuntime.ttf", "Arial.ttf"]) {
			try {
				const f = Resources.method("GetBuiltinResource", 1).inflate(Font).invoke(Il2Cpp.string(b));
				if (f && !f.isNull()) { font = keep(f); log("font: builtin " + b); break; }
			} catch {}
		}
		if (!font && loadedFonts.length) { font = loadedFonts[0].font; log("font: " + loadedFonts[0].name); }
		if (!font) log("no font found - text won't render");
		fontVer++;
		try { appId = String(need(asmCore, "UnityEngine.Application").method("get_identifier").invoke().content); } catch { appId = "unknown app"; }
	}
	let appId = "";
	const SystemInfo = asmCore.tryClass("UnityEngine.SystemInfo");
	const batteryM = SystemInfo ? SystemInfo.tryMethod("get_batteryLevel", 0) : null;
	const OutlineCls = asmUI.tryClass("UnityEngine.UI.Outline");

	const ovr = { btn: null as any, one: 1, axis: null as any, index: 1, L: 1, R: 2, stick: null as any, thumb: 1 };
	function enumVal(cls: any, name: string, fb: number): number {
		try { const n = Number(cls.field(name).value); if (!isNaN(n)) return n; } catch {}
		return fb;
	}
	try {
		const OVRIn = findClassAnywhere("OVRInput");
		if (OVRIn) for (const m of OVRIn.methods) {
			if (m.name !== "Get" || m.parameterCount !== 2) continue;
			const t0: string = m.parameters[0].type.name;
			if (/(^|[.+\/])Button$/.test(t0) && !ovr.btn) {
				ovr.btn = m;
				ovr.one = enumVal(m.parameters[0].type.class, "One", 1);
				ovr.L   = enumVal(m.parameters[1].type.class, "LTouch", 1);
				ovr.R   = enumVal(m.parameters[1].type.class, "RTouch", 2);
			} else if (/(^|[.+\/])Axis2D$/.test(t0) && !ovr.stick) {
				ovr.stick = m;
				ovr.thumb = enumVal(m.parameters[0].type.class, "PrimaryThumbstick", 1);
			} else if (/(^|[.+\/])Axis1D$/.test(t0) && !ovr.axis) {
				ovr.axis  = m;
				ovr.index = enumVal(m.parameters[0].type.class, "PrimaryIndexTrigger", 1);
			}
		}
	} catch (e) { log("OVRInput setup err: " + e); }
	const ovrFails: { [k: string]: number } = { btn: 0, stick: 0, axis: 0 };
	function ovrFailed(k: "btn" | "stick" | "axis", e: any) {
		errOnce("OVRInput " + k, e);
		if (++ovrFails[k] >= 3) { (ovr as any)[k] = null; log("OVRInput " + k + " stopped answering - using the other inputs"); }
	}
	function ovrX(): boolean {
		if (!ovr.btn) return false;
		try { const v = !!ovr.btn.invoke(ovr.one, ovr.L); ovrFails.btn = 0; return v; } catch (e) { ovrFailed("btn", e); return false; }
	}
	function ovrRightStickY(): number {
		if (!ovr.stick) return 0;
		try { const v = ovr.stick.invoke(ovr.thumb, ovr.R); ovrFails.stick = 0; return v.handle.add(4).readFloat(); } catch (e) { ovrFailed("stick", e); return 0; }
	}
	function ovrRightTrigger(): number {
		if (!ovr.axis) return 0;
		try { const v = ovr.axis.invoke(ovr.index, ovr.R) as number; ovrFails.axis = 0; return v; } catch (e) { ovrFailed("axis", e); return 0; }
	}

	function asTransform(o: any): any {
		if (!o || o.isNull()) return null;
		return o.class.name === "Transform" ? o : o.method("get_transform", 0).invoke();
	}
	function readMember(obj: any, n: string): any {
		return n.startsWith("get_") ? obj.method(n, 0).invoke() : obj.field(n).value;
	}
	function staticTypeOverload(klass: any, name: string): any {
		for (const m of klass.methods)
			if (m.name === name && m.parameterCount === 1 && m.parameters[0].type.name === "System.Type") return m;
		return null;
	}
	const findOneM = staticTypeOverload(UEObject, "FindObjectOfType");
	const findAllM = staticTypeOverload(UEObject, "FindObjectsOfType");
	function objectsOf(klass: any): any[] {
		if (!findAllM || !klass) return [];
		try {
			const arr = findAllM.invoke(klass.type.object), out: any[] = [];
			for (let i = 0; i < arr.length; i++) { const o = arr.get(i); if (o && !o.isNull()) out.push(o); }
			return out;
		} catch (e) { errOnce("FindObjectsOfType", e); return []; }
	}
	function objectOf(klass: any): any {
		if (!klass) return null;
		if (findOneM) { try { const o = findOneM.invoke(klass.type.object); if (o && !o.isNull()) return o; } catch {} }
		return objectsOf(klass)[0] ?? null;
	}
	const nameOf = (o: any): string => { try { return String(o.method("get_name", 0).invoke().content); } catch { return ""; } };
	const posOf = (t: any): number[] | null => get3(t, "get_position");

	const OVRRigCls = findClassAnywhere("OVRCameraRig");
	const controllerClasses = CONTROLLER_COMPONENTS.map(findClassAnywhere).filter(k => !!k);
	const rig = { head: null as any, left: null as any, right: null as any, headSrc: "", handSrc: "", nextScan: 0 };
	let leftT: any = null, rightT: any = null;

	function sideOf(name: string): number {
		const n = name.toLowerCase();
		if (/left/.test(n) || /(^|[^a-z])l([^a-z]|$)/.test(n)) return -1;
		if (/right/.test(n) || /(^|[^a-z])r([^a-z]|$)/.test(n)) return 1;
		return 0;
	}
	function pairFrom(cands: { t: any; name: string; score: number }[], head: number[] | null, headRight: number[] | null): any[] | null {
		let best: any[] = [null, null], bestScore = [-1e9, -1e9];
		for (const c of cands) {
			const p = posOf(c.t);
			if (!p) continue;
			let side = sideOf(c.name), score = c.score;
			if (head) {
				const d = Math.hypot(p[0] - head[0], p[1] - head[1], p[2] - head[2]);
				if (d < 0.05 || d > 1.6) continue;
				score -= d;
				if (!side && headRight) side = ((p[0] - head[0]) * headRight[0] + (p[2] - head[2]) * headRight[2]) > 0 ? 1 : -1;
			}
			if (!side) continue;
			const i = side < 0 ? 0 : 1;
			if (score > bestScore[i]) { bestScore[i] = score; best[i] = c.t; }
		}
		return best[0] && best[1] && !best[0].handle.equals(best[1].handle) ? best : null;
	}
	function findHead(): any {
		if (OVRRigCls) {
			const inst = objectOf(OVRRigCls);
			if (inst) for (const n of ["get_centerEyeAnchor", "centerEyeAnchor"]) {
				try { const t = asTransform(readMember(inst, n)); if (t) { rig.headSrc = "OVRCameraRig"; return t; } } catch {}
			}
		}
		if (Camera) {
			try { const c = Camera.method("get_main", 0).invoke(); if (c && !c.isNull()) { rig.headSrc = "Camera.main"; return c.method("get_transform", 0).invoke(); } } catch {}
			const cams = objectsOf(Camera);
			const named = cams.find(c => /eye|head|center|main|player/i.test(nameOf(c))) ?? cams[0];
			if (named) { rig.headSrc = "camera '" + nameOf(named) + "'"; return named.method("get_transform", 0).invoke(); }
		}
		return null;
	}
	function findHands(head: any): any[] | null {
		const hp = head ? posOf(head) : null;
		let hr: number[] | null = null;
		try { if (head) hr = xyz(head.method("get_right", 0).invoke()); } catch {}
		if (OVRRigCls) {
			const inst = objectOf(OVRRigCls);
			if (inst) for (const [l, r] of [["get_leftHandAnchor", "get_rightHandAnchor"], ["leftHandAnchor", "rightHandAnchor"]]) {
				try {
					const lt = asTransform(readMember(inst, l)), rt = asTransform(readMember(inst, r));
					if (lt && rt) { rig.handSrc = "OVRCameraRig anchors"; return [lt, rt]; }
				} catch {}
			}
		}
		for (const k of controllerClasses) {
			const cands = objectsOf(k).filter(o => !isRemote(o)).map(o => { try { const t = asTransform(o); return { t, name: nameOf(t), score: 5 }; } catch { return null; } })
				.filter(c => !!c) as { t: any; name: string; score: number }[];
			const pair = pairFrom(cands, hp, hr);
			if (pair) { rig.handSrc = k.name + " components"; return pair; }
		}
		if (PlayerCls) {
			const inst = objectOf(PlayerCls);
			if (inst) for (const [l, r] of HAND_MEMBERS) {
				try {
					const lt = asTransform(readMember(inst, l)), rt = asTransform(readMember(inst, r));
					if (lt && rt) { rig.handSrc = PlayerCls.name + "." + l.replace(/^get_/, ""); return [lt, rt]; }
				} catch {}
			}
		}
		const want = /(hand|controller|anchor|palm|wrist)/i, skip = /(bone|finger|thumb|index|middle|ring|pinky|mesh|model|visual|render|collider|ik|target|ui|canvas|grab|offset|attach|hint|pole|joint|tip|ray|line|pointer)/i;
		const cands: { t: any; name: string; score: number }[] = [];
		let pool: any[] = [];
		const rigRoot = head ? call(head, "get_root") : null;
		if (rigRoot && !rigRoot.isNull()) pool = childTransforms(rigRoot);
		if (!pool.length) pool = objectsOf(TransformCls).slice(0, 4000);
		for (const t of pool) {
			const name = nameOf(t);
			if (!name || !want.test(name) || skip.test(name)) continue;
			const score = (/controller/i.test(name) ? 5 : 0) + (/\b(left|right|l_|r_)/i.test(name) ? 3 : 0)
				+ (/hand/i.test(name) ? 2 : 0) + (/palm|wrist/i.test(name) ? 2 : 0) + (/anchor/i.test(name) ? 1 : 0);
			cands.push({ t, name, score });
		}
		const pair = pairFrom(cands, hp, hr);
		if (pair) { rig.handSrc = "name scan (" + nameOf(pair[0]) + " / " + nameOf(pair[1]) + ")"; return pair; }
		return null;
	}
	function isRemote(o: any): boolean {
		try { if (o.method("get_IsMine", 0).invoke() === false) return true; } catch {}
		try { if (o.field("IsMine").value === false) return true; } catch {}
		return false;
	}
	function childTransforms(root: any): any[] {
		const collect = (arr: any): any[] => {
			const out: any[] = [];
			try { const n = arr ? arr.length : 0; for (let i = 0; i < n && i < 3000; i++) { const t = arr.get(i); if (t && !t.isNull()) out.push(t); } } catch {}
			return out;
		};
		try { const m = TransformCls.method("GetComponentsInChildren", 2); const b = bindTo(m, root); if (b) { const r = collect(b.invoke(TransformCls.type.object, true)); if (r.length) return r; } } catch {}
		try { const g = TransformCls.method("GetComponentsInChildren", 1); if (g && g.inflate) { const b = bindTo(g.inflate(TransformCls), root); if (b) { const r = collect(b.invoke(true)); if (r.length) return r; } } } catch {}
		try { const g = TransformCls.method("GetComponentsInChildren", 0); if (g && g.inflate) { const b = bindTo(g.inflate(TransformCls), root); if (b) { const r = collect(b.invoke()); if (r.length) return r; } } } catch {}
		try { const m = TransformCls.method("GetComponentsInChildren", 1); const b = bindTo(m, root); if (b) { const r = collect(b.invoke(TransformCls.type.object)); if (r.length) return r; } } catch {}
		return [];
	}

	const HVRInputsCls = findClassAnywhere("HurricaneVR.Framework.ControllerInput.HVRPlayerInputs");
	const hvr = { inputs: null as any, left: null as any, right: null as any, next: 0, off: {} as { [k: string]: number } };
	function hvrReady(): boolean {
		if (!HVRInputsCls) return false;
		if (hvr.inputs && alive(hvr.inputs) && alive(hvr.left) && alive(hvr.right)) return true;
		hvr.inputs = hvr.left = hvr.right = null;
		const now = Date.now();
		if (now < hvr.next) return false;
		hvr.next = now + 2000;
		for (const o of objectsOf(HVRInputsCls)) {
			if (isRemote(o)) continue;
			const l = call(o, "get_LeftController"), r = call(o, "get_RightController");
			if (l && !l.isNull() && r && !r.isNull()) {
				hvr.inputs = keep(o); hvr.left = keep(l); hvr.right = keep(r);
				log("HurricaneVR input found");
				return true;
			}
		}
		return false;
	}
	function hvrRead(c: any, name: string, kind: "bool" | "float" | "y"): number | null {
		let off = hvr.off[name];
		if (off === undefined) {
			off = -1;
			for (const fn of [name, "<" + name + ">k__BackingField"]) {
				try { const f = c.class.field(fn); if (!f.isStatic) { off = f.offset; break; } } catch {}
			}
			hvr.off[name] = off;
		}
		try {
			if (off > 0) { const p = c.handle.add(off); return kind === "bool" ? p.readU8() : kind === "float" ? p.readFloat() : p.add(4).readFloat(); }
			let v: any;
			try { v = c.field(name).value; } catch { v = call(c, "get_" + name); }
			if (v === null || v === undefined) return null;
			return kind === "y" ? v.handle.add(4).readFloat() : Number(v);
		} catch { return null; }
	}
	const hvrX = (): boolean => hvrReady() && !!hvrRead(hvr.left, "PrimaryButton", "bool");
	const hvrTrigger = (): number => (hvrReady() && hvrRead(hvr.right, "Trigger", "float")) || 0;
	const hvrStickY = (): number => (hvrReady() && hvrRead(hvr.right, "JoystickAxis", "y")) || 0;

	function updateRig() {
		if (rig.head && !alive(rig.head)) rig.head = null;
		if (rig.left && (!alive(rig.left) || !alive(rig.right))) rig.left = rig.right = null;
		const now = Date.now();
		if ((!rig.head || !rig.left) && now >= rig.nextScan) {
			rig.nextScan = now + 3000;
			const hadHands = !!rig.left;
			if (!rig.head) { const h = findHead(); if (h) { rig.head = keep(h); log("head: " + rig.headSrc); } }
			if (!rig.left) {
				const hands = findHands(rig.head);
				if (hands) { rig.left = keep(hands[0]); rig.right = keep(hands[1]); log("hands: " + rig.handSrc); }
				else if (!hadHands && !rig.handSrc) { rig.handSrc = "none"; log("no hands found yet (retrying every 3s) - pointer falls back to gaze"); }
			}
		}
		leftT = rig.left; rightT = rig.right;
	}
	function headT(): any { return rig.head ?? leftT; }
	function headPose(withUp: boolean = false): { p: number[]; f: number[]; u: number[] } | null {
		const t = headT();
		if (!t) return null;
		const p = get3(t, "get_position"), f = get3(t, "get_forward");
		if (!p || !f) return null;
		return { p, f, u: withUp ? (get3(t, "get_up") ?? [0, 1, 0]) : [0, 1, 0] };
	}

	const LegacyInput = Il2Cpp.domain.tryAssembly("UnityEngine.InputLegacyModule")?.image?.tryClass("UnityEngine.Input") ?? null;
	const legacyGetKey = LegacyInput ? LegacyInput.methods.find((m: any) => m.name === "GetKey" && m.parameterCount === 1 && /KeyCode$/.test(m.parameters[0].type.name)) ?? null : null;
	let legacyOK: boolean | null = legacyGetKey ? null : false;
	const KEY_A = 330, KEY_X = 332;

	const asmXR = Il2Cpp.domain.tryAssembly("UnityEngine.XRModule")?.image ?? Il2Cpp.domain.tryAssembly("UnityEngine.VRModule")?.image ?? null;
	const InputDevicesCls = asmXR ? asmXR.tryClass("UnityEngine.XR.InputDevices") : null;
	const CommonUsagesCls = asmXR ? asmXR.tryClass("UnityEngine.XR.CommonUsages") : null;
	let xrReady = false, xrGetDevice: any = null, xrTryBool: any = null, xrTryFloat: any = null;
	let usageTrigBtn: any = null, usagePrimBtn: any = null, usageSecBtn: any = null, usageTrig: any = null;
	try {
		if (InputDevicesCls && CommonUsagesCls) {
			xrGetDevice = InputDevicesCls.method("GetDeviceAtXRNode", 1);
			for (const m of InputDevicesCls.methods) {
				if (m.name !== "GetDeviceAtXRNode") continue;
			}
			const getUsage = (n: string) => { try { return CommonUsagesCls.method("get_" + n, 0).invoke(); } catch { return null; } };
			usageTrigBtn = getUsage("triggerButton"); usagePrimBtn = getUsage("primaryButton");
			usageSecBtn = getUsage("secondaryButton"); usageTrig = getUsage("trigger");
			xrReady = !!(xrGetDevice && (usageTrigBtn || usagePrimBtn));
			if (xrReady) log("XR input: InputDevices ready (new Input System)");
		}
	} catch (e) { xrReady = false; }
	function xrDevice(node: number): any {
		if (!xrReady) return null;
		try { const d = xrGetDevice.invoke(node); return d; } catch { return null; }
	}
	function xrButton(node: number, usage: any): boolean {
		if (!xrReady || !usage) return false;
		try {
			const dev = xrDevice(node);
			if (!dev) return false;
			const m = dev.method ? dev.method("TryGetFeatureValue", 2) : null;
			if (!m) return false;
			const out = Memory.alloc(4);
			const ok = m.invoke(usage, out);
			return !!ok && out.readU8() !== 0;
		} catch { return false; }
	}
	function legacyKey(code: number): boolean {
		if (!legacyGetKey || legacyOK === false) return false;
		try { const v = !!legacyGetKey.invoke(code); legacyOK = true; return v; }
		catch (e) { legacyOK = false; log("legacy input unavailable (game uses the new Input System): " + e); return false; }
	}
	const legacyGetAxis = LegacyInput ? LegacyInput.methods.find((m: any) => m.name === "GetAxis" && m.parameterCount === 1) ?? null : null;
	let legacyAxisOK: boolean | null = legacyGetAxis ? null : false;
	function legacyStickY(): number {
		if (!legacyGetAxis || legacyAxisOK === false) return 0;
		for (const name of ["Vertical", "RVerticalAxis", "Oculus_CrossPlatform_SecondaryThumbstickVertical"]) {
			try { const v = legacyGetAxis.invoke(Il2Cpp.string(name)) as number; legacyAxisOK = true; if (Math.abs(v) > 0.2) return v; }
			catch { legacyAxisOK = false; return 0; }
		}
		return 0;
	}
	function legacyTrigger(): number {
		if (!legacyGetAxis || legacyAxisOK === false) return 0;
		for (const name of ["Oculus_CrossPlatform_SecondaryIndexTrigger", "Oculus_CrossPlatform_PrimaryIndexTrigger", "RIndexTrigger", "Fire1", "Submit"]) {
			try { const v = legacyGetAxis.invoke(Il2Cpp.string(name)) as number; if (Math.abs(v) > 0.01) return v; } catch { return 0; }
		}
		return 0;
	}

	const add = (a: number[], b: number[]) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
	const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
	const mul = (a: number[], s: number) => [a[0] * s, a[1] * s, a[2] * s];
	const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	const len = (a: number[]) => Math.sqrt(dot(a, a));
	const norm = (a: number[]) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
	const clamp01 = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
	function quatFromBasis(r: number[], u: number[], f: number[]): number[] {
		const m00 = r[0], m10 = r[1], m20 = r[2], m01 = u[0], m11 = u[1], m21 = u[2], m02 = f[0], m12 = f[1], m22 = f[2];
		const tr = m00 + m11 + m22;
		if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
		if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
		if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
		const s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
	}
	function basisFacing(f: number[]): { r: number[]; u: number[]; f: number[] } {
		f = norm(f);
		let r = cross([0, 1, 0], f);
		if (len(r) < 1e-3) r = [1, 0, 0];
		r = norm(r);
		return { r, u: cross(f, r), f };
	}

	const THEMES: { [name: string]: { [k: string]: number[] } } = {
		Crimson: {
			Text: [1, 0.95, 0.96, 1], TextDisabled: [0.95, 0.7, 0.75, 0.85], TextOnActive: [0.22, 0.02, 0.06, 1],
			WindowBg: [0.45, 0.08, 0.15, 0.84], Pattern: [1, 0.58, 0.66, 0.34], PopupBg: [0.24, 0.03, 0.08, 0.97], Border: [1, 0.5, 0.6, 0.55],
			TitleBg: [0.2, 0.02, 0.06, 0.95], TitleBgActive: [0.28, 0.03, 0.08, 0.98],
			RowBg: [0.12, 0.01, 0.04, 0.42], RowHover: [0.5, 0.07, 0.16, 0.62],
			FrameBg: [0.1, 0.01, 0.03, 0.72], FrameBgHovered: [0.32, 0.04, 0.1, 0.8], FrameBgActive: [0.5, 0.08, 0.16, 0.9],
			Check: [0.42, 0.98, 0.48, 1], CheckMark: [0.42, 0.98, 0.48, 1],
			SliderFill: [0.93, 0.32, 0.44, 0.75], SliderFillActive: [1, 0.45, 0.56, 0.95], SliderGrab: [1, 0.6, 0.68, 1], SliderGrabActive: [1, 0.75, 0.8, 1],
			Button: [0.6, 0.1, 0.2, 0.8], ButtonHovered: [0.85, 0.2, 0.32, 0.95], ButtonActive: [1, 0.32, 0.44, 1],
			Header: [0.55, 0.09, 0.18, 0.7], HeaderHovered: [0.78, 0.17, 0.29, 0.9], HeaderActive: [0.95, 0.27, 0.4, 1],
			Separator: [1, 0.6, 0.68, 0.25], Tab: [0.16, 0.02, 0.05, 0.82], TabHovered: [0.55, 0.1, 0.2, 0.9], TabActive: [0.96, 0.7, 0.75, 0.97],
			PlotHistogram: [0.42, 0.98, 0.48, 0.9], Cursor: [1, 1, 1, 1], Laser: [1, 0.4, 0.5, 0.7], Accent: [1, 0.6, 0.7, 1],
			Grip: [1, 0.62, 0.7, 0.4], GripHovered: [1, 0.62, 0.7, 0.8], GripActive: [1, 0.8, 0.85, 1],
			ModalDim: [0.05, 0, 0.02, 0.6], Discord: [0.35, 0.4, 0.95, 0.9], DiscordHovered: [0.45, 0.5, 1, 1],
		},
		Dark: {
			Text: [1, 1, 1, 1], TextDisabled: [0.5, 0.5, 0.5, 1], TextOnActive: [1, 1, 1, 1],
			WindowBg: [0.06, 0.06, 0.06, 0.94], Pattern: [0.26, 0.59, 0.98, 0.12], PopupBg: [0.08, 0.08, 0.08, 0.96], Border: [0.43, 0.43, 0.5, 0.5],
			TitleBg: [0.04, 0.04, 0.04, 1], TitleBgActive: [0.16, 0.29, 0.48, 1],
			RowBg: [1, 1, 1, 0.03], RowHover: [0.26, 0.59, 0.98, 0.2],
			FrameBg: [0.16, 0.29, 0.48, 0.54], FrameBgHovered: [0.26, 0.59, 0.98, 0.4], FrameBgActive: [0.26, 0.59, 0.98, 0.67],
			Check: [0.26, 0.59, 0.98, 1], CheckMark: [0.26, 0.59, 0.98, 1],
			SliderFill: [0.26, 0.59, 0.98, 0.45], SliderFillActive: [0.26, 0.59, 0.98, 0.7], SliderGrab: [0.24, 0.52, 0.88, 1], SliderGrabActive: [0.26, 0.59, 0.98, 1],
			Button: [0.26, 0.59, 0.98, 0.4], ButtonHovered: [0.26, 0.59, 0.98, 1], ButtonActive: [0.06, 0.53, 0.98, 1],
			Header: [0.26, 0.59, 0.98, 0.31], HeaderHovered: [0.26, 0.59, 0.98, 0.8], HeaderActive: [0.26, 0.59, 0.98, 1],
			Separator: [0.43, 0.43, 0.5, 0.5], Tab: [0.18, 0.35, 0.58, 0.86], TabHovered: [0.26, 0.59, 0.98, 0.8], TabActive: [0.2, 0.41, 0.68, 1],
			PlotHistogram: [0.9, 0.7, 0, 1], Cursor: [1, 1, 1, 1], Laser: [0.26, 0.59, 0.98, 0.7], Accent: [0.26, 0.59, 0.98, 1],
			Grip: [0.26, 0.59, 0.98, 0.2], GripHovered: [0.26, 0.59, 0.98, 0.67], GripActive: [0.26, 0.59, 0.98, 0.95],
			ModalDim: [0, 0, 0, 0.6], Discord: [0.35, 0.4, 0.95, 0.9], DiscordHovered: [0.45, 0.5, 1, 1],
		},
	};
	const THEME_NAMES = Object.keys(THEMES);
	const style = {
		scale: UI_SCALE, width: WINDOW_WIDTH, titleH: 28, pad: 10, spacingX: 8, spacingY: 6,
		frameH: 28, framePadX: 12, fontSize: 15, grabW: 14,
		rows: ROW_LAYOUT, rowH: 32, rowGap: 2, labelFrac: 0.42, tabsFill: true, opacity: 1, rounding: ROUNDING,
		wrist: WRIST_MENU, onTop: ALWAYS_ON_TOP, stabilize: STABILIZE,
		spin: SPIRAL_SPIN,
		pageMode: PAGE_HEIGHT > 0 ? 0 : 1, pageH: PAGE_HEIGHT > 0 ? PAGE_HEIGHT : 470,
		colors: {} as { [k: string]: number[] },
	};
	const C = style.colors;
	function applyTheme(name: string) { const t = THEMES[name] ?? THEMES.Crimson; for (const k in t) C[k] = t[k]; }
	applyTheme(THEME);
	const fade = (c: number[], m: number) => [c[0], c[1], c[2], c[3] * m];

	const CREATE_BUDGET = 16;
	const ALIGN_LEFT = 3, ALIGN_CENTER = 4, ALIGN_RIGHT = 5;
	const L_BG = 0, L_ROW = 1, L_FRAME = 2, L_FILL = 3, L_POPUP = 4, L_POPUPROW = 5, L_MODAL = 6, L_CURSOR = 7;
	const Q_PATTERN = 2981, Q_LASER = 2997;
	const TEX_FILL = 0, TEX_RING = 1;
	const ALL_CORNERS = 15, TOP_CORNERS = 3, BOTTOM_CORNERS = 12;
	const winRadius = () => style.rounding * 2;

	const PAT_N = 384, PAT_RINGS = 40;
	const patternBytes = new Uint8Array(PAT_N * PAT_N * 4);
	if (WINDOW_PATTERN) {
		const TAU = Math.PI * 2;
		for (let j = 0; j < PAT_N; j++) for (let i = 0; i < PAT_N; i++) {
			const dx = i / (PAT_N - 1) - 0.5, dy = j / (PAT_N - 1) - 0.5;
			const r = Math.sqrt(dx * dx + dy * dy);
			const line = Math.pow(0.5 + 0.5 * Math.cos((r * PAT_RINGS + Math.atan2(dy, dx) / TAU) * TAU), 8);
			const a = (0.06 + 0.94 * line) * (0.3 + 0.7 * Math.max(0, 1 - r * 1.6));
			const o = (j * PAT_N + i) * 4;
			patternBytes[o] = patternBytes[o + 1] = patternBytes[o + 2] = 255;
			patternBytes[o + 3] = Math.min(255, Math.round(a * 255));
		}
	}

	const CIRC_N = 64;
	const circleBytes = new Uint8Array(CIRC_N * CIRC_N * 4);
	{
		const c = (CIRC_N - 1) / 2, R0 = CIRC_N / 2 - 1;
		for (let j = 0; j < CIRC_N; j++) for (let i = 0; i < CIRC_N; i++) {
			const d = Math.hypot(i - c, j - c), o = (j * CIRC_N + i) * 4;
			circleBytes[o] = circleBytes[o + 1] = circleBytes[o + 2] = 255;
			circleBytes[o + 3] = Math.round(255 * Math.min(1, Math.max(0, R0 - d + 0.5)));
		}
	}

	const ringBytes = new Uint8Array(CIRC_N * CIRC_N * 4);
	{
		const c = (CIRC_N - 1) / 2, R0 = CIRC_N / 2 - 1, Rin = R0 - 4;
		for (let j = 0; j < CIRC_N; j++) for (let i = 0; i < CIRC_N; i++) {
			const d = Math.hypot(i - c, j - c), o = (j * CIRC_N + i) * 4;
			const a = Math.min(1, Math.max(0, R0 - d + 0.5)) * Math.min(1, Math.max(0, d - Rin + 0.5));
			ringBytes[o] = ringBytes[o + 1] = ringBytes[o + 2] = 255;
			ringBytes[o + 3] = Math.round(255 * a);
		}
	}

	interface RCmd { x: number; y: number; w: number; h: number; c: number[]; l: number; rot?: number; rad?: number; corners?: number; tex?: number; }
	interface TCmd { x: number; y: number; w: number; h: number; s: string; c: number[]; a: number; l: number; fs?: number; }
	interface Rect { x: number; y: number; w: number; h: number; }
	interface Win {
		title: string; order: number; hud: boolean; shown?: boolean; lastP?: number[]; lastQ?: number[];
		root: any; rootT: any; canvas: any; canvasT: any; rootOn: boolean; pattern: any;
		buckets: any[]; rpool: any[][]; tpool: any[][];
		clipOn: boolean; clipTop: number; clipBot: number; scroll: number; scrollTarget: number; sbVisible: boolean;
		P: number[]; r: number[]; u: number[]; f: number[]; q: number[]; poseDirty: boolean; appliedScale: number;
		W: number; H: number; hitH: number; collapsed: boolean; placed: boolean;
		visible: boolean; wasVisible: boolean;
		rc: RCmd[]; tc: TCmd[]; rb?: RCmd[][]; tb?: TCmd[][]; cursorEl?: any;
		cy: number; rowY: number; rowH: number; lastX: number; lastW: number; sameLine: boolean; indent: number;
		popup: Rect | null; popupNext: Rect | null;
		grip: { hov: boolean; held: boolean };
	}

	const wins = new Map<string, Win>();
	let cur: Win | null = null;
	let budget = CREATE_BUDGET;

	const io = { rayO: [0, 0, 0], rayD: [0, 0, 1], hasRay: false, down: false, pressed: false, released: false, open: false, justOpened: false, scroll: 0 };
	let mouseWin: Win | null = null, mouseX = -1, mouseY = -1, mouseT = 0;
	let activeId = "", activeWin: Win | null = null;
	let dragWin: Win | null = null, dragT = 0, dragLX = 0, dragLY = 0;
	let openPopup: string | null = null;
	const openHeaders = new Map<string, boolean>();
	const tabSel = new Map<string, string>();
	const tabCount = new Map<string, number>();
	const tabNext = new Map<string, string>();
	let bar: { id: string; y: number; nx: number; h: number; n: number; contentY: number; pageH: number } | null = null;
	const sliderIds = new Set<string>();
	let scrollDrag: { win: Win; y: number; start: number; on: boolean } | null = null;
	let sbGrab = 0;
	const isDragWidget = (id: string) => sliderIds.has(id) || /##(resize|title|sb|collapse|close|discord)$/.test(id) || id.startsWith("##modal");
	let resizeStart: { scale: number; mx: number; my: number } | null = null;
	let modal: { id: string; win: string; title: string; body: string[]; yes: string; no: string; onYes: () => void } | null = null;
	function confirm(title: string, body: string[], yes: string, onYes: () => void, no: string = "Cancel") {
		const win = cur ? cur.title : MENU_TITLE;
		modal = { id: "##modal:" + title, win, title, body, yes, no, onYes };
		openPopup = modal.id;
	}
	function openUrl(url: string): boolean {
		try { need(asmCore, "UnityEngine.Application").method("OpenURL", 1).invoke(Il2Cpp.string(url)); log("opened " + url); return true; }
		catch (e) { errOnce("OpenURL", e); return false; }
	}
	let measuring = false;
	let fps = 0, lastMs = Date.now();

	function newWin(title: string): Win {
		return {
			title, order: wins.size, hud: false, root: null, rootT: null, canvas: null, canvasT: null, rootOn: false, pattern: null,
			buckets: [], rpool: [], tpool: [], clipOn: false, clipTop: 0, clipBot: 0, scroll: 0, scrollTarget: 0, sbVisible: false,
			P: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], q: [0, 0, 0, 1], poseDirty: true, appliedScale: 0,
			W: style.width, H: 200, hitH: 200, collapsed: false, placed: false, visible: false, wasVisible: false,
			rc: [], tc: [], cy: 0, rowY: 0, rowH: 0, lastX: 0, lastW: 0, sameLine: false, indent: 0,
			popup: null, popupNext: null, grip: { hov: false, held: false },
		};
	}

	function faceAt(w: Win, at: number[], viewer: number[]) {
		const b = basisFacing(sub(at, viewer));
		w.r = b.r; w.u = b.u; w.f = b.f; w.q = quatFromBasis(b.r, b.u, b.f);
	}
	function winCenter(w: Win): number[] {
		return add(add(w.P, mul(w.r, w.W * style.scale / 2)), mul(w.u, -w.H * style.scale / 2));
	}
	class OneEuro {
		private x: number[] | null = null;
		private dx = [0, 0, 0];
		private t = 0;
		constructor(private minCutoff: number, private beta: number, private dCutoff: number = 1) {}
		reset() { this.x = null; }
		filter(v: number[], nowMs: number): number[] {
			const x = this.x;
			if (!x) { this.x = [v[0], v[1], v[2]]; this.t = nowMs; return [v[0], v[1], v[2]]; }
			const dt = (nowMs - this.t) / 1000;
			if (dt <= 0) return [x[0], x[1], x[2]];
			this.t = nowMs;
			const ad = 1 / (1 + 1 / (2 * Math.PI * this.dCutoff * dt)), dx = this.dx;
			for (let i = 0; i < 3; i++) dx[i] += ad * ((v[i] - x[i]) / dt - dx[i]);
			const fc = this.minCutoff + this.beta * Math.sqrt(dx[0] * dx[0] + dx[1] * dx[1] + dx[2] * dx[2]);
			const ax = 1 / (1 + 1 / (2 * Math.PI * fc * dt));
			for (let i = 0; i < 3; i++) x[i] += ax * (v[i] - x[i]);
			return [x[0], x[1], x[2]];
		}
	}
	const wristPosF = new OneEuro(1.0, 8), wristDirF = new OneEuro(0.5, 3);
	const rayPosF = new OneEuro(2.5, 12), rayDirF = new OneEuro(2.5, 12);
	let lateAt = 0;
	const lateActive = () => Date.now() - lateAt < 250;

	const isWrist = (w: Win) => style.wrist && w.order === 0 && !w.hud;
	function anchorWrist(w: Win): boolean {
		if (!leftT) return false;
		const hand = get3(leftT, "get_position");
		const hp = hand ? headPose() : null;
		if (!hand || !hp) return false;
		const head = hp.p;
		const toFace = [head[0] - hand[0], 0, head[2] - hand[2]];
		const away = len(toFace) < 1e-3 ? [0, 0, 1] : mul(norm(toFace), -1);
		const right = norm(cross([0, 1, 0], away));
		const Wm = w.W * style.scale, Hm = w.H * style.scale;
		let center = add(add(hand, mul(right, WRIST_OFFSET[0])), add([0, WRIST_OFFSET[1] + Hm / 2, 0], mul(away, WRIST_OFFSET[2])));
		let facing = norm(sub(center, head));
		if (style.stabilize) {
			const now = Date.now();
			center = wristPosF.filter(center, now);
			facing = norm(wristDirF.filter(facing, now));
		}
		const b = basisFacing(facing);
		w.r = b.r; w.u = b.u; w.f = b.f; w.q = quatFromBasis(b.r, b.u, b.f);
		w.P = add(sub(center, mul(w.r, Wm / 2)), mul(w.u, Hm / 2));
		w.placed = true; w.poseDirty = true;
		return true;
	}
	function place(w: Win): boolean {
		if (isWrist(w)) return anchorWrist(w);
		const hp = headPose();
		if (!hp) return false;
		let fwd = [hp.f[0], 0, hp.f[2]];
		fwd = len(fwd) < 0.2 ? norm(hp.f) : norm(fwd);
		const right = norm(cross([0, 1, 0], fwd));
		const Wm = w.W * style.scale, Hm = w.H * style.scale;
		const center = add(add(hp.p, mul(fwd, SPAWN_DISTANCE + Wm * 0.35)), add(mul(right, w.order * (Wm + 0.05)), [0, -0.08, 0]));
		faceAt(w, center, hp.p);
		w.P = add(sub(center, mul(w.r, Wm / 2)), mul(w.u, Hm / 2));
		w.placed = true; w.poseDirty = true;
		return true;
	}
	function outOfView(w: Win): boolean {
		const hp = headPose();
		if (!hp) return false;
		const d = sub(winCenter(w), hp.p);
		return len(d) > 1.8 || dot(norm(d), norm(hp.f)) < 0.35;
	}

	function project(w: Win, bounded: boolean): { t: number; x: number; y: number } | null {
		const denom = dot(io.rayD, w.f);
		if (denom < 1e-4) return null;
		const t = dot(sub(w.P, io.rayO), w.f) / denom;
		if (t <= 0) return null;
		const rel = sub(add(io.rayO, mul(io.rayD, t)), w.P);
		const x = dot(rel, w.r) / style.scale, y = -dot(rel, w.u) / style.scale;
		if (bounded && (x < 0 || y < 0 || x > w.W || y > w.hitH)) return null;
		return { t, x, y };
	}

	function newFrame(inp: { rayO: number[] | null; rayD: number[] | null; down: boolean; open: boolean; scroll: number }) {
		io.scroll = inp.open ? inp.scroll : 0;
		const now = Date.now();
		const dt = Math.max(1, now - lastMs); lastMs = now;
		fps = fps * 0.9 + (1000 / dt) * 0.1;

		io.justOpened = inp.open && !io.open;
		io.open = inp.open;
		io.hasRay = !!(inp.rayO && inp.rayD);
		if (inp.rayO && inp.rayD) { io.rayO = inp.rayO; io.rayD = norm(inp.rayD); }
		const down = inp.down && io.hasRay && io.open;
		io.pressed = down && !io.down;
		io.released = !down && io.down;
		io.down = down;

		if (!io.open) { activeId = ""; activeWin = null; dragWin = null; openPopup = null; }
		if (io.justOpened) for (const w of wins.values()) if (w.placed && !isWrist(w) && outOfView(w)) place(w);

		if (dragWin && io.down) {
			const hit = add(io.rayO, mul(io.rayD, dragT));
			const hp = headPose();
			if (hp) faceAt(dragWin, hit, hp.p);
			dragWin.P = add(sub(hit, mul(dragWin.r, dragLX * style.scale)), mul(dragWin.u, dragLY * style.scale));
			dragWin.poseDirty = true;
		}

		mouseWin = null; mouseX = mouseY = -1; mouseT = 0;
		if (!io.hasRay || !io.open) return;
		if (activeWin && activeWin.wasVisible) {
			const p = project(activeWin, false);
			if (p) { mouseWin = activeWin; mouseX = p.x; mouseY = p.y; mouseT = p.t; }
			return;
		}
		let best: { t: number; x: number; y: number } | null = null;
		for (const w of wins.values()) {
			if (!w.wasVisible || !w.placed) continue;
			const p = project(w, true);
			if (p && (!best || p.t < best.t)) { best = p; mouseWin = w; }
		}
		if (best) { mouseX = best.x; mouseY = best.y; mouseT = best.t; }
	}

	function R(x: number, y: number, w: number, h: number, c: number[], l: number, rot: number = 0, rad: number = 0,
	           corners: number = ALL_CORNERS, tex: number = TEX_FILL) {
		if (!cur || measuring || w <= 0 || h <= 0) return;
		const win = cur;
		if (win.clipOn && l < L_POPUP) {
			if (rot) { const cy = y + h / 2; if (cy < win.clipTop || cy > win.clipBot) return; }
			else {
				let y0 = y, y1 = y + h;
				if (y1 <= win.clipTop || y0 >= win.clipBot) return;
				if (y0 < win.clipTop) { y0 = win.clipTop; corners &= ~TOP_CORNERS; }
				if (y1 > win.clipBot) { y1 = win.clipBot; corners &= ~BOTTOM_CORNERS; }
				y = y0; h = y1 - y0;
				if (h < 0.5) return;
			}
		}
		win.rc.push({ x, y, w, h, c, l, rot, rad, corners, tex });
	}
	function RR(x: number, y: number, w: number, h: number, c: number[], l: number, k: number = 1, corners: number = ALL_CORNERS) {
		R(x, y, w, h, c, l, 0, style.rounding * k, corners);
	}
	function T(x: number, y: number, w: number, h: number, s: string, c: number[], a: number, l: number, fs?: number) {
		if (!cur || measuring || !s) return;
		const win = cur;
		if (win.clipOn && l < L_POPUP) {
			const vis = (Math.min(y + h, win.clipBot) - Math.max(y, win.clipTop)) / h;
			if (vis <= 0.45) return;
			if (vis < 1) c = fade(c, (vis - 0.45) / 0.55);
		}
		win.tc.push({ x, y, w, h, s, c, a, l, fs });
	}
	function textW(s: string, fs: number = style.fontSize): number {
		let w = 0;
		for (const ch of s) {
			w += " il.,:;'|!".includes(ch) ? 0.3 : "mwMW@".includes(ch) ? 0.85
			   : ch >= "A" && ch <= "Z" ? 0.66 : ch >= "0" && ch <= "9" ? 0.56 : 0.52;
		}
		return Math.ceil(w * fs);
	}
	function labelId(label: string): [string, string] {
		const k = label.indexOf("###");
		if (k >= 0) return [label.slice(0, k), (cur ? cur.title : "") + "/" + label.slice(k + 3)];
		const i = label.indexOf("##");
		return [i >= 0 ? label.slice(0, i) : label, (cur ? cur.title : "") + "/" + label];
	}
	function fullW(): number { return cur ? cur.W - style.pad * 2 - cur.indent - (cur.clipOn && cur.sbVisible ? 14 : 0) : 0; }
	function item(w: number, h: number, gap: number = style.spacingY): [number, number] {
		const win = cur!;
		let x: number, y: number;
		if (win.sameLine) {
			x = win.lastX + win.lastW + style.spacingX; y = win.rowY;
			win.rowH = Math.max(win.rowH, h); win.sameLine = false;
		} else {
			x = style.pad + win.indent; y = win.cy;
			win.rowY = y; win.rowH = h;
		}
		win.cy = win.rowY + win.rowH + gap;
		win.lastX = x; win.lastW = w;
		return [x, win.clipOn ? y - Math.round(win.scroll) : y];
	}
	function inRect(px: number, py: number, r: Rect | null): boolean {
		return !!r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
	}
	function underPopup(id: string): boolean {
		const win = cur!;
		return !!(win.popup && openPopup && !id.startsWith(openPopup) && inRect(mouseX, mouseY, win.popup));
	}
	function behavior(id: string, x: number, y: number, w: number, h: number) {
		if (measuring) return { hov: false, held: false, clicked: false };
		const win = cur!;
		const clipped = win.clipOn && !(openPopup && id.startsWith(openPopup)) && (mouseY < win.clipTop || mouseY >= win.clipBot);
		const hov = mouseWin === win && !clipped && !underPopup(id) && (activeId === "" || activeId === id) && inRect(mouseX, mouseY, { x, y, w, h });
		if (hov && io.pressed && activeId === "") { activeId = id; activeWin = win; }
		const held = activeId === id && io.down;
		const clicked = activeId === id && io.released && hov;
		return { hov, held, clicked };
	}

	function row(id: string, label: string, hitWholeRow: boolean) {
		const fw = fullW(), h = style.rowH;
		const [x, y] = item(fw, h, style.rowGap);
		const b = hitWholeRow ? behavior(id, x, y, fw, h) : { hov: false, held: false, clicked: false };
		const lit = b.hov || (mouseWin === cur && !underPopup(id) && activeId === "" && inRect(mouseX, mouseY, { x, y, w: fw, h }));
		RR(x, y, fw, h, lit ? C.RowHover : C.RowBg, L_ROW);
		const lw = Math.floor(fw * style.labelFrac);
		T(x + 12, y, lw - 12, h, label, C.Text, ALIGN_LEFT, L_FRAME);
		return { x, y, w: fw, h, cx: x + lw, cw: fw - lw - 10, b };
	}
	function line(ax: number, ay: number, bx: number, by: number, t: number, c: number[], l: number) {
		const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
		R((ax + bx) / 2 - (L + t) / 2, (ay + by) / 2 - t / 2, L + t, t, c, l, Math.atan2(dy, dx) * 180 / Math.PI, t / 2);
	}
	function tickMark(x: number, y: number, s: number, c: number[]) {
		const t = Math.max(2.5, s * 0.14);
		line(x + s * 0.2, y + s * 0.52, x + s * 0.42, y + s * 0.74, t, c, L_FILL);
		line(x + s * 0.42, y + s * 0.74, x + s * 0.82, y + s * 0.26, t, c, L_FILL);
	}
	function measure(fn: () => void): number {
		const savedCur = cur, savedBar = bar;
		const m = newWin("__measure");
		m.W = savedCur ? savedCur.W : style.width; m.indent = savedCur ? savedCur.indent : 0;
		cur = m; bar = null; measuring = true;
		try { fn(); } catch {}
		measuring = false; cur = savedCur; bar = savedBar;
		return m.cy;
	}
	function setMenuScale(sc: number) {
		style.scale = Math.min(UI_SCALE * 3, Math.max(UI_SCALE * 0.4, sc));
		setSize.v = Math.round(style.scale / UI_SCALE * 100);
	}

	function begin(title: string, open?: { v: boolean }): boolean {
		if (open && !open.v) return false;
		let w = wins.get(title);
		if (!w) { w = newWin(title); wins.set(title, w); }
		cur = w;
		w.visible = true; w.W = style.width;
		w.rc.length = 0; w.tc.length = 0;
		if (!w.placed) place(w);

		const th = style.titleH;
		const arrow = behavior(title + "/##collapse", 0, 0, th, th);
		if (arrow.clicked) w.collapsed = !w.collapsed;
		let closeW = 0;
		if (open) {
			closeW = th;
			const cb = behavior(title + "/##close", w.W - th, 0, th, th);
			if (cb.hov) RR(w.W - th + 4, 4, th - 8, th - 8, cb.held ? C.ButtonActive : C.ButtonHovered, L_FILL);
			T(w.W - th, 0, th, th, "X", C.Text, ALIGN_CENTER, L_FRAME);
			if (cb.clicked) open.v = false;
		}
		const titleW = textW(title);
		let discordW = 0;
		if (w.order === 0 && DISCORD_URL) {
			discordW = textW("Discord") + 22;
			const dx = th + titleW + 12, dh = th - 8;
			const db = behavior(title + "/##discord", dx, 4, discordW, dh);
			RR(dx, 4, discordW, dh, db.hov || db.held ? C.DiscordHovered : C.Discord, L_FILL);
			T(dx, 4, discordW, dh, "Discord", C.Text, ALIGN_CENTER, L_FRAME);
			if (db.clicked) {
				confirm("Open Discord?", ["This opens " + DISCORD_URL.replace("https://", ""), "in your browser. The game will go to the background."],
					"Open", () => {
						if (openUrl(DISCORD_URL)) notify("Opening Discord in your browser");
						else notify("Couldn't open a browser here - " + DISCORD_URL.replace("https://", ""), 10);
					});
			}
			discordW += 12;
		}
		const tbx = th + titleW + 12 + discordW;
		const tb = behavior(title + "/##title", tbx, 0, w.W - tbx - closeW, th);
		if (tb.hov && io.pressed && activeId === title + "/##title" && !isWrist(w)) {
			dragWin = w; dragT = mouseT; dragLX = mouseX; dragLY = mouseY;
		}
		const focused = mouseWin === w || dragWin === w;
		RR(0, 0, w.W, th, focused ? C.TitleBgActive : C.TitleBg, L_FRAME, 2, w.collapsed ? ALL_CORNERS : TOP_CORNERS);
		if (arrow.hov) RR(4, 4, th - 8, th - 8, C.ButtonHovered, L_FILL);
		T(0, 0, th, th, w.collapsed ? "\u25BA" : "\u25BC", C.Text, ALIGN_CENTER, L_FRAME);
		T(th, 0, titleW + 8, th, title, C.Text, ALIGN_LEFT, L_FRAME);
		if (MENU_VERSION) T(w.W - closeW - 90, 0, 80, th, MENU_VERSION, C.TextDisabled, ALIGN_RIGHT, L_FRAME);

		w.grip = { hov: false, held: false };
		if (!w.collapsed) {
			const gs = 22, gid = title + "/##resize";
			const gb = behavior(gid, w.W - gs, w.H - gs, gs, gs);
			if (gb.hov && io.pressed && activeId === gid) resizeStart = { scale: style.scale, mx: mouseX * style.scale, my: mouseY * style.scale };
			if (gb.held && resizeStart && mouseWin === w) {
				const mx = mouseX * style.scale, my = mouseY * style.scale;
				const d0 = resizeStart.mx * resizeStart.mx + resizeStart.my * resizeStart.my;
				if (d0 > 1e-6) setMenuScale(resizeStart.scale * (mx * resizeStart.mx + my * resizeStart.my) / d0);
			}
			w.grip = { hov: gb.hov, held: gb.held };
		}

		w.cy = th + style.pad; w.rowY = w.cy; w.rowH = 0; w.sameLine = false; w.indent = 0; w.lastX = 0; w.lastW = 0;
		return !w.collapsed;
	}

	function end() {
		const w = cur;
		if (!w) return;
		w.H = w.collapsed ? style.titleH : Math.max(style.titleH + style.pad * 2, w.cy - style.spacingY + style.pad);
		if (modal && openPopup !== modal.id) modal = null;
		if (modal && modal.win === w.title) drawModal(w);
		w.popup = w.popupNext; w.popupNext = null;
		w.hitH = w.popup ? Math.max(w.H, w.popup.y + w.popup.h) : w.H;
		const wr = winRadius();
		R(0, 0, w.W, w.H, fade(C.WindowBg, style.opacity), L_BG, 0, wr);
		R(0, 0, w.W, w.H, C.Border, L_FILL, 0, wr, ALL_CORNERS, TEX_RING);
		if (!w.collapsed) {
			const gc = w.grip.held ? C.GripActive : w.grip.hov ? C.GripHovered : C.Grip;
			for (let k = 1; k <= 3; k++) line(w.W - 4 - k * 6, w.H - 4, w.W - 4, w.H - 4 - k * 6, 2.5, gc, L_FILL);
		}
		cur = null;
	}

	function drawModal(w: Win) {
		const m = modal!;
		w.popupNext = { x: 0, y: 0, w: w.W, h: w.H };
		R(0, 0, w.W, w.H, C.ModalDim, L_POPUP, 0, winRadius());
		const lh = style.fontSize + 8, bw = Math.min(520, w.W - 80);
		const bh = 16 + lh + 8 + m.body.length * lh + 14 + style.frameH + 16;
		const bx = (w.W - bw) / 2, by = Math.max(style.titleH + 8, (w.H - bh) / 2);
		RR(bx, by, bw, bh, C.PopupBg, L_POPUPROW, 1.6);
		R(bx, by, bw, bh, C.Border, L_MODAL, 0, style.rounding * 1.6, ALL_CORNERS, TEX_RING);
		let y = by + 16;
		T(bx + 18, y, bw - 36, lh, m.title, C.Accent, ALIGN_LEFT, L_MODAL, style.fontSize + 2); y += lh + 8;
		for (const line of m.body) { T(bx + 18, y, bw - 36, lh, line, C.Text, ALIGN_LEFT, L_MODAL); y += lh; }
		y += 14;
		const btnW = 120, gap = 10;
		const yesX = bx + bw - 18 - btnW, noX = yesX - gap - btnW;
		const nb = behavior(m.id + "/no", noX, y, btnW, style.frameH), yb = behavior(m.id + "/yes", yesX, y, btnW, style.frameH);
		RR(noX, y, btnW, style.frameH, nb.held ? C.FrameBgActive : nb.hov ? C.FrameBgHovered : C.FrameBg, L_MODAL);
		RR(yesX, y, btnW, style.frameH, yb.held ? C.ButtonActive : yb.hov ? C.ButtonHovered : C.Button, L_MODAL);
		T(noX, y, btnW, style.frameH, m.no, C.Text, ALIGN_CENTER, L_MODAL);
		T(yesX, y, btnW, style.frameH, m.yes, C.Text, ALIGN_CENTER, L_MODAL);
		if (nb.clicked) { modal = null; openPopup = null; }
		if (yb.clicked) { const f = m.onYes; modal = null; openPopup = null; try { f(); } catch (e) { errOnce("confirm", e); } }
	}

	function text(s: string, c: number[] = C.Text) {
		const h = style.fontSize + 8;
		const [x, y] = item(textW(s), h);
		T(x + (style.rows ? 12 : 0), y, Math.max(textW(s), fullW()), h, s, c, ALIGN_LEFT, L_FRAME);
	}

	function button(label: string, width?: number): boolean {
		const [disp, id] = labelId(label);
		const bw = width ?? textW(disp) + style.framePadX * 2;
		let x: number, y: number, bh: number;
		if (style.rows) {
			const joined = cur!.sameLine;
			[x, y] = item(bw, style.rowH, style.rowGap);
			if (!joined) RR(x, y, fullW(), style.rowH, C.RowBg, L_ROW);
			bh = style.frameH;
			y += (style.rowH - bh) / 2;
			if (!joined) x += 6;
		} else {
			bh = style.frameH;
			[x, y] = item(bw, bh);
		}
		const b = behavior(id, x, y, bw, bh);
		RR(x, y, bw, bh, b.held ? C.ButtonActive : b.hov ? C.ButtonHovered : C.Button, L_FRAME);
		T(x, y, bw, bh, disp, C.Text, ALIGN_CENTER, L_FRAME);
		return b.clicked;
	}

	function checkbox(label: string, r: { v: boolean }, desc?: string): boolean {
		const [disp, id] = labelId(label);
		if (style.rows) {
			const rw = row(id, disp, true);
			if (rw.b.clicked) r.v = !r.v;
			const bs = style.frameH - 4, bx = rw.cx, by = rw.y + (rw.h - bs) / 2;
			RR(bx, by, bs, bs, rw.b.held ? C.FrameBgActive : rw.b.hov ? C.FrameBgHovered : C.FrameBg, L_FRAME, 0.7);
			if (r.v) tickMark(bx, by, bs, C.Check);
			if (desc) T(bx + bs + 10, rw.y, rw.cw - bs - 10, rw.h, desc, C.TextDisabled, ALIGN_LEFT, L_FRAME);
			return rw.b.clicked;
		}
		const sz = style.frameH, lw = textW(disp), gap = style.spacingX;
		const [x, y] = item(sz + gap + lw, sz);
		const b = behavior(id, x, y, sz + gap + lw, sz);
		if (b.clicked) r.v = !r.v;
		RR(x, y, sz, sz, b.held ? C.FrameBgActive : b.hov ? C.FrameBgHovered : C.FrameBg, L_FRAME, 0.7);
		if (r.v) tickMark(x, y, sz, C.Check);
		T(x + sz + gap, y, lw, sz, disp, C.Text, ALIGN_LEFT, L_FRAME);
		return b.clicked;
	}

	function slider(label: string, r: { v: number }, min: number, max: number, isInt: boolean, decimals: number): boolean {
		const [disp, id] = labelId(label);
		const fmt = (v: number) => isInt ? String(Math.round(v)) : v.toFixed(decimals);
		let fx: number, fy: number, fw: number, fh: number, hy: number, hh: number;
		if (style.rows) {
			const rw = row(id, disp, false);
			fx = rw.cx; fw = rw.cw; fh = style.frameH - 4; fy = rw.y + (rw.h - fh) / 2;
			hy = rw.y; hh = rw.h;
		} else {
			fw = Math.max(80, Math.floor(fullW() * 0.62)); fh = style.frameH;
			[fx, fy] = item(fw + style.spacingX + textW(disp), fh);
			hy = fy; hh = fh;
			T(fx + fw + style.spacingX, fy, textW(disp), fh, disp, C.Text, ALIGN_LEFT, L_FRAME);
		}
		sliderIds.add(id);
		const b = behavior(id, fx, hy, fw, hh);
		let changed = false;
		if (b.held && mouseWin === cur) {
			let v = min + clamp01((mouseX - fx) / fw) * (max - min);
			if (isInt) v = Math.round(v);
			if (v !== r.v) { r.v = v; changed = true; }
		}
		const f = clamp01((r.v - min) / (max - min || 1));
		RR(fx, fy, fw, fh, b.held ? C.FrameBgActive : b.hov ? C.FrameBgHovered : C.FrameBg, L_FRAME);
		RR(fx, fy, fw * f, fh, b.held ? C.SliderFillActive : C.SliderFill, L_FILL);
		T(fx, fy, fw, fh, fmt(r.v) + (style.rows ? " / " + fmt(max) : ""), C.Text, ALIGN_CENTER, L_FRAME);
		return changed;
	}
	const sliderFloat = (label: string, r: { v: number }, min: number, max: number, decimals: number = 2) => slider(label, r, min, max, false, decimals);
	const sliderInt = (label: string, r: { v: number }, min: number, max: number) => slider(label, r, min, max, true, 0);

	function combo(label: string, r: { v: number }, items: string[]): boolean {
		const [disp, id] = labelId(label);
		const win = cur!;
		let fx: number, fy: number, fw: number, fh: number, b: { hov: boolean; held: boolean; clicked: boolean }, popY: number;
		if (style.rows) {
			const rw = row(id, disp, true);
			fx = rw.cx; fw = rw.cw; fh = style.frameH - 4; fy = rw.y + (rw.h - fh) / 2; b = rw.b; popY = rw.y + rw.h;
		} else {
			fw = Math.max(80, Math.floor(fullW() * 0.62)); fh = style.frameH;
			[fx, fy] = item(fw + style.spacingX + textW(disp), fh);
			b = behavior(id, fx, fy, fw, fh); popY = fy + fh + 2;
			T(fx + fw + style.spacingX, fy, textW(disp), fh, disp, C.Text, ALIGN_LEFT, L_FRAME);
		}
		if (b.clicked) openPopup = openPopup === id ? null : id;
		const isOpen = openPopup === id;
		RR(fx, fy, fw, fh, isOpen || b.held ? C.FrameBgActive : b.hov ? C.FrameBgHovered : C.FrameBg, L_FRAME);
		RR(fx + fw - fh, fy, fh, fh, b.hov || isOpen ? C.ButtonHovered : C.Button, L_FILL);
		T(fx + 8, fy, fw - fh - 8, fh, items[r.v] ?? "", C.Text, ALIGN_LEFT, L_FRAME);
		T(fx + fw - fh, fy, fh, fh, "\u25BC", C.Text, ALIGN_CENTER, L_FRAME);

		let changed = false;
		if (isOpen) {
			const rowH = style.frameH;
			const SEARCH_MIN = 8, MAX_ROWS = 8;
			const cs = comboState(id);
			const showSearch = items.length > SEARCH_MIN;
			const q = cs.filter.trim().toLowerCase();
			const filtered: number[] = [];
			for (let i = 0; i < items.length; i++) if (!q || items[i].toLowerCase().indexOf(q) >= 0) filtered.push(i);

			const searchH = showSearch ? rowH + 4 : 0;
			const visRows = Math.min(MAX_ROWS, Math.max(1, filtered.length));
			const listH = visRows * rowH;
			const pr: Rect = { x: fx, y: popY + 2, w: fw, h: searchH + listH + 8 };
			if (io.pressed && !b.hov && (mouseWin !== win || !inRect(mouseX, mouseY, win.popup))) { openPopup = null; }
			if (openPopup === id) {
				win.popupNext = pr;
				RR(pr.x, pr.y, pr.w, pr.h, C.PopupBg, L_POPUP);

				let listY = pr.y + 4;
				if (showSearch) {
					RR(pr.x + 4, listY, pr.w - 8, rowH, C.FrameBg, L_POPUPROW);
					const shown = cs.filter.length ? cs.filter : "type to search... (thumbstick scrolls)";
					T(pr.x + 12, listY, pr.w - 16, rowH, shown, cs.filter.length ? C.Text : C.TextDisabled, ALIGN_LEFT, L_POPUPROW);
					const sb = behavior(id + "/search", pr.x + 4, listY, pr.w - 8, rowH);
					if (sb.clicked && cs.filter.length) { cs.filter = ""; cs.scroll = 0; }
					listY += searchH;
				}

				const maxScroll = Math.max(0, filtered.length - visRows);
				if (Math.abs(io.scroll) > 0.01) { cs.scroll += io.scroll > 0 ? 1 : -1; io.scroll = 0; }
				cs.scroll = Math.max(0, Math.min(maxScroll, cs.scroll));

				for (let vr = 0; vr < visRows; vr++) {
					const fi = vr + cs.scroll;
					if (fi >= filtered.length) break;
					const i = filtered[fi];
					const iy = listY + vr * rowH;
					const ib = behavior(id + "/" + i, pr.x + 4, iy, pr.w - 8, rowH);
					if (ib.hov || i === r.v) RR(pr.x + 4, iy, pr.w - 8, rowH, ib.hov ? C.HeaderHovered : C.Header, L_POPUPROW);
					T(pr.x + 12, iy, pr.w - 16, rowH, items[i], C.Text, ALIGN_LEFT, L_POPUPROW);
					if (ib.clicked) { r.v = i; changed = true; openPopup = null; cs.filter = ""; cs.scroll = 0; }
				}
				if (maxScroll > 0) {
					const trackH = listH, thumbH = Math.max(12, trackH * visRows / filtered.length);
					const ty = listY + (trackH - thumbH) * (cs.scroll / maxScroll);
					RR(pr.x + pr.w - 6, listY, 3, trackH, C.FrameBg, L_POPUPROW);
					RR(pr.x + pr.w - 6, ty, 3, thumbH, C.TextDisabled, L_POPUPROW);
				}
			}
		}
		return changed;
	}
	const comboStates: { [id: string]: { filter: string; scroll: number } } = {};
	function comboState(id: string): { filter: string; scroll: number } {
		return comboStates[id] ?? (comboStates[id] = { filter: "", scroll: 0 });
	}
	(globalThis as any).comboSearch = (labelPart: string, text: string) => {
		let hit = 0;
		for (const k of Object.keys(comboStates)) if (k.toLowerCase().indexOf(labelPart.toLowerCase()) >= 0) { comboStates[k].filter = text; comboStates[k].scroll = 0; hit++; }
		return hit ? "filtered " + hit + " combo(s) to \"" + text + "\"" : "no open combo matching \"" + labelPart + "\" (open the dropdown first)";
	};

	function collapsingHeader(label: string, defaultOpen: boolean = false): boolean {
		const [disp, id] = labelId(label);
		if (!openHeaders.has(id)) openHeaders.set(id, defaultOpen);
		const fw = fullW(), fh = style.rows ? style.rowH : style.frameH;
		const [x, y] = item(fw, fh, style.rows ? style.rowGap : style.spacingY);
		const b = behavior(id, x, y, fw, fh);
		if (b.clicked) openHeaders.set(id, !openHeaders.get(id));
		const isOpen = !!openHeaders.get(id);
		RR(x, y, fw, fh, b.held ? C.HeaderActive : b.hov ? C.HeaderHovered : C.Header, L_FRAME);
		T(x, y, fh, fh, isOpen ? "\u25BC" : "\u25BA", C.Text, ALIGN_CENTER, L_FRAME);
		T(x + fh, y, fw - fh, fh, disp, C.Text, ALIGN_LEFT, L_FRAME);
		return isOpen;
	}
	function separator() { const [x, y] = item(fullW(), 2); R(x, y, fullW(), 2, C.Separator, L_FRAME, 0, 1); }
	function spacing() { item(0, style.spacingY); }
	function sameLine() { if (cur) cur.sameLine = true; }
	function indent(px: number = 16) { if (cur) cur.indent += px; }
	function unindent(px: number = 16) { if (cur) cur.indent = Math.max(0, cur.indent - px); }
	function progressBar(frac: number, overlay?: string) {
		const fw = fullW(), fh = style.frameH;
		const [x, y] = item(fw, fh);
		RR(x, y, fw, fh, C.FrameBg, L_FRAME);
		RR(x, y, fw * clamp01(frac), fh, C.PlotHistogram, L_FILL);
		T(x, y, fw, fh, overlay ?? Math.round(clamp01(frac) * 100) + "%", C.Text, ALIGN_CENTER, L_FRAME);
	}

	function beginTabBar(id: string): boolean {
		const h = style.rows ? style.frameH + 4 : style.frameH;
		const [, y] = item(fullW(), h, style.spacingY + 2);
		const win = cur!;
		bar = { id: win.title + "/" + id, y, nx: style.pad + win.indent, h, n: 0, contentY: win.cy, pageH: Infinity };
		const next = tabNext.get(bar.id);
		if (next !== undefined) { tabSel.set(bar.id, next); tabNext.delete(bar.id); win.scroll = win.scrollTarget = 0; }
		if (!measuring && style.pageMode !== 2) {
			bar.pageH = style.pageMode === 0 ? style.pageH : measure(settings);
			win.clipOn = true; win.clipTop = bar.contentY; win.clipBot = bar.contentY + bar.pageH;
			win.scroll += (win.scrollTarget - win.scroll) * 0.35;
			if (Math.abs(win.scrollTarget - win.scroll) < 0.5) win.scroll = win.scrollTarget;
		}
		return true;
	}
	function tabItem(label: string): boolean {
		if (!bar) return false;
		const [disp] = labelId(label);
		const tid = bar.id + "/" + label;
		if (!tabSel.has(bar.id)) tabSel.set(bar.id, tid);
		const n = tabCount.get(bar.id) ?? 0, gap = 3;
		const tw = style.tabsFill && n > 0 ? (fullW() - gap * (n - 1)) / n : textW(disp) + style.framePadX * 2;
		const x = bar.nx;
		bar.nx += tw + gap; bar.n++;
		const win = cur!, clip = win.clipOn;
		win.clipOn = false;
		const b = behavior(tid, x, bar.y, tw, bar.h);
		if (b.clicked) tabNext.set(bar.id, tid);
		const sel = tabSel.get(bar.id) === tid;
		RR(x, bar.y, tw, bar.h, sel ? C.TabActive : b.hov ? C.TabHovered : C.Tab, L_FRAME);
		T(x, bar.y, tw, bar.h, disp, sel ? C.TextOnActive : C.Text, ALIGN_CENTER, L_FRAME);
		win.clipOn = clip;
		return sel;
	}
	function endTabBar() {
		const win = cur;
		if (bar && win && !measuring) {
			tabCount.set(bar.id, bar.n);
			if (win.clipOn) {
				const used = win.cy - bar.contentY, pageH = bar.pageH, maxScroll = Math.max(0, used - pageH);
				if (io.scroll && (mouseWin === win || (!mouseWin && win.order === 0))) win.scrollTarget += io.scroll;
				if (io.pressed && mouseWin === win && mouseY >= win.clipTop && mouseY < win.clipBot)
					scrollDrag = { win, y: mouseY, start: win.scrollTarget, on: false };
				if (scrollDrag && scrollDrag.win === win) {
					if (!io.down) scrollDrag = null;
					else if (mouseWin === win) {
						const dy = mouseY - scrollDrag.y;
						if (!scrollDrag.on && maxScroll > 0 && Math.abs(dy) > 14 && !isDragWidget(activeId)) {
							scrollDrag.on = true; activeId = "##scrolldrag"; activeWin = win;
						}
						if (scrollDrag.on) win.scrollTarget = win.scroll = scrollDrag.start - dy;
					}
				}
				win.clipOn = false;
				if (maxScroll > 0) {
					const trackH = pageH - 14, tx = win.W - style.pad - 8, thumbH = Math.max(28, trackH * pageH / used);
					const sid = win.title + "/##sb";
					let ty = win.clipTop + (trackH - thumbH) * (win.scroll / maxScroll);
					const sb = behavior(sid, tx - 6, ty, 20, thumbH);
					if (sb.hov && io.pressed && activeId === sid) sbGrab = mouseY - ty;
					if (sb.held && mouseWin === win) {
						win.scrollTarget = win.scroll = (mouseY - sbGrab - win.clipTop) / (trackH - thumbH) * maxScroll;
					}
					win.scrollTarget = Math.max(0, Math.min(maxScroll, win.scrollTarget));
					win.scroll = Math.max(0, Math.min(maxScroll, win.scroll));
					ty = win.clipTop + (trackH - thumbH) * (win.scroll / maxScroll);
					R(tx, win.clipTop, 6, trackH, C.FrameBg, L_FRAME, 0, 3);
					R(tx, ty, 6, thumbH, sb.held ? C.SliderFillActive : sb.hov ? C.SliderGrab : C.SliderFill, L_FILL, 0, 3);
				} else { win.scrollTarget = win.scroll = 0; }
				win.sbVisible = maxScroll > 0;
				win.cy = bar.contentY + pageH; win.rowY = win.cy; win.rowH = 0; win.sameLine = false;
			}
			R(style.pad, bar.y + bar.h + 1, fullW(), 3, C.TabActive, L_FRAME, 0, 1.5);
		}
		bar = null;
	}

	const hudWin = newWin("__hud");
	hudWin.hud = true; hudWin.W = 700;
	let hudP: number[] | null = null, hudF = [0, 0, 1], hudY = 0;
	const notes: { s: string; until: number }[] = [];
	const t0 = Date.now();
	const two = (n: number) => (n < 10 ? "0" : "") + n;
	const hms = (sec: number) => two(Math.floor(sec / 3600)) + ":" + two(Math.floor(sec / 60) % 60) + ":" + two(Math.floor(sec) % 60);
	let fpsShown = 0, fpsAt = 0, batAt = 0, hudContentAt = 0;
	const hud = {
		app: "", fps: 0, battery: -1,
		GOOD: "#55ff66", WARN: "#ffd84a", BAD: "#ff5566",
		col: (s: string, hex: string) => "<color=" + hex + ">" + s + "</color>",
		session: () => hms((Date.now() - t0) / 1000),
		clock: () => { const d = new Date(); return two(d.getHours()) + ":" + two(d.getMinutes()) + ":" + two(d.getSeconds()); },
		line: (s: string, c: number[] = [1, 1, 1, 1], size: number = HUD_FONT) => { T(0, hudY, hudWin.W, size + 8, s, c, ALIGN_LEFT, L_FRAME, size); hudY += size + 8; },
		gap: (px: number = 8) => { hudY += px; },
	};
	function notify(s: string, secs: number = 4) {
		notes.push({ s, until: Date.now() + secs * 1000 });
		while (notes.length > 5) notes.shift();
		hudContentAt = 0;
	}

	function updateHud(): boolean {
		const now = Date.now();
		while (notes.length && notes[0].until < now) notes.shift();
		const show = setHud.v || notes.length > 0;
		const content = now - hudContentAt >= 100 || (show !== !!hudWin.shown);
		if (!show) return content;
		const t = headT();
		if (!t) return content;
		const p = get3(t, "get_position"), f = get3(t, "get_forward"), u = get3(t, "get_up");
		if (!p || !f || !u) return content;
		const right = norm(cross(u, f));
		const target = add(add(p, mul(f, HUD_OFFSET[2])), add(mul(right, HUD_OFFSET[0]), mul(u, HUD_OFFSET[1])));
		hudP = hudP ? add(hudP, mul(sub(target, hudP), 0.25)) : target;
		hudF = norm(add(hudF, mul(sub(f, hudF), 0.25)));
		faceAt(hudWin, hudP, sub(hudP, hudF));
		hudWin.P = hudP; hudWin.poseDirty = true; hudWin.placed = true; hudWin.visible = true;
		if (!content) return false;
		hudContentAt = now;

		if (now - fpsAt > 500) { fpsAt = now; fpsShown = fps; }
		if (batteryM && now - batAt > 10000) { batAt = now; try { hud.battery = batteryM.invoke() as number; } catch { hud.battery = -1; } }
		hud.app = appId; hud.fps = fpsShown;

		cur = hudWin; hudWin.rc.length = 0; hudWin.tc.length = 0; hudY = 0;
		if (setHud.v) { try { drawHud(hud); } catch (e) { errOnce("drawHud", e); } }
		if (notes.length) {
			hud.gap(10);
			for (const n of notes) hud.line("\u25B8 " + n.s, C.Accent, HUD_FONT - 2);
		}
		cur = null;
		return true;
	}

	interface Plugin {
		name: string; file: string; builtin: boolean; status: string; logs: string[];
		draw: ((ui: any) => void) | null; frame: (() => void) | null; fails: number;
		enabled?: boolean; code?: string; toggle?: { v: boolean };
		props?: PropDef[]; propRefs?: { [key: string]: any }; propBag?: any;
		attaches?: any[];
		replaced?: any[];
		impls?: { method: any; addr: any }[];
		timers?: { kind: "t" | "i"; id: any }[];
		cleanup?: (() => void)[];
	}

	let hookOwner: Plugin | null = null;
	function withOwner<T>(pl: Plugin | null, fn: () => T): T {
		const prev = hookOwner; hookOwner = pl;
		try { return fn(); } finally { hookOwner = prev; }
	}
	let attachOK = false, replaceOK = false;
	try {
		const realAttach = Interceptor.attach.bind(Interceptor);
		const w = function (target: any, cb: any, data?: any) {
			const l = realAttach(target, cb, data);
			if (hookOwner && hookOwner.attaches) hookOwner.attaches.push(l);
			return l;
		};
		(Interceptor as any).attach = w;
		attachOK = (Interceptor as any).attach === w;
	} catch (e) {  }
	try {
		const realReplace = Interceptor.replace.bind(Interceptor);
		const w = function (target: any, rep: any, data?: any) {
			const r = (realReplace as any)(target, rep, data);
			if (hookOwner && hookOwner.replaced) hookOwner.replaced.push(target);
			return r;
		};
		(Interceptor as any).replace = w;
		replaceOK = (Interceptor as any).replace === w;
	} catch (e) {  }
	let implHookOK = false;
	try {
		let proto = (Il2Cpp as any).Method && (Il2Cpp as any).Method.prototype, desc: any = null;
		while (proto && !(desc = Object.getOwnPropertyDescriptor(proto, "implementation"))) proto = Object.getPrototypeOf(proto);
		if (desc && desc.set && desc.configurable !== false) {
			const origSet = desc.set;
			Object.defineProperty(proto, "implementation", {
				configurable: true, enumerable: desc.enumerable, get: desc.get,
				set(this: any, fn: any) {
					if (hookOwner && hookOwner.impls) {
						let addr: any = null;
						try { addr = this.virtualAddress; } catch {}
						hookOwner.impls.push({ method: this, addr });
					}
					origSet.call(this, fn);
				},
			});
			implHookOK = true;
		}
	} catch (e) { log("plugins: can't wrap method.implementation (" + e + ")"); }
	if (!attachOK || !replaceOK) log("plugins: this Frida won't let me track Interceptor hooks - a plugin that uses Interceptor.attach/replace directly will keep those hooks after you switch it off (restart frida to clear them). method.implementation hooks still untrack fine.");
	log("plugins: hook tracking - Interceptor.attach " + (attachOK ? "yes" : "NO") + ", Interceptor.replace " + (replaceOK ? "yes" : "NO") +
		", method.implementation " + (implHookOK ? "yes" : "NO"));
	const pluginList: Plugin[] = [];
	let pluginDir = "", pluginsScanned = false, pluginScanPending = false;

	function libc(name: string, ret: string, args: string[]): any {
		const p = Module.findGlobalExportByName(name);
		return p ? new NativeFunction(p, ret as any, args as any) : null;
	}
	const c_opendir = libc("opendir", "pointer", ["pointer"]), c_readdir = libc("readdir", "pointer", ["pointer"]);
	const c_closedir = libc("closedir", "int", ["pointer"]), c_mkdir = libc("mkdir", "int", ["pointer", "int"]);
	function listJs(dir: string): string[] | null {
		if (!c_opendir || !c_readdir) return null;
		const d = c_opendir(Memory.allocUtf8String(dir));
		if (d.isNull()) return null;
		const out: string[] = [];
		try {
			for (let i = 0; i < 500; i++) {
				const ent = c_readdir(d);
				if (ent.isNull()) break;
				const type = ent.add(18).readU8(), name = ent.add(19).readUtf8String() ?? "";
				if ((type === 8 || type === 0) && /\.js$/i.test(name)) out.push(name);
			}
		} finally { if (c_closedir) c_closedir(d); }
		return out.sort();
	}
	const EXAMPLE_PLUGIN = [
		"// example_plugin.js - every .js file in this folder becomes a plugin in the Plugins tab.",
		"//",
		"// EASIEST WAY - declare your settings with props() and the menu draws the controls for you:",
		"//   type \"bool\"   -> checkbox      type \"float\" -> slider     type \"int\"    -> int slider",
		"//   type \"select\" -> dropdown      type \"text\"  -> text field  type \"button\" -> button",
		"//   type \"label\"  -> a line of text",
		"var p = props([",
		"    { type: \"bool\",   key: \"enabled\", label: \"Enabled\", default: false, desc: \"master switch\" },",
		"    { type: \"float\",  key: \"speed\",   label: \"Speed\",   min: 1, max: 20, default: 5, decimals: 1 },",
		"    { type: \"int\",    key: \"count\",   label: \"Count\",   min: 1, max: 30, default: 10 },",
		"    { type: \"select\", key: \"mode\",    label: \"Mode\",    options: [\"Normal\", \"Fast\", \"Insane\"], default: \"Normal\" },",
		"    { type: \"text\",   key: \"itemId\",  label: \"Item id\", default: \"Weapon_0100\" },",
		"    { type: \"button\", label: \"Do The Thing\", onClick: function () {",
		"        // read any setting as p.<key>:",
		"        notify(\"speed=\" + p.speed + \" mode=\" + p.mode + \" enabled=\" + p.enabled);",
		"    } },",
		"]);",
		"",
		"// read your settings anywhere with p.speed, p.mode, p.enabled, p.count, p.itemId ...",
		"onFrame(function () {",
		"    if (!p.enabled) return;",
		"    // runs every frame on Unity's main thread - keep it light",
		"});",
		"",
		"// You can STILL add your own custom widgets below the auto ones if you want:",
		"// tab(function (ui) { ui.text(\"custom row\"); });",
		"",
		"// undo work when the user switches this plugin off:",
		"onDisable(function () { /* put game values back here */ });",
		"",
		"log(\"example plugin loaded - open its section in the Plugins tab\");",
		"",
	].join("\\n");

	function runPlugin(pl: Plugin, code: string) {
		const push = (m: any) => {
			const line = String(m);
			pl.logs.push(line.length > 90 ? line.slice(0, 90) + "..." : line);
			if (pl.logs.length > 6) pl.logs.shift();
			console.log("[" + pl.name + "] " + line);
		};
		const pconsole = { log: push, warn: push, error: push, info: push };
		pl.code = code; pl.attaches = []; pl.replaced = []; pl.impls = []; pl.timers = []; pl.cleanup = []; pl.fails = 0; pl.props = undefined;
		if (pl.enabled === undefined) pl.enabled = true;
		const api = {
			file: pl.file, name: pl.name,
			tab: (fn: any) => { pl.draw = typeof fn === "function" ? fn : null; },
			onFrame: (fn: any) => { pl.frame = typeof fn === "function" ? fn : null; },
			onDisable: (fn: any) => { if (typeof fn === "function") pl.cleanup!.push(fn); },
			props: (defs: any[]) => makeProps(pl, Array.isArray(defs) ? defs : []),
		};
		const pIl2Cpp = new Proxy(Il2Cpp, { get(t: any, k: any) {
			if (k === "perform") return (block: any, flag?: any) => t.perform(() => withOwner(pl, block), flag);
			return Reflect.get(t, k, t);
		} });
		const pSetTimeout = (fn: any, ms?: number, ...a: any[]) => { const id = setTimeout(() => { if (pl.enabled) withOwner(pl, () => fn(...a)); }, ms); pl.timers!.push({ kind: "t", id }); return id; };
		const pSetInterval = (fn: any, ms?: number, ...a: any[]) => { const id = setInterval(() => { if (pl.enabled) withOwner(pl, () => fn(...a)); }, ms); pl.timers!.push({ kind: "i", id }); return id; };
		const pMain = (fn: any, ms?: number) => (globalThis as any).__imguiMain(() => { if (pl.enabled) withOwner(pl, fn); }, ms);
		try {
			const fn = new Function("tab", "onFrame", "onDisable", "props", "log", "notify", "ref", "ui", "plugin", "console", "mainThread",
				"Il2Cpp", "setTimeout", "setInterval", "clearTimeout", "clearInterval", code);
			withOwner(pl, () => fn(api.tab, api.onFrame, api.onDisable, api.props, push, notify, ref, ui, api, pconsole, pMain,
				pIl2Cpp, pSetTimeout, pSetInterval, clearTimeout, clearInterval));
			pl.status = "loaded";
		} catch (e) {
			pl.status = "error: " + e;
			push("load failed: " + e);
		}
	}

	function disablePlugin(pl: Plugin) {
		if (pl.enabled === false) return;
		pl.enabled = false;
		for (const fn of pl.cleanup ?? []) { try { withOwner(pl, fn); } catch (e) { errOnce(pl.name + " onDisable", e); } }
		for (const t of pl.timers ?? []) { try { t.kind === "t" ? clearTimeout(t.id) : clearInterval(t.id); } catch {} }
		let n = 0;
		for (const l of (pl.attaches ?? []).slice().reverse()) { try { l.detach(); n++; } catch (e) { errOnce(pl.name + " detach", e); } }
		const done = new Set<string>();
		const targets = [...(pl.impls ?? []).map(r => r.addr), ...(pl.replaced ?? [])].reverse();
		for (const tgt of targets) {
			if (!tgt) continue;
			const key = String(tgt);
			if (done.has(key)) continue;
			done.add(key);
			try { Interceptor.revert(tgt); n++; } catch (e) { errOnce(pl.name + " revert", e); }
		}
		try { Interceptor.flush(); } catch {}
		pl.attaches = []; pl.replaced = []; pl.impls = []; pl.timers = []; pl.cleanup = []; pl.draw = null; pl.frame = null;
		pl.status = "off" + (n ? " (" + n + " hooks removed)" : "");
		log("plugin off: " + pl.file + (n ? " - " + n + " hooks removed" : ""));
	}
	function enablePlugin(pl: Plugin) {
		if (pl.enabled) return;
		pl.enabled = true;
		if (pl.code !== undefined) { runPlugin(pl, pl.code); log("plugin on: " + pl.file + " - " + pl.status); }
	}
	function setPlugin(pl: Plugin, on: boolean) {
		(globalThis as any).__imguiMain(() => { on ? enablePlugin(pl) : disablePlugin(pl); if (pl.toggle) pl.toggle.v = !!pl.enabled; });
	}
	function scanPlugins(): number {
		if (!pluginDir) return 0;
		if (c_mkdir) try { c_mkdir(Memory.allocUtf8String(pluginDir), 0o771); } catch {}
		let files = listJs(pluginDir);
		if (files === null) { log("plugins: can't read " + pluginDir); return 0; }
		if (files.length === 0 && !pluginsScanned) {
			try { (File as any).writeAllText(pluginDir + "/example_plugin.js", EXAMPLE_PLUGIN); files = ["example_plugin.js"]; }
			catch (e) { log("plugins: couldn't write the example: " + e); }
		}
		pluginsScanned = true;
		let added = 0;
		for (const f of files) {
			if (pluginList.some(p => p.file === f)) continue;
			let code = "";
			try { code = (File as any).readAllText(pluginDir + "/" + f); }
			catch (e) { pluginList.push({ name: f, file: f, builtin: false, status: "can't read: " + e, logs: [], draw: null, frame: null, fails: 0 }); continue; }
			const pl: Plugin = { name: f.replace(/\.js$/i, "").replace(/^\d+_/, ""), file: f, builtin: false, status: "loading", logs: [], draw: null, frame: null, fails: 0 };
			pluginList.push(pl);
			(globalThis as any).__imguiMain(() => runPlugin(pl, code));
			added++;
		}
		log("plugins: " + added + " loaded from " + pluginDir);
		return added;
	}
	function requestScan() {
		if (pluginScanPending || !pluginDir) return;
		pluginScanPending = true;
		setTimeout(() => Il2Cpp.perform(() => { try { scanPlugins(); } finally { pluginScanPending = false; } }), 0);
	}
	function pluginsFrame() {
		if (!pluginDir) {
			let base = "";
			try { base = String(need(asmCore, "UnityEngine.Application").method("get_persistentDataPath", 0).invoke().content); } catch {}
			if (!base && appId) base = "/sdcard/Android/data/" + appId + "/files";
			if (base) { pluginDir = base + "/imgui_plugins"; requestScan(); }
		}
		for (const pl of pluginList) {
			if (!pl.frame || pl.enabled === false) continue;
			try { pl.frame(); pl.fails = 0; }
			catch (e) { errOnce(pl.name + " onFrame", e); if (++pl.fails >= 3) { pl.frame = null; pl.status = "onFrame switched off: " + e; } }
		}
	}
	interface PropDef {
		type: "bool" | "float" | "int" | "select" | "text" | "button" | "label";
		key?: string; label?: string; desc?: string;
		min?: number; max?: number; decimals?: number;
		default?: any; options?: string[]; values?: string[];
		onClick?: () => void;
	}
	function makeProps(pl: Plugin, defs: PropDef[]): any {
		pl.props = defs.filter(d => d && d.type);
		pl.propRefs = pl.propRefs ?? {};
		const bag: any = {};
		for (const d of pl.props) {
			if (!d.key || d.type === "button" || d.type === "label") continue;
			const def = d.default !== undefined ? d.default
				: d.type === "bool" ? false
				: d.type === "select" ? (d.options?.[0] ?? "")
				: d.type === "text" ? (d.values?.[0] ?? "")
				: (d.min ?? 0);
			const r = pl.propRefs[d.key] ?? (pl.propRefs[d.key] = ref(
				d.type === "select" ? Math.max(0, (d.options ?? []).indexOf(def))
				: d.type === "text" ? Math.max(0, (d.values ?? [def]).indexOf(def))
				: def));
			Object.defineProperty(bag, d.key, {
				enumerable: true,
				get: () => d.type === "select" ? (d.options ?? [])[r.v] ?? ""
					: d.type === "text" ? ((d.values && d.values.length) ? d.values[r.v] ?? "" : (r.strv ?? def))
					: r.v,
				set: (v: any) => {
					if (d.type === "select") { const i = (d.options ?? []).indexOf(v); if (i >= 0) r.v = i; }
					else if (d.type === "text") { if (d.values && d.values.length) { const i = d.values.indexOf(v); if (i >= 0) r.v = i; } else r.strv = v; }
					else r.v = v;
				},
			});
		}
		pl.propBag = bag;
		return bag;
	}
	function drawProps(pl: Plugin) {
		if (!pl.props) return;
		for (const d of pl.props) {
			const r = d.key ? pl.propRefs![d.key] : null;
			try {
				switch (d.type) {
					case "bool":   if (r) checkbox(d.label ?? d.key!, r, d.desc); break;
					case "float":  if (r) sliderFloat(d.label ?? d.key!, r, d.min ?? 0, d.max ?? 1, d.decimals ?? 2); break;
					case "int":    if (r) sliderInt(d.label ?? d.key!, r, d.min ?? 0, d.max ?? 10); break;
					case "select": if (r) combo(d.label ?? d.key!, r, d.options ?? []); break;
					case "text":   drawTextProp(pl, d, r); break;
					case "button": if (button(d.label ?? d.key ?? "Button") && d.onClick) { try { withOwner(pl, d.onClick); } catch (e) { errOnce(pl.name + " " + (d.key ?? "button"), e); } } break;
					case "label":  text(d.label ?? "", C.TextDisabled); break;
				}
			} catch (e) { errOnce(pl.name + " prop " + (d.key ?? d.type), e); }
		}
	}
	function drawTextProp(pl: Plugin, d: PropDef, r: any) {
		const hasList = !!(d.values && d.values.length);
		const shown = hasList ? (d.values![r.v] ?? "") : (r.strv ?? d.default ?? "");
		if (button((d.label ?? d.key!) + ": " + (shown || "(unset)"))) {
			if (hasList) { r.v = (r.v + 1) % d.values!.length; }
			else notify((d.label ?? d.key!) + " is set from the REPL: plugins.set(\"" + pl.name + "\", \"" + d.key + "\", value)");
		}
		if (d.desc) { sameLine(); text(d.desc, C.TextDisabled); }
	}

	function pluginPage(pl: Plugin) {
		if (pl.props && pl.props.length) drawProps(pl);
		if (pl.draw) {
			try { pl.draw(ui); }
			catch (e) { pl.draw = null; pl.status = "tab switched off: " + e; notify(pl.name + ": tab error"); }
		} else if (!(pl.props && pl.props.length)) text(pl.status === "loaded" ? "(this plugin has no tab UI - it just runs)" : pl.status, C.TextDisabled);
		separator();
		text(pl.file + " - " + pl.status, C.TextDisabled);
		for (const l of pl.logs) text(l, C.TextDisabled);
	}
	function pluginsTab() {
		const list = filePlugins();
		text("Folder: " + (pluginDir || "resolving..."), C.TextDisabled);
		if (button("Load New Plugins")) { requestScan(); notify("Scanning plugins folder"); }
		sameLine(); if (button("All On")) for (const pl of list) setPlugin(pl, true);
		sameLine(); if (button("All Off")) for (const pl of list) setPlugin(pl, false);
		if (!list.length) text("No plugins yet - put .js files in the folder above, then Load New Plugins.", C.TextDisabled);
		for (const pl of list) {
			const on = !!pl.enabled;
			const tag = pl.status.startsWith("error") ? "   [ERROR]" : on ? "   [ON]" : "   [OFF]";
			if (!collapsingHeader(pl.name + tag + "###plugin:" + pl.file, false)) continue;
			indent(12);
			const t = pl.toggle ?? (pl.toggle = ref(on));
			if (checkbox("Enabled", t, pl.file + " - " + pl.status)) setPlugin(pl, t.v);
			if (on) {
				const nh = hookCount(pl);
				text("hooks recorded: " + nh + " (Off removes these)", C.TextDisabled);
				if (nh === 0 && /\.implementation\s*=|Interceptor\.(attach|replace)/.test(pl.code ?? ""))
					text("this plugin hooks but none were recorded - Off can't undo them; restart frida instead", [1, 0.6, 0.4, 1]);
			}
			if (on) {
				if (pl.props && pl.props.length) drawProps(pl);
				if (pl.draw) {
					try { pl.draw(ui); }
					catch (e) { pl.draw = null; pl.status = "settings switched off: " + e; notify(pl.name + ": settings error"); }
				} else if (!(pl.props && pl.props.length) && pl.status.startsWith("loaded")) text("(no settings - it just runs)", C.TextDisabled);
			}
			for (const l of pl.logs) text(l, C.TextDisabled);
			unindent(12);
		}
	}
	function hookCount(pl: Plugin): number {
		const addrs = new Set([...(pl.impls ?? []).map(r => String(r.addr)), ...(pl.replaced ?? []).map(String)]);
		return (pl.attaches?.length ?? 0) + addrs.size;
	}
	function findPlugin(name: string): Plugin | undefined {
		const n = name.toLowerCase().replace(/\.js$/, "");
		return filePlugins().find(p => p.name.toLowerCase() === n || p.file.toLowerCase().replace(/\.js$/, "") === n);
	}
	(globalThis as any).plugins = {
		list: () => filePlugins().map(p => p.file + " - " + (p.enabled ? "on, " + hookCount(p) + " hooks" : "off") + " - " + p.status),
		props: (name: string) => { const p = findPlugin(name); if (!p || !p.props) return "no props"; return p.props.filter(d => d.key).map(d => d.key + " = " + JSON.stringify(p.propBag ? p.propBag[d.key!] : undefined)); },
		set: (name: string, key: string, value: any) => { const p = findPlugin(name); if (!p || !p.propBag) return "no plugin/props"; try { p.propBag[key] = value; return key + " = " + JSON.stringify(p.propBag[key]); } catch (e) { return "" + e; } },
		get: (name: string, key: string) => { const p = findPlugin(name); return p && p.propBag ? p.propBag[key] : undefined; },
		on: (name: string) => { const p = findPlugin(name); if (p) setPlugin(p, true); return p ? "switching on " + p.file : "no plugin " + name; },
		off: (name: string) => { const p = findPlugin(name); if (p) setPlugin(p, false); return p ? "switching off " + p.file : "no plugin " + name; },
	};
	const filePlugins = () => pluginList.filter(p => !p.builtin && !p.status.startsWith("skipped"));

	const setSize = ref(100), setWidth = ref(style.width), setLaser = ref(SHOW_LASER), setHold = ref(MENU_HOLD_X ? 0 : 1);
	const setRounding = ref(style.rounding), setTabH = ref(style.pageMode), setWrist = ref(WRIST_MENU ? 0 : 1);
	const setPageH = ref(style.pageH), setOnTop = ref(ALWAYS_ON_TOP), setStab = ref(STABILIZE), setSpin = ref(SPIRAL_SPIN);
	const setFont = ref(0), setOpacity = ref(1), setTheme = ref(Math.max(0, THEME_NAMES.indexOf(THEME)));
	const setLayout = ref(ROW_LAYOUT ? 0 : 1), setPattern = ref(WINDOW_PATTERN), setHud = ref(HUD_ENABLED);
	function settings() {
		if (sliderInt("Menu Size %", setSize, 40, 300)) setMenuScale(UI_SCALE * setSize.v / 100);
		if (sliderInt("Menu Width", setWidth, 600, 1400)) style.width = setWidth.v;
		if (combo("Menu Position", setWrist, ["Wrist (hold X)", "Floating"])) { style.wrist = setWrist.v === 0; for (const w of wins.values()) place(w); }
		if (combo("Tab Height", setTabH, ["Fixed (scrolls)", "Match Settings", "Fit Content"])) style.pageMode = setTabH.v;
		if (style.pageMode === 0 && sliderInt("Page Height", setPageH, 120, 900)) style.pageH = setPageH.v;
		checkbox("Always On Top", setOnTop, "hands never hide the menu");
		checkbox("Stabilize", setStab, "no wrist / pointer shake");
		if (sliderFloat("Menu Opacity", setOpacity, 0.2, 1)) style.opacity = setOpacity.v;
		if (sliderInt("Rounding", setRounding, 0, 14)) style.rounding = setRounding.v;
		if (combo("Theme", setTheme, THEME_NAMES)) applyTheme(THEME_NAMES[setTheme.v]);
		if (combo("Layout", setLayout, ["Rows", "Compact"])) style.rows = setLayout.v === 0;
		checkbox("Background Pattern", setPattern, "spiral rings behind the menu");
		if (setPattern.v && sliderInt("Spiral Spin", setSpin, -120, 120)) style.spin = setSpin.v;
		checkbox("HUD", setHud, "app, FPS, battery, timer");
		checkbox("Laser", setLaser, "pointer beam from your right hand");
		combo("Open With", setHold, ["Hold X", "Toggle X"]);
		const names = loadedFonts.map(f => f.name);
		if (names.length && combo("Font", setFont, names)) { font = loadedFonts[setFont.v].font; fontVer++; }
		if (button("Send Test Notification")) notify("Test notification");
		sameLine();
		if (button("Recenter")) for (const w of wins.values()) place(w);
		sameLine();
		if (button("Join Discord")) confirm("Open Discord?", ["This opens " + DISCORD_URL.replace("https://", "") + " in your browser.", "The game will go to the background."],
			"Open", () => { if (!openUrl(DISCORD_URL)) notify("Couldn't open a browser here - " + DISCORD_URL.replace("https://", ""), 10); });
	}
	function info() {
		const bad = [1, 0.45, 0.5, 1];
		text("FPS: " + fps.toFixed(0) + "   |   script cost: " + (perfStats.tickMs + perfStats.lateMs).toFixed(1) + " ms/frame, UI passes " + perfStats.fullPerSec.toFixed(0) + "/s");
		text("App: " + appId);
		text("Frame hook: " + driverSrc + " | head: " + (rig.headSrc || "not found"), rig.head ? C.Text : bad);
		text("Hands: " + (rig.left ? rig.handSrc : "not found (retrying)"), rig.left ? C.Text : bad);
		text("Open: " + openSrc + " | pointer: " + pointerMode, C.Text);
		text("Background: " + (patternTex ? "pattern ok" : patternTried ? "pattern unavailable" : "-"), C.TextDisabled);
		text("Renderer: canvas " + rectMode + (roundOK ? ", rounded (" + meshCache.size + " meshes, " + meshMode + ")" : "") + (topMat ? ", on-top ok" : ""), C.TextDisabled);
		text("Stabilizer: " + (lateActive() ? "render-time anchoring" : "update-time anchoring") + (style.stabilize ? " + jitter filter" : ""), C.TextDisabled);
	}

	let patternTex: any = null, patternTried = false;
	function pickOverload(obj: any, klass: any, name: string, count: number, ok: (ps: any[]) => boolean): any {
		try { const m = obj.method(name, count); if (ok(m.parameters)) return m; } catch {}
		for (const m of klass.methods) {
			if (m.name !== name || m.parameterCount !== count || !ok(m.parameters)) continue;
			const b = bindTo(m, obj);
			if (b) return b;
		}
		throw new Error(name + "/" + count + " overload not found");
	}
	function pickOverloadOrNull(obj: any, klass: any, name: string, count: number, ok: (ps: any[]) => boolean): any {
		try { return pickOverload(obj, klass, name, count, ok); } catch { return null; }
	}
	function uploadTexture(bytes: Uint8Array, n: number): any {
		const Tex2D = asmCore.tryClass("UnityEngine.Texture2D");
		if (!Tex2D) throw new Error("Texture2D stripped");
		const tex = Tex2D.alloc();
		pickOverload(tex, Tex2D, ".ctor", 4, ps => ps[2].type.name.endsWith("TextureFormat") && ps[3].type.name === "System.Boolean")
			.invoke(n, n, 4 , false);
		let uploaded = false;
		try {
			const buf = Memory.alloc(bytes.length);
			buf.writeByteArray(bytes.buffer as ArrayBuffer);
			const m = pickOverloadOrNull(tex, Tex2D, "LoadRawTextureData", 2, ps => ps[0].type.name === "System.IntPtr");
			if (m) { m.invoke(buf, bytes.length); uploaded = true; }
		} catch {}
		if (!uploaded) try {
			const ByteCls = asmCore.tryClass("System.Byte") ?? Il2Cpp.corlib.class("System.Byte");
			const m = pickOverloadOrNull(tex, Tex2D, "LoadRawTextureData", 1, ps => /Byte\[\]$/.test(ps[0].type.name));
			if (m && ByteCls) { m.invoke(rawArray(ByteCls, bytes.length, bytes.buffer as ArrayBuffer)); uploaded = true; }
		} catch {}
		if (!uploaded) try {
			const C32 = asmCore.tryClass("UnityEngine.Color32");
			const m = pickOverloadOrNull(tex, Tex2D, "SetPixels32", 1, ps => /Color32\[\]$/.test(ps[0].type.name));
			if (m && C32) { m.invoke(rawArray(C32, bytes.length / 4, bytes.buffer as ArrayBuffer)); uploaded = true; }
		} catch {}
		if (!uploaded) throw new Error("no usable texture-upload method (LoadRawTextureData / SetPixels32)");
		let applied = false;
		for (const k of [2, 1, 0]) {
			try { const m = tex.method("Apply", k); k === 2 ? m.invoke(false, true) : k === 1 ? m.invoke(false) : m.invoke(); applied = true; break; } catch {}
		}
		if (!applied) throw new Error("Texture2D.Apply stripped");
		try { tex.method("set_wrapMode", 1).invoke(1); } catch {}
		return protectAsset(tex);
	}
	function getPatternTex(): any {
		if (patternTried || !WINDOW_PATTERN) return patternTex;
		patternTried = true;
		try { patternTex = uploadTexture(patternBytes, PAT_N); log("background pattern ready"); }
		catch (e) { log("background pattern off: " + e); }
		return patternTex;
	}

	const MeshCls = asmCore.tryClass("UnityEngine.Mesh");
	const CanvasRendererCls = asmUIM.tryClass("UnityEngine.CanvasRenderer");
	const UIImage = asmUI.tryClass("UnityEngine.UI.Image");
	const VertexHelper = asmUI.tryClass("UnityEngine.UI.VertexHelper");
	const Color32Cls = asmCore.tryClass("UnityEngine.Color32");
	const Vector4Cls = asmCore.tryClass("UnityEngine.Vector4");
	const RectTransformCls = asmCore.tryClass("UnityEngine.RectTransform");

	const B_BG = 0, B_PATTERN = 1, B_ROW = 2, B_FRAME = 3, B_FILL = 4, B_TEXT = 5, B_POPUP = 6, B_POPUPROW = 7,
	      B_POPUPTEXT = 8, B_MODAL = 9, B_MODALTEXT = 10, B_CURSOR = 11, NBUCKETS = 12;
	const RECT_BUCKET = [B_BG, B_ROW, B_FRAME, B_FILL, B_POPUP, B_POPUPROW, B_MODAL, B_CURSOR];
	const textBucket = (l: number) => l >= L_MODAL ? B_MODALTEXT : l >= L_POPUP ? B_POPUPTEXT : B_TEXT;

	let shapesTried = false, rectMode: "mesh" | "image" | "none" = "none", roundOK = false;
	let circleTex: any = null, ringTex: any = null, unitMesh: any = null, uiMat: any = null, topMat: any = null;
	let meshMode: "" | "arrays" | "vh" = "";
	const meshCache = new Map<string, any>();

	function rawArray(klass: any, count: number, data: ArrayBuffer): any {
		const arr = Il2Cpp.array(klass, count);
		let base: any = null;
		try { base = arr.elements.handle; } catch {}
		if (!base) base = arr.handle.add(Process.pointerSize * 4);
		base.writeByteArray(data);
		return arr;
	}
	function buildMeshArrays(verts: number[], uvs: number[], tris: number[]): any {
		const mesh = protectAsset(MeshCls.new());
		const n = verts.length / 3;
		mesh.method("set_vertices", 1).invoke(rawArray(Vector3, n, new Float32Array(verts).buffer as ArrayBuffer));
		mesh.method("set_uv", 1).invoke(rawArray(Vector2, n, new Float32Array(uvs).buffer as ArrayBuffer));
		let coloured = false;
		if (Color32Cls) try { mesh.method("set_colors32", 1).invoke(rawArray(Color32Cls, n, new Uint8Array(n * 4).fill(255).buffer as ArrayBuffer)); coloured = true; } catch {}
		if (!coloured) mesh.method("set_colors", 1).invoke(rawArray(ColorCls, n, new Float32Array(n * 4).fill(1).buffer as ArrayBuffer));
		const ia = rawArray(Il2Cpp.corlib.class("System.Int32"), tris.length, new Int32Array(tris).buffer as ArrayBuffer);
		const attempts: (() => void)[] = [
			() => mesh.method("set_triangles", 1).invoke(ia),
			() => mesh.method("SetTriangles", 2).invoke(ia, 0),
			() => mesh.method("SetIndices", 3).invoke(ia, 0 , 0),
		];
		for (let i = 0; i < attempts.length; i++) {
			try { attempts[i](); return mesh; } catch (e) { if (i === attempts.length - 1) throw e; }
		}
		return mesh;
	}
	let vhAddVert: { v4: boolean } | null = null;
	function buildMeshVH(verts: number[], uvs: number[], tris: number[]): any {
		if (!VertexHelper || !Color32Cls) throw new Error("VertexHelper unavailable");
		const vh = VertexHelper.new();
		const add = pickOverload(vh, VertexHelper, "AddVert", 3, ps => ps[1].type.name.endsWith("Color32") && /Vector[24]$/.test(ps[2].type.name));
		if (!vhAddVert) vhAddVert = { v4: add.parameters ? String(add.parameters[2].type.name).endsWith("Vector4") : false };
		const white = (() => { const p = Memory.alloc(4); p.writeU32(0xffffffff); return new Il2Cpp.ValueType(p, Color32Cls.type); })();
		for (let i = 0; i < verts.length / 3; i++) {
			const uv = vhAddVert.v4 ? vt(Vector4Cls, [uvs[i * 2], uvs[i * 2 + 1], 0, 0]) : v2(uvs[i * 2], uvs[i * 2 + 1]);
			add.invoke(v3(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]), white, uv);
		}
		const tri = vh.method("AddTriangle", 3);
		for (let i = 0; i < tris.length; i += 3) tri.invoke(tris[i], tris[i + 1], tris[i + 2]);
		const mesh = protectAsset(MeshCls.new());
		vh.method("FillMesh", 1).invoke(mesh);
		try { vh.method("Dispose", 0).invoke(); } catch {}
		return mesh;
	}
	function buildMesh(verts: number[], uvs: number[], tris: number[]): any {
		if (meshMode !== "vh") {
			try { const m = buildMeshArrays(verts, uvs, tris); meshMode = "arrays"; return m; }
			catch (e) { if (meshMode === "arrays") throw e; log("mesh arrays unavailable (" + e + ") - using VertexHelper"); meshMode = "vh"; }
		}
		return buildMeshVH(verts, uvs, tris);
	}
	function cached(key: string, make: () => any): { mesh: any; owned: boolean } {
		const hit = meshCache.get(key);
		if (hit) return { mesh: hit, owned: false };
		const mesh = make();
		if (meshCache.size < 800) { meshCache.set(key, mesh); return { mesh, owned: false }; }
		return { mesh, owned: true };
	}

	const meshKey = (w: number, h: number, r: number, corners: number) => w + "x" + h + "r" + r + "c" + corners;
	function roundedMesh(w: number, h: number, r: number, corners: number = ALL_CORNERS) {
		w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); r = Math.round(r * 2) / 2;
		return cached(meshKey(w, h, r, corners), () => {
			const xs = [-w / 2, -w / 2 + r, w / 2 - r, w / 2], ys = [h / 2, h / 2 - r, -h / 2 + r, -h / 2];
			const us = [0, 0.5, 0.5, 1], vs = [1, 0.5, 0.5, 0];
			const cornerBit: { [k: string]: number } = { "0,0": 1, "2,0": 2, "2,2": 4, "0,2": 8 };
			const verts: number[] = [], uvs: number[] = [], tris: number[] = [];
			for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
				const bit = cornerBit[i + "," + j];
				const square = bit !== undefined && !(corners & bit);
				const base = verts.length / 3;
				for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
					verts.push(xs[i + di], ys[j + dj], 0);
					uvs.push(square ? 0.5 : us[i + di], square ? 0.5 : vs[j + dj]);
				}
				tris.push(base, base + 1, base + 3, base, base + 3, base + 2);
			}
			return buildMesh(verts, uvs, tris);
		});
	}
	function roundedPolyPoints(w: number, h: number, r: number): number[][] {
		r = Math.max(0, Math.min(r, w / 2, h / 2));
		const seg = 8, pts: number[][] = [[0, 0]];
		const cs = [[-w / 2 + r, h / 2 - r, 180], [w / 2 - r, h / 2 - r, 90], [w / 2 - r, -h / 2 + r, 0], [-w / 2 + r, -h / 2 + r, -90]];
		for (const [cx, cy, a0] of cs) for (let k = 0; k <= seg; k++) {
			const a = (a0 - 90 * k / seg) * Math.PI / 180;
			pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
		}
		return pts;
	}
	function spiralUVs(pts: number[][], w: number, h: number, angleDeg: number): number[] {
		const cx = w * SPIRAL_CENTER;
		const R = Math.max(Math.hypot(w / 2 + Math.abs(cx), h / 2), 1);
		const k = 0.5 / R, a = -angleDeg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
		const uvs: number[] = [];
		for (const [x, y] of pts) {
			const dx = (x - cx) * k, dy = y * k;
			uvs.push(0.5 + dx * ca - dy * sa, 0.5 + dx * sa + dy * ca);
		}
		return uvs;
	}
	const same4 = (a: number[] | undefined, b: number[]) => !!a && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
	function setMeshUVs(e: any, uvs: number[]): boolean {
		try {
			const m = M(e.pmesh, "set_uv", 1);
			if (!m || paused(m)) return false;
			const n = uvs.length / 2;
			const arr = Il2Cpp.array(Vector2, n);
			let base: any = null;
			try { base = arr.elements.handle; } catch {}
			(base ?? arr.handle.add(Process.pointerSize * 4)).writeByteArray(new Float32Array(uvs).buffer as ArrayBuffer);
			m.invoke(arr);
			return true;
		} catch (err) { errOnce("spiral uv", err); return false; }
	}

	function assetsAlive(): boolean {
		if (rectMode === "image") return true;
		if (rectMode !== "mesh") return false;
		if (!alive(unitMesh)) return false;
		if (roundOK && (!alive(circleTex) || !alive(ringTex))) return false;
		if (topMat && !alive(topMat)) return false;
		return true;
	}
	let lastAssetCheck = 0;
	function rebuildShapes() {
		log("menu assets were freed (scene load) - rebuilding");
		shapesTried = false; roundOK = false; meshMode = "";
		circleTex = ringTex = unitMesh = uiMat = topMat = null;
		meshCache.clear();
		for (const w of wins.values()) {
			if (w.root) { try { destroy(w.root); } catch {} }
			w.root = w.rootT = w.canvas = w.canvasT = w.pattern = null;
			w.buckets = []; w.rpool = []; w.tpool = []; w.rootOn = false; w.poseDirty = true; w.pattern = null;
			w.cursorEl = undefined;
		}
		initShapes();
	}
	function makeShapeMaterial(): any {
		const MatCls = asmCore.tryClass("UnityEngine.Material");
		if (!MatCls || !menuShader) return null;
		const hasShaderCtor = MatCls.methods.some((m: any) => m.name === ".ctor" && m.parameterCount === 1 && m.parameters[0].type.name === "UnityEngine.Shader");
		if (!hasShaderCtor) return null;
		try {
			const m = MatCls.alloc();
			pickOverload(m, MatCls, ".ctor", 1, ps => ps[0].type.name === "UnityEngine.Shader").invoke(menuShader);
			return protectAsset(m);
		} catch (e) { errOnce("make shape material", e); return null; }
	}
	function initShapes() {
		if (shapesTried) return;
		shapesTried = true;
		uiMat = makeShapeMaterial();
		if (uiMat) log("shape material: built on " + menuShaderName);
		if (!uiMat) {
			try { uiMat = keep(Canvas.method("GetDefaultCanvasMaterial", 0).invoke()); if (uiMat) log("shape material: default canvas material"); }
			catch (e) { errOnce("default UI material", e); }
			if (uiMat && menuShader) { try { call(uiMat, "set_shader", menuShader); } catch {} }
		}
		if (uiMat) try {
			const MatCls = need(asmCore, "UnityEngine.Material");
			const m = MatCls.alloc();
			pickOverload(m, MatCls, ".ctor", 1, ps => ps[0].type.name === "UnityEngine.Material").invoke(uiMat);
			if (menuShader) { try { call(m, "set_shader", menuShader); } catch {} }
			let ok = false;
			for (const name of ["SetInt", "SetFloat"]) {
				try {
					pickOverload(m, MatCls, name, 2, ps => ps[0].type.name === "System.String").invoke(Il2Cpp.string("unity_GUIZTestMode"), name === "SetInt" ? 8 : 8.0);
					ok = true; break;
				} catch {}
			}
			if (ok) topMat = protectAsset(m);
		} catch (e) { log("always-on-top unavailable: " + e); }
		try {
			if ((SHAPES as string) === "image") throw new Error("SHAPES = \"image\"");
			if (!MeshCls || !CanvasRendererCls) throw new Error("Mesh/CanvasRenderer stripped");
			unitMesh = buildMesh([-0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], [0, 1, 3, 0, 3, 2]);
			rectMode = "mesh";
			try { circleTex = uploadTexture(circleBytes, CIRC_N); ringTex = uploadTexture(ringBytes, CIRC_N); roundOK = true; }
			catch (e) { log("rounded corners off (square shapes): " + e); }
		} catch (e) {
			rectMode = UIImage ? "image" : "none";
			log("canvas meshes unavailable (" + e + ") - " + (UIImage ? "using square UI.Image shapes" : "no shapes"));
		}
		log("canvas renderer: " + rectMode + (roundOK ? ", rounded corners on" : "") + (meshMode ? " (" + meshMode + ")" : "") +
			(topMat ? ", always-on-top ready" : ""));
	}
	const matFor = () => (style.onTop && topMat) ? topMat : uiMat;

	function ensureWinObjects(w: Win): boolean {
		if (w.root && !alive(w.root)) {
			w.root = w.rootT = w.canvas = w.canvasT = w.pattern = null;
			w.buckets = []; w.rpool = []; w.tpool = []; w.rootOn = false; w.poseDirty = true;
		}
		if (w.root) return true;
		if (budget < 4) return false;
		budget -= 4;
		initShapes();
		try {
			const root = newGO("imgui_" + w.title);
			persist(root);
			const rootT = keep(root.method("get_transform").invoke());
			probeStructArrays(rootT);
			const cgo = newGO("imgui_canvas");
			const canvas = keep(addComp(cgo, Canvas));
			const canvasT = keep(cgo.method("get_transform").invoke());
			call(canvasT, "SetParent", rootT, false);
			call(canvasT, "set_localPosition", v3(0, 0, 0));
			call(canvasT, "set_localRotation", qt([0, 0, 0, 1]));
			call(canvasT, "set_localScale", v3(1, 1, 1));
			if (canvas) call(canvas, "set_renderMode", 2);
			const scaler = addComp(cgo, CanvasScaler);
			if (scaler) call(scaler, "set_dynamicPixelsPerUnit", 3.0);
			const buckets: any[] = [];
			for (let b = 0; b < NBUCKETS; b++) {
				const g = newGO("imgui_layer" + b);
				if (b === B_PATTERN || b === B_CURSOR) addComp(g, Canvas);
				const t = keep(g.method("get_transform").invoke());
				call(t, "SetParent", canvasT, false);
				buckets.push(t);
			}
			w.root = root; w.rootT = rootT; w.canvas = canvas; w.canvasT = canvasT; w.buckets = buckets;
			w.rpool = buckets.map(() => []); w.tpool = buckets.map(() => []);
			w.rootOn = true; w.poseDirty = true;
			return true;
		} catch (e) { errOnce("window objects", e); return false; }
	}

	function makeRect(parentT: any): any {
		const go = newGO("imgui_rect");
		if (RectTransformCls) try { addComp(go, RectTransformCls); } catch {}
		let cr: any = null, img: any = null;
		if (rectMode === "mesh") {
			cr = keep(addComp(go, CanvasRendererCls));
			if (cr) {
				call(cr, "set_materialCount", 1);
				pickOverload(cr, CanvasRendererCls, "SetMaterial", 2, ps => ps[1].type.name === "System.Int32").invoke(matFor(), 0);
				call(cr, "SetMesh", unitMesh);
				if (circleTex) call(cr, "SetTexture", circleTex);
			}
		} else if (rectMode === "image") {
			img = keep(addComp(go, UIImage));
			if (img) { try { img.method("set_raycastTarget", 1).invoke(false); } catch {} if (topMat && style.onTop) call(img, "set_material", topMat); }
		}
		const tr = keep(go.method("get_transform").invoke());
		call(tr, "SetParent", parentT, false);
		call(tr, "set_localRotation", qt([0, 0, 0, 1]));
		call(tr, "set_localScale", v3(1, 1, 1));
		return { go, tr, cr, img, k: { mk: "unit", tex: TEX_FILL, mat: matFor() } as any };
	}
	function makeText(w: Win, parentT: any): any {
		const go = newGO("imgui_text");
		const txt = keep(addComp(go, UIText));
		const tr = keep(go.method("get_transform").invoke());
		call(tr, "SetParent", parentT, false);
		call(tr, "set_localRotation", qt([0, 0, 0, 1]));
		call(tr, "set_localScale", v3(1, 1, 1));
		let cr: any = null;
		if (txt) {
			call(txt, "set_horizontalOverflow", 1);
			call(txt, "set_verticalOverflow", 1);
			try { txt.method("set_raycastTarget", 1).invoke(false); } catch {}
			if (CanvasRendererCls) cr = keep(getComp(go, CanvasRendererCls));
		}
		if (w.hud && OutlineCls) addComp(go, OutlineCls);
		return { go, tr, txt, cr, k: {} as any };
	}
	function setCull(e: any, on: boolean) {
		if (e.k.cull === on) return;
		if (e.cr) call(e.cr, "set_cull", on);
		else call(e.go, "SetActive", !on);
		e.k.cull = on;
	}
	function hideFrom(list: any[], from: number) {
		for (let j = from; j < list.length; j++) if (list[j]) setCull(list[j], true);
	}

	function syncRect(w: Win, b: number, i: number, c: RCmd) {
		const pool = w.rpool[b];
		let e = pool[i];
		if (!e) {
			if (budget <= 0 || rectMode === "none") return;
			budget--;
			try { e = pool[i] = makeRect(w.buckets[b]); } catch (err) { errOnce("rect", err); return; }
		}
		const k = e.k;
		setCull(e, false);
		const px = c.x + c.w / 2, py = -(c.y + c.h / 2);
		if (k.px !== px || k.py !== py) { call(e.tr, "set_localPosition", v3(px, py, 0)); k.px = px; k.py = py; }
		const rot = c.rot ?? 0;
		if (k.rot !== rot) {
			const half = -rot * Math.PI / 360;
			call(e.tr, "set_localRotation", qt([0, 0, Math.sin(half), Math.cos(half)]));
			k.rot = rot;
		}
		if (e.img) {
			if (k.w !== c.w || k.h !== c.h) { call(e.tr, "set_sizeDelta", v2(c.w, c.h)); k.w = c.w; k.h = c.h; }
			if (!same4(k.col, c.c)) { call(e.img, "set_color", col(c.c)); k.col = c.c.slice(); }
			return;
		}
		if (!e.cr) return;
		const m = matFor();
		if (k.mat !== m) { pickOverload(e.cr, CanvasRendererCls, "SetMaterial", 2, ps => ps[1].type.name === "System.Int32").invoke(m, 0); k.mat = m; }
		const tex = c.tex ?? TEX_FILL;
		if (roundOK && k.tex !== tex) { call(e.cr, "SetTexture", tex === TEX_RING ? ringTex : circleTex); k.tex = tex; }
		const rad = roundOK ? Math.min(c.rad ?? 0, c.w / 2, c.h / 2) : 0;
		let sx = c.w, sy = c.h;
		if (rad >= 1) {
			const corners = c.corners ?? ALL_CORNERS;
			const mw = Math.max(1, Math.round(c.w)), mh = Math.max(1, Math.round(c.h)), mr = Math.round(rad * 2) / 2;
			if (k.mw !== mw || k.mh !== mh || k.mr !== mr || k.mc !== corners || k.mk === "unit") {
				try {
					const got = roundedMesh(c.w, c.h, rad, corners);
					call(e.cr, "SetMesh", got.mesh);
					if (e.owned) destroy(e.owned);
					e.owned = got.owned ? got.mesh : null;
					k.mw = mw; k.mh = mh; k.mr = mr; k.mc = corners; k.mk = "round";
				} catch (err) { errOnce("rounded mesh", err); }
			}
			if (k.mk === "round") { sx = 1; sy = 1; }
		} else if (k.mk !== "unit") {
			call(e.cr, "SetMesh", unitMesh);
			if (e.owned) { destroy(e.owned); e.owned = null; }
			k.mk = "unit"; k.mw = -1;
		}
		if (k.w !== sx || k.h !== sy) { call(e.tr, "set_localScale", v3(sx, sy, 1)); k.w = sx; k.h = sy; }
		if (!same4(k.col, c.c)) { call(e.cr, "SetColor", col(c.c)); k.col = c.c.slice(); }
	}
	function syncText(w: Win, b: number, i: number, c: TCmd) {
		const pool = w.tpool[b];
		let e = pool[i];
		if (!e) {
			if (budget <= 0) return;
			budget -= 2;
			try { e = pool[i] = makeText(w, w.buckets[b]); } catch (err) { errOnce("text", err); return; }
		}
		const k = e.k, t = e.txt;
		setCull(e, false);
		const px = c.x + c.w / 2, py = -(c.y + c.h / 2);
		if (k.px !== px || k.py !== py) { call(e.tr, "set_localPosition", v3(px, py, 0)); k.px = px; k.py = py; }
		if (k.w !== c.w || k.h !== c.h) { call(e.tr, "set_sizeDelta", v2(c.w, c.h)); k.w = c.w; k.h = c.h; }
		if (!t) return;
		const m = style.onTop && topMat ? topMat : null;
		if (k.mat !== m && (m || k.mat)) { call(t, "set_material", m ?? uiMat); k.mat = m; }
		const fs = c.fs ?? style.fontSize;
		if (k.fv !== fontVer && font) { call(t, "set_font", font); k.fv = fontVer; }
		if (k.fs !== fs) { call(t, "set_fontSize", fs); k.fs = fs; }
		if (k.a !== c.a) { call(t, "set_alignment", c.a); k.a = c.a; }
		if (k.s !== c.s) { call(t, "set_text", Il2Cpp.string(c.s)); k.s = c.s; }
		if (!same4(k.col, c.c)) { call(t, "set_color", col(c.c)); k.col = c.c.slice(); }
	}
	function syncPattern(w: Win) {
		const want = setPattern.v && !w.hud && rectMode === "mesh" && !!getPatternTex();
		if (!want) { if (w.pattern) setCull(w.pattern, true); return; }
		if (!w.pattern) {
			if (budget <= 0) return;
			budget--;
			try {
				w.pattern = makeRect(w.buckets[B_PATTERN]);
				if (w.pattern.cr) call(w.pattern.cr, "SetTexture", patternTex);
			} catch (e) { errOnce("pattern", e); return; }
		}
		const e = w.pattern, k = e.k;
		if (!e.cr) return;
		setCull(e, false);
		const m = matFor();
		if (k.mat !== m) { pickOverload(e.cr, CanvasRendererCls, "SetMaterial", 2, ps => ps[1].type.name === "System.Int32").invoke(m, 0); k.mat = m; }
		const wr = winRadius(), geo = w.W + "x" + w.H + "r" + wr, now = Date.now();
		const angle = style.spin ? ((now - t0) / 1000 * style.spin) % 360 : 0;
		if (k.geo !== geo || !e.pmesh) {
			const pts = roundedPolyPoints(w.W, w.H, wr), tris: number[] = [];
			for (let i = 1; i < pts.length; i++) tris.push(0, i, i === pts.length - 1 ? 1 : i + 1);
			try {
				const mesh = buildMesh(pts.flatMap(p => [p[0], p[1], 0]), spiralUVs(pts, w.W, w.H, angle), tris);
				if (e.pmesh) destroy(e.pmesh);
				e.pmesh = mesh; e.ppts = pts; e.ptris = tris;
				call(e.cr, "SetMesh", mesh);
				call(e.tr, "set_localPosition", v3(w.W / 2, -w.H / 2, 0));
				call(e.tr, "set_localScale", v3(1, 1, 1));
				k.geo = geo; k.angle = angle; k.at = now;
			} catch (err) { errOnce("pattern mesh", err); }
		} else if (style.spin && k.angle !== angle && (meshMode === "arrays" || now - k.at >= 33)) {
			const uvs = spiralUVs(e.ppts, w.W, w.H, angle);
			let ok = meshMode === "arrays" && setMeshUVs(e, uvs);
			if (!ok) {
				try { const m = buildMesh(e.ppts.flatMap((p: number[]) => [p[0], p[1], 0]), uvs, e.ptris); destroy(e.pmesh); e.pmesh = m; ok = true; }
				catch (err) { errOnce("spiral rebuild", err); }
			}
			if (ok) { call(e.cr, "SetMesh", e.pmesh); k.angle = angle; k.at = now; }
		}
		const c = fade(C.Pattern, style.opacity);
		if (!same4(k.col, c)) { call(e.cr, "SetColor", col(c)); k.col = c; }
	}

	function syncWindow(w: Win) {
		if (rectMode !== "none") {
			const now = Date.now();
			if (now - lastAssetCheck > 1000) { lastAssetCheck = now; if (!assetsAlive()) { rebuildShapes(); return; } }
		}
		const show = w.visible && w.placed;
		if (!show) {
			if (w.canvas && w.rootOn && alive(w.root)) { call(w.canvas, "set_enabled", false); w.rootOn = false; }
			return;
		}
		if (!ensureWinObjects(w)) return;
		if (!w.rootOn) { call(w.canvas, "set_enabled", true); w.rootOn = true; }
		if (w.poseDirty || w.appliedScale !== style.scale) pushPose(w);

		const rb = w.rb ?? (w.rb = Array.from({ length: NBUCKETS }, () => [] as RCmd[]));
		const tb = w.tb ?? (w.tb = Array.from({ length: NBUCKETS }, () => [] as TCmd[]));
		for (let b = 0; b < NBUCKETS; b++) { rb[b].length = 0; tb[b].length = 0; }
		for (const c of w.rc) rb[RECT_BUCKET[c.l] ?? B_FRAME].push(c);
		for (const c of w.tc) tb[textBucket(c.l)].push(c);
		for (let b = 0; b < NBUCKETS; b++) {
			const rl = rb[b], tl = tb[b];
			for (let i = 0; i < rl.length; i++) syncRect(w, b, i, rl[i]);
			hideFrom(w.rpool[b], rl.length);
			for (let i = 0; i < tl.length; i++) syncText(w, b, i, tl[i]);
			hideFrom(w.tpool[b], tl.length);
		}
		syncPattern(w);
		syncCursor(w);
	}
	function syncCursor(w: Win) {
		if (!w.root || !w.rootOn) return;
		const show = mouseWin === w && mouseX >= 0;
		let e = w.cursorEl;
		if (!show) { if (e) setCull(e, true); return; }
		if (!e) {
			try { e = w.cursorEl = makeRect(w.buckets[B_CURSOR]); } catch (err) { errOnce("cursor", err); return; }
			if (e.cr && roundOK) { try { call(e.cr, "SetMesh", roundedMesh(10, 10, 5).mesh); } catch {} }
			else call(e.tr, "set_localScale", v3(10, 10, 1));
		}
		setCull(e, false);
		const k = e.k;
		const m = matFor();
		if (e.cr && k.mat !== m) { pickOverload(e.cr, CanvasRendererCls, "SetMaterial", 2, ps => ps[1].type.name === "System.Int32").invoke(m, 0); k.mat = m; }
		if (!same4(k.col, C.Cursor)) { call(e.cr ?? e.img, e.cr ? "SetColor" : "set_color", col(C.Cursor)); k.col = C.Cursor; }
		const x = Math.round(mouseX * 2) / 2, y = Math.round(mouseY * 2) / 2;
		if (k.px !== x || k.py !== y) { call(e.tr, "set_localPosition", v3(x, -y, 0)); k.px = x; k.py = y; }
	}
	function pushPose(w: Win) {
		if (!w.rootT) return;
		const lp = w.lastP, lq = w.lastQ, P = w.P, q = w.q;
		const moved = !lp || !lq || Math.abs(P[0] - lp[0]) > 1e-4 || Math.abs(P[1] - lp[1]) > 1e-4 || Math.abs(P[2] - lp[2]) > 1e-4 ||
			Math.abs(q[0] - lq[0]) > 5e-5 || Math.abs(q[1] - lq[1]) > 5e-5 || Math.abs(q[2] - lq[2]) > 5e-5 || Math.abs(q[3] - lq[3]) > 5e-5;
		if (moved) {
			call(w.rootT, "set_position", v3(P[0], P[1], P[2]));
			call(w.rootT, "set_rotation", qt(q));
			w.lastP = P.slice(); w.lastQ = q.slice();
		}
		if (w.appliedScale !== style.scale) call(w.rootT, "set_localScale", v3(style.scale, style.scale, style.scale));
		w.poseDirty = false; w.appliedScale = style.scale;
	}

	function makeQuad(name: string, primitive: number): any {
		const go = keep(GameObject.method("CreatePrimitive", 1).invoke(primitive));
		try { go.method("set_name", 1).invoke(Il2Cpp.string(name)); } catch {}
		if (Collider) destroy(getComp(go, Collider));
		const tr = keep(go.method("get_transform").invoke());
		let mat: any = null;
		const ren = getComp(go, Renderer);
		if (ren) {
			mat = keep(call(ren, "get_material"));
			if (mat && menuShader) call(mat, "set_shader", menuShader);
		}
		return { go, tr, mat, k: {} as any };
	}

	let laser: any = null, laserOn = false;
	function syncLaser() {
		const show = setLaser.v && io.open && io.hasRay;
		if (!show) {
			if (laser && laserOn && alive(laser.go)) { call(laser.go, "SetActive", false); laserOn = false; }
			return;
		}
		if (laser && !alive(laser.go)) laser = null;
		if (!laser) {
			if (budget <= 0) return;
			budget--;
			try {
				laser = makeQuad("imgui_laser", 3);
				persist(laser.go);
				if (laser.mat) call(laser.mat, "set_renderQueue", Q_LASER);
			} catch (e) { errOnce("laser", e); return; }
		}
		if (!laserOn) { call(laser.go, "SetActive", true); laserOn = true; laser.k.o = null; }
		if (laser.mat && !same4(laser.k.col, C.Laser)) { call(laser.mat, "set_color", col(C.Laser)); laser.k.col = C.Laser; }
		const L = mouseWin ? mouseT : 1.5;
		const o = io.rayO, d = io.rayD, lk = laser.k;
		if (lk.o && Math.abs(o[0] - lk.o[0]) < 1e-4 && Math.abs(o[1] - lk.o[1]) < 1e-4 && Math.abs(o[2] - lk.o[2]) < 1e-4 &&
		    Math.abs(d[0] - lk.d[0]) < 1e-4 && Math.abs(d[1] - lk.d[1]) < 1e-4 && Math.abs(d[2] - lk.d[2]) < 1e-4 && Math.abs(L - lk.L) < 1e-3) return;
		lk.o = o.slice(); lk.d = d.slice(); lk.L = L;
		const mid = add(o, mul(d, L / 2));
		const b = basisFacing(d);
		call(laser.tr, "set_position", v3(mid[0], mid[1], mid[2]));
		call(laser.tr, "set_rotation", qt(quatFromBasis(b.r, b.u, b.f)));
		call(laser.tr, "set_localScale", v3(0.003, 0.003, L));
	}

	let budgetHit = false;
	function render(hudContent: boolean) {
		budget = CREATE_BUDGET;
		if (io.pressed && activeId === "") activeId = "##void";
		for (const w of wins.values()) {
			syncWindow(w);
			w.wasVisible = w.visible;
			w.visible = false;
		}
		renderHud(hudContent);
		syncLaser();
		budgetHit = budget <= 0;
		if (!io.down) { activeId = ""; activeWin = null; dragWin = null; }
	}
	function renderLight(hudContent: boolean) {
		budget = CREATE_BUDGET;
		for (const w of wins.values()) {
			if (!w.wasVisible || !w.root || !w.rootOn) continue;
			if (w.poseDirty || w.appliedScale !== style.scale) pushPose(w);
			syncPattern(w);
			syncCursor(w);
		}
		renderHud(hudContent);
		syncLaser();
	}
	function renderHud(content: boolean) {
		if (content) { syncWindow(hudWin); hudWin.shown = hudWin.visible; hudWin.visible = false; }
		else if (hudWin.shown && hudWin.rootT && hudWin.poseDirty) pushPose(hudWin);
	}

	/* ═══════════════════════════════════════════════════════════════════════
	   ANIMAL COMPANY MOD SUITE
	   Ported from the N5o ac.ts root menu and rebuilt on this imgui framework.
	   Everything hangs off three entry points, exported at the bottom:
	     acTick()      - one call per game frame (input, mods, spawn queue)
	     acDrawMenu()  - the tabbed menu
	     acDiag()      - what resolved and what didn't
	   ═══════════════════════════════════════════════════════════════════════ */

	const acLog = (m: string) => console.log("[ac] " + m);

	const acImg     = Il2Cpp.domain.tryAssembly("AnimalCompany")?.image ?? null;
	const asmAudio  = Il2Cpp.domain.tryAssembly("UnityEngine.AudioModule")?.image ?? null;
	const asmFusion = Il2Cpp.domain.tryAssembly("Fusion.Runtime")?.image ?? null;
	const Physics   = asmPhys ? asmPhys.tryClass("UnityEngine.Physics") : null;
	const identityAC = (() => { try { return Quaternion.field("identityQuaternion").value; } catch { return qt([0, 0, 0, 1]); } })();
	let audioManager: any = null;

	function acClass(n: string): any {
		if (!acImg) return null;
		try { return acImg.tryClass(n); } catch { return null; }
	}
	const PrefabGen    = acClass("AnimalCompany.PrefabGenerator");
	const NetPlayerCls = acClass("AnimalCompany.NetPlayer");
	const GBOCls       = acClass("AnimalCompany.GrabbableObject");
	const PCCls        = acClass("AnimalCompany.PlayerController");
	const GTPlayerCls  = acClass("AnimalCompany.GorillaLocomotion");
	const SFXCls       = acClass("AnimalCompany.SFXManager");
	const SellMachine  = acClass("AnimalCompany.ItemSellingMachineController");
	const StashView    = acClass("AnimalCompany.StashMachine.StashMachineView");
	const ChuteView    = acClass("AnimalCompany.StashMachine.StashMachineTrashChuteView");
	const DamageInfo   = acClass("AnimalCompany.DamageSourceInfo");
	const AudioSourceCls = asmAudio ? asmAudio.tryClass("UnityEngine.AudioSource") : null;
	const AudioClipCls   = asmAudio ? asmAudio.tryClass("UnityEngine.AudioClip") : null;
	const MicrophoneCls  = asmAudio ? asmAudio.tryClass("UnityEngine.Microphone") : null;

	// A null reference of the right shape for Fusion delegate parameters.
	// ac.ts used a bare System.Object here and that is what the game tolerates.
	let acNullObj: any = null;
	function nullRef(): any {
		if (acNullObj === null) {
			try { acNullObj = Il2Cpp.reference(Il2Cpp.corlib.class("System.Object").alloc()); }
			catch { acNullObj = null; }
		}
		return acNullObj;
	}

	/* ── player / rig access ─────────────────────────────────────────────── */

	function acInst(): any {                                  // GorillaLocomotion instance
		if (!GTPlayerCls) return null;
		try {
			// the singleton field first, then a static getter, then Camera.main's
			// parent - one of the three is there in every build of this game
			const f = GTPlayerCls.fields.find((x: any) => !x.isStatic && x.name.toLowerCase().includes("instance"));
			if (f) { const v = f.value; if (v && !v.isNull()) return v; }
		} catch { }
		try {
			const v = GTPlayerCls.method("get_instance", 0).invoke();
			if (v && !v.isNull()) return v;
		} catch { }
		try {
			const sf = GTPlayerCls.fields.find((x: any) => x.isStatic && x.name.toLowerCase().includes("instance"));
			if (sf) { const v = sf.value; if (v && !v.isNull()) return v; }
		} catch { }
		return null;
	}
	function acField(obj: any, name: string): any {
		try {
			if (!obj || obj.isNull()) return null;
			const v = obj.field(name).value;
			if (v === null || v === undefined) return null;
			if (!v.isNull) return v;                        // primitives come back bare
			return v.isNull() ? null : v;
		} catch { return null; }
	}
	function tagOf(o: any): string { try { return String(o.class.name); } catch { return ""; } }
	function asTf(o: any): any {
		if (!o || o.isNull()) return null;
		try { return tagOf(o) === "Transform" ? o : o.method("get_transform", 0).invoke(); } catch { return null; }
	}
	function myNetPlayer(): any {
		if (!NetPlayerCls) return null;
		try { const p = NetPlayerCls.method("get_localPlayer").invoke(); return p && !p.isNull() ? p : null; } catch { return null; }
	}
	function handT(right: boolean): any {
		const inst = acInst();
		const tf = acField(inst, right ? "rightHandTransform" : "leftHandTransform");
		return tf && !tf.isNull() ? tf : null;
	}
	function headTAC(): any {
		const hc = acField(acInst(), "headCollider");
		if (!hc) return rig.head;
		try { return hc.method("get_transform").invoke(); } catch { return rig.head; }
	}
	function bodyT(): any {
		const bc = acField(acInst(), "bodyCollider");
		if (!bc) return null;
		try { return bc.method("get_transform").invoke(); } catch { return null; }
	}
	function posOfT(t: any): number[] | null { return t ? get3(t, "get_position") : null; }
	function isLocal(p: any): boolean { try { return !!(p && p.method("get_IsMine").invoke()); } catch { return false; } }
	function alive2(o: any): boolean { return alive(o); }

	/* ── frame budget ──────────────────────────────────────────────────────
	   Everything here runs inside the game's frame, on the render thread.
	   FindObjectsOfType is the expensive call in this game, and the tracer /
	   player / mob loops all want it, so it is cached and every heavy loop is
	   rate limited. Without this the suite alone eats the frame.            */

	const PERF = {
		players: [] as any[], playersAt: -1,
		tracerAt: -1, mobAt: -1, orbitAt: -1,
		spawnFrame: -1, spawnCount: 0,
		heavy: { playerCacheSecs: 0.25, tracersHz: 5, mobsHz: 4 },
	};
	const SPAWN_PER_FRAME = 14;             // a flood request cannot wedge the frame

	function allPlayersRaw(): any[] {
		const out: any[] = [];
		if (!NetPlayerCls) return out;
		for (const p of objectsOf(NetPlayerCls)) if (p && !isLocal(p)) out.push(p);
		return out;
	}
	function allPlayers(): any[] {
		if (timeAC - PERF.playersAt > PERF.heavy.playerCacheSecs) {
			PERF.playersAt = timeAC;
			PERF.players = allPlayersRaw();
		}
		return PERF.players;
	}
	function playerName(p: any): string {
		try { const n = p.method("get_displayName").invoke(); return String(n?.content ?? n ?? "?"); } catch { return "?"; }
	}
	function teleportMe(pos: any): void {
		const me = myNetPlayer();
		if (!me) return;
		try { selfRpc(() => me.method("RPC_Teleport").invoke(pos)); } catch (e) { errOnce("RPC_Teleport", e); }
	}

	/* ── input, read once per frame (XR first, then everything else) ──────── */

	const IN = {
		lp: false, ls: false, lt: false, lg: false, lstick: false,
		rp: false, rs: false, rt: false, rg: false, rstick: false,
		lx: 0, ly: 0, rx: 0, ry: 0,
	};
	const xrIn = { devices: null as any, usages: null as any, ok: false, tried: false, vec2: null as any, next: 0 };
	function xrSetup(): boolean {
		// retried, not latched: on the first frames the game is not in a room
		// yet and GetDeviceAtXRNode returns null, so a one-shot probe would
		// leave the whole suite input-dead for the session
		if (xrIn.ok) return true;
		const now = Date.now();
		if (now < xrIn.next) return false;
		xrIn.next = now + 2000;
		const asm = Il2Cpp.domain.tryAssembly("UnityEngine.XRModule")?.image ?? null;
		if (!asm) { if (!xrIn.tried) { acLog("no UnityEngine.XRModule - input falls back to OVRInput"); xrIn.tried = true; } return false; }
		try {
			if (!xrIn.devices) {
				xrIn.devices = asm.tryClass("UnityEngine.XR.InputDevices");
				xrIn.usages = asm.tryClass("UnityEngine.XR.CommonUsages");
			}
			if (xrIn.devices && xrIn.usages) {
				const d0 = xrIn.devices.method("GetDeviceAtXRNode", 1).invoke(4);
				const d1 = xrIn.devices.method("GetDeviceAtXRNode", 1).invoke(5);
				xrIn.ok = !!(d0 && !d0.isNull() && d1 && !d1.isNull());
			}
		} catch { xrIn.ok = false; }
		if (xrIn.ok && !xrIn.tried) { xrIn.tried = true; acLog("XR input: ready"); }
		return xrIn.ok;
	}
	function xrTryBool(dev: any, usage: string): boolean {
		try {
			const u = xrIn.usages.method("get_" + usage, 0).invoke();
			const out = Memory.alloc(1);                       // out params are raw pointers
			const ans = dev.method("TryGetFeatureValue", 2).invoke(u, out);
			const v = out.readU8() !== 0;
			try { Il2Cpp.free(out); } catch { }
			return !!ans && v;
		} catch { return false; }
	}
	function xrTryAxis2(dev: any): [number, number] {
		try {
			if (!xrIn.vec2) {
				const m = dev.method("TryGetFeatureValue", 2);
				const list = m.overloads ? m.overloads() : [m];
				for (const ov of list) {
					const ps = ov.parameters;
					if (ps.length === 2 && String(ps[1].type.name).includes("Vector2")) { xrIn.vec2 = ov; break; }
				}
			}
			if (!xrIn.vec2) return [0, 0];
			const u = xrIn.usages.method("get_primary2DAxis", 0).invoke();
			const out = Memory.alloc(8);
			const ans = xrIn.vec2.invoke(u, out);
			if (!ans) { try { Il2Cpp.free(out); } catch { } return [0, 0]; }
			const x = out.readFloat(), y = out.add(4).readFloat();
			try { Il2Cpp.free(out); } catch { }
			return [x, y];
		} catch { return [0, 0]; }
	}
	function pollInput(): void {
		let done = false;
		if (xrSetup()) {
			try {
				const L = xrIn.devices.method("GetDeviceAtXRNode", 1).invoke(4);
				const R = xrIn.devices.method("GetDeviceAtXRNode", 1).invoke(5);
				if (L && !L.isNull() && R && !R.isNull()) {
					IN.lp = xrTryBool(L, "primaryButton");   IN.ls = xrTryBool(L, "secondaryButton");
					IN.lg = xrTryBool(L, "gripButton");      IN.lt = xrTryBool(L, "triggerButton");
					IN.lstick = xrTryBool(L, "primary2DAxisClick");
					IN.rp = xrTryBool(R, "primaryButton");   IN.rs = xrTryBool(R, "secondaryButton");
					IN.rg = xrTryBool(R, "gripButton");      IN.rt = xrTryBool(R, "triggerButton");
					IN.rstick = xrTryBool(R, "primary2DAxisClick");
					const la = xrTryAxis2(L), ra = xrTryAxis2(R);
					IN.lx = la[0]; IN.ly = la[1]; IN.rx = ra[0]; IN.ry = ra[1];
					done = true;
				}
			} catch { /* device not up yet */ }
		}
		if (!done && ovr.btn) {                                  // OVR fallback
			IN.rp = ovrX();
			IN.rt = ovrRightTrigger() > TRIG_THRESH;
			const y = ovrRightStickY();
			if (Math.abs(y) > 0.2) IN.ry = y;
		}
	}

	/* ── look: fixed / random hue, saturation, scale on every spawn ───────── */

	const LOOK = {
		hue: ref(0), sat: ref(0), scale: ref(0),
		useHue: ref(false), useSat: ref(false), useScale: ref(false),
		randomHue: ref(false), randomSat: ref(false), randomScale: ref(false),
		hueSpread: ref(127), scaleMin: ref(20), scaleMax: ref(127),
	};
	function rolledLook(): { hue: number | null; sat: number | null; scale: number | null } {
		const r = (a: number, b: number) => Math.round(a + Math.random() * (b - a));
		const spread = Math.max(1, Math.min(127, LOOK.hueSpread.v));
		let hue: number | null = null, sat: number | null = null, scale: number | null = null;
		if (LOOK.randomHue.v) hue = r(-spread, spread); else if (LOOK.useHue.v) hue = LOOK.hue.v;
		if (LOOK.randomSat.v) sat = r(0, 127); else if (LOOK.useSat.v) sat = LOOK.sat.v;
		if (LOOK.randomScale.v) {
			const lo = Math.min(LOOK.scaleMin.v, LOOK.scaleMax.v), hi = Math.max(LOOK.scaleMin.v, LOOK.scaleMax.v);
			scale = r(lo, hi);
		} else if (LOOK.useScale.v) scale = LOOK.scale.v;
		return { hue, sat, scale };
	}

	/* ── the spawn engine ─────────────────────────────────────────────────
	   The ac.ts version had four half-working spawners, a duplicated
	   spawnItemAtPos, a delegate of the wrong type and a stale cached
	   PrefabGenerator instance (that is where the access violations came
	   from). One engine now, resolved fresh every call, with a documented
	   fallback chain and a deferred look pass.                              */

	const SP = {
		lastError: "" as string,
		ok: 0, fail: 0,
		itemSource: undefined as any,
		prefabCache: new Map<string, any>(),
		pending: [] as { obj: any; look: any; frame: number }[],
	};
	function pg(): any {
		try {
			if (!PrefabGen) return null;
			const i = PrefabGen.field("_instance").value;
			return i && !i.isNull() ? i : null;
		} catch { return null; }
	}
	function fusRunner(): any {
		const i = pg();
		if (!i) return null;
		try { const r = i.method("get_runner").invoke(); return r && !r.isNull() ? r : null; } catch { return null; }
	}
	function itemSpawnSource(): any {
		if (SP.itemSource !== undefined) return SP.itemSource;
		SP.itemSource = 0;
		try {
			const cls = acClass("AnimalCompany.ItemSpawnSource");
			for (const n of ["Debug", "Spawned", "Shop", "Chest", "Gift", "Default", "None", "Unknown"]) {
				try { const v = cls.field(n).value; if (v !== null && v !== undefined) { SP.itemSource = v; break; } } catch { }
			}
		} catch { }
		return SP.itemSource;
	}
	function gboOf(obj: any): any {
		if (!obj || !GBOCls) return null;
		try {
			const g = obj.method("GetComponent", 1).inflate(GBOCls).invoke();
			return g && !g.isNull() ? g : null;
		} catch { return null; }
	}
	function applyLook(gbo: any, look: any): boolean {
		if (!gbo || !look) return false;
		let hit = false;
		if (look.scale !== null) { try { gbo.method("set_scaleModifier").invoke(look.scale); hit = true; } catch { } }
		if (look.hue !== null)   { try { gbo.method("set_colorHue").invoke(look.hue); hit = true; } catch { } }
		if (look.sat !== null)   { try { gbo.method("set_colorSaturation").invoke(look.sat); hit = true; } catch { } }
		return hit;
	}
	function queueLook(obj: any, look: any): void {
		if (!obj || (look.hue === null && look.sat === null && look.scale === null)) return;
		SP.pending.push({ obj, look, frame: frameTickNo });
		if (SP.pending.length > 400) SP.pending.splice(0, SP.pending.length - 400);
	}
	function flushLooks(): void {
		if (!SP.pending.length) return;
		SP.pending = SP.pending.filter((e) => {
			try {
				if (!e.obj || e.obj.isNull()) return false;
				const gbo = gboOf(e.obj);
				if (gbo) { applyLook(gbo, e.look); return false; }
			} catch { }
			return frameTickNo - e.frame < 12;                    // components come up a frame or two late
		});
	}

	// every spawn in the suite funnels here, so one frame can never be flooded
	function spawnBudget(): boolean {
		if (PERF.spawnFrame !== frameTickNo) { PERF.spawnFrame = frameTickNo; PERF.spawnCount = 0; }
		return ++PERF.spawnCount <= SPAWN_PER_FRAME;
	}

	// One item, by id, whatever form of the name the game expects.
	function spawnItem(id: string, pos: any, rot: any = null, look: any = null): any {
		if (!PrefabGen || !pos) return null;
		if (!spawnBudget()) return null;
		const rotation = rot ?? identityAC;
		const bare = String(id).replace(/^item_prefab\//, "");
		const names = bare.startsWith("item_") ? [bare, "item_prefab/" + bare] : [bare, "item_" + bare, "item_prefab/" + bare];
		const src = itemSpawnSource();
		const nil = nullRef();

		for (const n of names) {
			let prefab: any = null;
			try {
				const p = PrefabGen.method("GetItemPrefab", 1).invoke(Il2Cpp.string(n));
				if (p && !p.isNull()) prefab = p;
			} catch { }

			if (prefab) {
				try {                                                     // the typed, authoritative path
					const r = PrefabGen.method("SpawnItem", 5)
						.overload("AnimalCompany.GrabbableItemPrefab", "UnityEngine.Vector3", "UnityEngine.Quaternion", "Fusion.NetworkRunner.OnBeforeSpawned", "AnimalCompany.ItemSpawnSource")
						.invoke(prefab, pos, rotation, nil, src);
					if (r && !r.isNull()) { SP.ok++; queueLook(r, look ?? rolledLook()); return r; }
				} catch { }
				try {
					const r = PrefabGen.method("SpawnItem", 4).invoke(prefab, pos, rotation, nil);
					if (r && !r.isNull()) { SP.ok++; queueLook(r, look ?? rolledLook()); return r; }
				} catch { }
			}
			try {                                                         // string path
				const r = PrefabGen.method("SpawnItem", 5)
					.overload("System.String", "UnityEngine.Vector3", "UnityEngine.Quaternion", "Fusion.NetworkRunner.OnBeforeSpawned", "AnimalCompany.ItemSpawnSource")
					.invoke(Il2Cpp.string(n), pos, rotation, nil, src);
				if (r && !r.isNull()) { SP.ok++; queueLook(r, look ?? rolledLook()); return r; }
			} catch { }
			try {
				const r = PrefabGen.method("SpawnItem", 4).invoke(Il2Cpp.string(n), pos, rotation, nil);
				if (r && !r.isNull()) { SP.ok++; queueLook(r, look ?? rolledLook()); return r; }
			} catch (e) { SP.lastError = "" + e; }
		}
		SP.fail++;
		return null;
	}

	// A world prefab (NetworkPrefabSheet entry) through Fusion, so every client sees it.
	function netPrefabObj(name: string): any {
		if (SP.prefabCache.has(name)) {
			const c = SP.prefabCache.get(name);
			if (c && !c.isNull()) return c;
			SP.prefabCache.delete(name);
		}
		// 1) the prefab sheet, which is what the game itself spawns from
		try {
			const sheet = acClass("AnimalCompany.NetworkPrefabSheet");
			const refs = sheet.method("get_globalRefs").invoke();
			if (refs && !refs.isNull()) {
				const no = refs.field(name).value;
				if (no && !no.isNull()) { SP.prefabCache.set(name, no); return no; }
			}
		} catch { }
		// 2) the runner's prefab table, exact name first
		const run = fusRunner();
		if (!run) return null;
		try {
			const src = run.field("_config").value.field("PrefabTable").value.field("_sources").value;
			const count = src.method("get_Count").invoke() as number;
			let loose: any = null;
			for (let i = 0; i < count; i++) {
				try {
					const s = src.method("get_Item").invoke(i);
					const desc = String(s.method("get_Description").invoke());
					const tail = desc.split(" ").pop() ?? desc;
					if (tail === name || desc.endsWith("/" + name) || desc.endsWith("/" + name + ".prefab")) {
						const no = s.method("WaitForResult").invoke();
						if (no && !no.isNull()) { SP.prefabCache.set(name, no); return no; }
					}
					if (!loose && desc.toLowerCase().includes(name.toLowerCase())) {
						const no = s.method("WaitForResult").invoke();
						if (no && !no.isNull()) loose = no;
					}
				} catch { }
			}
			if (loose) { SP.prefabCache.set(name, loose); return loose; }
		} catch (e) { SP.lastError = "" + e; }
		return null;
	}
	function zeroOf(t: any): any {
		if (t.class.isEnum || t.isPrimitive) return 0;
		if (!t.class.isValueType) return nullRef();
		const f = t.class.fields.filter((x: any) => !x.isStatic);
		return f.length === 0 ? 0 : f.map((x: any) => zeroOf(x.type));
	}
	function nullableOf(nt: any, value: any, has: boolean): any {
		return nt.class.fields.filter((f: any) => !f.isStatic).map((f: any) => {
			const n = String(f.name).toLowerCase();
			if (n.includes("hasvalue")) return has ? 1 : 0;
			if (n === "value") return has ? value : zeroOf(f.type);
			return zeroOf(f.type);
		});
	}
	function flatValue(t: any, v: any): any {
		if (typeof v === "boolean") return v ? 1 : 0;
		if (v instanceof Il2Cpp.ValueType) {
			return t.class.fields.filter((f: any) => !f.isStatic).map((f: any) => flatValue(f.type, f.bind(v).value));
		}
		return v;
	}
	function netSpawn(name: string, pos: any, rot: any): any {
		if (!spawnBudget()) return null;
		const run = fusRunner();
		const no = netPrefabObj(name);
		if (!run || !no) { SP.fail++; return null; }
		try {
			let spawnM: any = null;
			for (const ov of run.method("Spawn").overloads()) {
				const p = ov.parameters;
				if (ov.isGeneric || p.length !== 6) continue;
				if (!String(p[0].type.name).includes("Fusion.NetworkObject")) continue;
				if (!String(p[1].type.name).includes("Vector3")) continue;
				spawnM = ov; break;
			}
			if (!spawnM) return null;
			const pa = nullableOf(spawnM.parameters[1].type, flatValue(spawnM.parameters[1].type, pos), true);
			const ra = nullableOf(spawnM.parameters[2].type, flatValue(spawnM.parameters[2].type, rot ?? identityAC), true);
			const aa = nullableOf(spawnM.parameters[3].type, 0, false);
			const oa = spawnM.parameters[4].type.class.isValueType ? zeroOf(spawnM.parameters[4].type) : nullRef();
			const r = spawnM.bind(run).invoke(no, pa, ra, aa, oa, 0);
			if (r && !r.isNull()) SP.ok++;
			return r;
		} catch (e) { SP.lastError = "" + e; SP.fail++; return null; }
	}

	/* ── mobs ─────────────────────────────────────────────────────────────
	   The ac.ts mob path tried a "mob_prefab/" item id (never resolves), then
	   an enum it built wrong. This one uses MobID + SpawnMob, unblocks the
	   validator, and keeps the list it spawned so "stay" can re-drive it.   */

	const MOBS: { name: string; id: number }[] = [
		{ name: "Angler", id: 1 }, { name: "AnglerMad", id: 2 }, { name: "Armstrong", id: 3 }, { name: "ArmstrongMad", id: 4 },
		{ name: "Banshee", id: 5 }, { name: "Bomb", id: 6 }, { name: "Bomber", id: 7 }, { name: "BomberFlashbang", id: 8 },
		{ name: "BomberMad", id: 9 }, { name: "Chicken", id: 10 }, { name: "Cyst", id: 11 }, { name: "FakeGorilla", id: 12 },
		{ name: "BigHead", id: 13 }, { name: "RedGreen", id: 14 }, { name: "Phantom", id: 15 }, { name: "EvilEye", id: 16 },
		{ name: "GiantThrower", id: 17 }, { name: "RedGreenMad", id: 18 }, { name: "Spider", id: 19 }, { name: "FlyingSwarm", id: 20 },
		{ name: "NextBot", id: 21 }, { name: "Segway", id: 22 }, { name: "NextBotStatic", id: 23 }, { name: "EvilEyePinata", id: 24 },
		{ name: "EvilEyePinataLarge", id: 25 }, { name: "Lanky", id: 26 }, { name: "Blob", id: 27 }, { name: "Cutie", id: 28 },
		{ name: "SpiderCave", id: 29 }, { name: "ForestMob", id: 30 }, { name: "Mimic", id: 31 }, { name: "GraveyardBoss", id: 32 },
		{ name: "Ringmaster", id: 33 }, { name: "Puppet", id: 34 }, { name: "PolypMass", id: 35 }, { name: "RobotDog", id: 36 },
		{ name: "Shadow", id: 37 }, { name: "Heart", id: 38 }, { name: "Slimey", id: 39 }, { name: "ShadowBoss", id: 40 },
		{ name: "BigShark", id: 41 }, { name: "EdenZombie", id: 42 }, { name: "Skinwalker", id: 43 }, { name: "YinWorm", id: 44 },
		{ name: "YangWorm", id: 45 }, { name: "ArmstrongSpace", id: 46 }, { name: "Smiley", id: 47 },
		{ name: "MurderBunnyController", id: 48 }, { name: "MurderRabbitController", id: 49 },
		{ name: "SmileyController_Floating", id: 50 }, { name: "SlimeyController", id: 51 },
	];
	const MOBSTATE = {
		index: 0,
		stay: false,
		tracked: [] as { name: string; id: number; obj: any; pos: any; rot: any; at: number }[],
	};
	let validatorOpen = false;
	function mobValidatorBypass(): void {
		if (validatorOpen) return;
		try { acClass("AnimalCompany.MobSpawnValidator").method("IsMobAllowed", 1).implementation = () => true; validatorOpen = true; }
		catch { /* class renamed between builds; the enum path still works */ }
	}
	function mobEnum(name: string): any {
		try {
			const raw = String(name).replace(/^mob_prefab\//, "");
			for (const n of [raw, raw.replace(/_?Controller$/, "")]) {
				try { const v = acClass("AnimalCompany.MobID").field(n).value; if (v !== null && v !== undefined) return v; } catch { }
			}
		} catch { }
		return null;
	}
	function spawnMobAt(entry: { name: string; id: number }, pos: any, rot: any = null): any {
		if (!PrefabGen || !pos) return null;
		mobValidatorBypass();
		const rotation = rot ?? identityAC;
		const ev = mobEnum(entry.name);
		if (ev !== null) {
			for (const argc of [5, 4]) {
				try {
					const m = PrefabGen.method("SpawnMob", argc);
					const r = argc === 5
						? m.invoke(ev, pos, rotation, nullRef(), Il2Cpp.string("mod"))
						: m.invoke(ev, pos, rotation, nullRef());
					if (r && !r.isNull()) {
						MOBSTATE.tracked.push({ name: entry.name, id: entry.id, obj: r, pos, rot: rotation, at: timeNow() });
						SP.ok++;
						return r;
					}
				} catch (e) { SP.lastError = "mob " + entry.name + ": " + e; }
			}
		}
		const r = netSpawn("mob_prefab/" + entry.name, pos, rotation) ?? netSpawn(entry.name, pos, rotation);
		if (r) MOBSTATE.tracked.push({ name: entry.name, id: entry.id, obj: r, pos, rot: rotation, at: timeNow() });
		return r;
	}

	/* ── platforms (ac.ts threw "Function not implemented" here) ─────────── */

	const cubeMat = { shader: null as any };
	function platform(pos: number[], size: number[], color: number[]): any {
		try {
			const go = GameObject.method("CreatePrimitive", 1).invoke(3);          // Cube
			const t = go.method("get_transform").invoke();
			t.method("set_position").invoke(v3(pos[0], pos[1], pos[2]));
			t.method("set_localScale").invoke(v3(size[0], size[1], size[2]));
			try {
				if (!cubeMat.shader) cubeMat.shader = Shader.method("Find").invoke(Il2Cpp.string("Sprites/Default"));
				const r = getComp(go, Renderer);
				if (r) {
					const mat = r.method("get_material").invoke();
					if (cubeMat.shader && !cubeMat.shader.isNull()) mat.method("set_shader").invoke(cubeMat.shader);
					mat.method("set_color").invoke(col(color[0], color[1], color[2], color[3]));
				}
			} catch { }
			return keep(go);
		} catch (e) { errOnce("platform", e); return null; }
	}

	/* ── soundboard ───────────────────────────────────────────────────────
	   .wav → decoded here in JS → AudioClip.Create/SetData → pushed through
	   the local Photon Voice recorder, which is what makes other players
	   hear it (the "server sided" half). Everything is restored afterwards,
	   so your mic comes back on its own.                                    */

	const SB = {
		dir: "/sdcard/Android/data/woosterGames.animalCompany/files/sounds",
		files: [] as string[],
		index: 0,
		volume: ref(1),
		server: ref(true),
		monitor: ref(true),
		echo: ref(false),
		cache: new Map<string, any>(),
		status: "" as string,
		scanned: false,
		playing: null as any,
		restoreAt: 0,
	};
	function sbRefresh(): string {
		try {
			const Directory = Il2Cpp.corlib.class("System.IO.Directory");
			const exists = Directory.method("Exists", 1).invoke(Il2Cpp.string(SB.dir));
			if (!exists) {
				try { Directory.method("CreateDirectory", 1).invoke(Il2Cpp.string(SB.dir)); } catch { }
				SB.files = [];
				SB.status = "created " + SB.dir + " - drop .wav files in it and hit Reload";
				return SB.status;
			}
			const arr = Directory.method("GetFiles", 2).invoke(Il2Cpp.string(SB.dir), Il2Cpp.string("*.wav"));
			const out: string[] = [];
			const n = arr ? arr.length : 0;
			for (let i = 0; i < n; i++) {
				try {
					const s = arr.get(i);
					const full = String(s?.content ?? s ?? "");
					if (full) out.push(full);
				} catch { }
			}
			out.sort();
			SB.files = out;
			if (SB.index >= out.length) SB.index = 0;
			SB.status = out.length + " .wav file(s) in " + SB.dir;
			acLog(SB.status);
			return SB.status;
		} catch (e) {
			SB.status = "scan failed: " + e;
			acLog(SB.status);
			return SB.status;
		}
	}
	function readBytes(path: string): { ptr: any; len: number } | null {
		try {
			const File = Il2Cpp.corlib.class("System.IO.File");
			const arr = File.method("ReadAllBytes", 1).invoke(Il2Cpp.string(path));
			if (!arr) return null;
			const len = arr.length as number;
			if (!len) return null;
			let base: any = null;
			try { base = arr.elements.handle; } catch { }
			if (!base) {
				// array header: klass(ptr) + monitor(ptr) + bounds(ptr) + max_length(ptr)
				base = arr.handle.add(Process.pointerSize * 4);
			}
			return { ptr: base, len };
		} catch (e) { SB.status = "read failed: " + e; return null; }
	}
	// RIFF/WAVE → interleaved float samples. Handles PCM 8/16/24/32 and float32.
	function decodeWav(ptr: any, len: number): { rate: number; channels: number; data: Float32Array } | null {
		try {
			const bytes = new Uint8Array(ptr.readByteArray(len) as ArrayBuffer);
			const dv = new DataView(bytes.buffer);
			const tag = (o: number) => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
			if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;
			let o = 12, fmt: any = null, dataOff = -1, dataLen = 0;
			while (o + 8 <= bytes.length) {
				const id = tag(o), size = dv.getUint32(o + 4, true);
				if (id === "fmt ") {
					fmt = {
						format: dv.getUint16(o + 8, true),
						channels: dv.getUint16(o + 10, true),
						rate: dv.getUint32(o + 12, true),
						bits: dv.getUint16(o + 22, true),
					};
				} else if (id === "data") { dataOff = o + 8; dataLen = size; break; }
				o += 8 + size + (size & 1);
			}
			if (!fmt || dataOff < 0) return null;
			if (dataOff + dataLen > bytes.length) dataLen = bytes.length - dataOff;
			const ch = Math.max(1, fmt.channels | 0), bits = fmt.bits | 0, fmtTag = fmt.format | 0;
			const bytesPer = bits >> 3;
			if (bytesPer < 1) { SB.status = "unsupported wav bit depth: " + bits; return null; }
			const frames = Math.floor(dataLen / (bytesPer * ch));
			const out = new Float32Array(frames * ch);
			for (let f = 0; f < frames; f++) {
				for (let c = 0; c < ch; c++) {
					const p = dataOff + (f * ch + c) * bytesPer;
					let v = 0;
					if (fmtTag === 3 && bits === 32) v = dv.getFloat32(p, true);
					else if (bits === 8) v = (dv.getUint8(p) - 128) / 128;
					else if (bits === 16) v = dv.getInt16(p, true) / 32768;
					else if (bits === 24) {
						const raw = dv.getUint8(p) | (dv.getUint8(p + 1) << 8) | (dv.getUint8(p + 2) << 16);
						v = ((raw & 0x800000) ? raw - 0x1000000 : raw) / 8388608;
					} else if (bits === 32) v = dv.getInt32(p, true) / 2147483648;
					out[f * ch + c] = v;
				}
			}
			return { rate: fmt.rate, channels: ch, data: out };
		} catch (e) { SB.status = "decode failed: " + e; return null; }
	}
	function clipFromWav(path: string): any {
		if (SB.cache.has(path)) {
			const c = SB.cache.get(path);
			if (c && !c.isNull()) return c;
			SB.cache.delete(path);
		}
		if (!AudioClipCls) { SB.status = "no AudioClip class in this build"; return null; }
		const raw = readBytes(path);
		if (!raw) return null;
		const wav = decodeWav(raw.ptr, raw.len);
		try { Il2Cpp.free(raw.ptr); } catch { }              // the bytes are copied into the clip; free them
		if (!wav || !wav.data.length) { SB.status = "not a readable .wav: " + path; return null; }
		try {
			const frames = Math.floor(wav.data.length / wav.channels);
			const name = path.split("/").pop() ?? "clip";
			const clip = AudioClipCls.method("Create", 5).invoke(Il2Cpp.string(name), frames, wav.channels, wav.rate, false);
			if (!clip || clip.isNull()) { SB.status = "AudioClip.Create refused"; return null; }
			const FloatArr = Il2Cpp.corlib.class("System.Single");
			const arr = rawArray(FloatArr, wav.data.length, wav.data.buffer as ArrayBuffer);
			let set = false;
			try { clip.method("SetData", 2).invoke(arr, 0); set = true; } catch { }
			if (!set) { try { clip.method("SetData", 1).invoke(arr); set = true; } catch { } }
			if (!set) { SB.status = "AudioClip.SetData refused (stripped?)"; return null; }
			const kept = protectAsset(clip);
			SB.cache.set(path, kept);
			SB.status = "loaded " + name + " (" + (frames / wav.rate).toFixed(2) + "s, " + wav.rate + "Hz, " + wav.channels + "ch)";
			return kept;
		} catch (e) { SB.status = "clip build failed: " + e; return null; }
	}
	function recorder(): any {
		const np = myNetPlayer();
		if (!np) return null;
		return acField(np, "_recorder");
	}
	function sbRestoreMic(): void {
		const rec = recorder();
		if (!rec) return;
		try { rec.method("set_SourceType", 1).invoke(0); } catch { }
		try { rec.method("set_AudioClip", 1).invoke(null); } catch { }
		try { rec.method("set_DebugEchoMode", 1).invoke(!!SB.echo.v); } catch { }
		try { rec.method("RestartRecording", 0).invoke(); } catch { }
	}
	function sbStop(): void {
		SB.restoreAt = 0;
		sbRestoreMic();
		SB.playing = null;
		SB.status = "stopped";
	}
	function sbPlay(path: string | null = null, forceLocal = false): string {
		const file = path ?? SB.files[SB.index];
		if (!file) { SB.status = "no .wav selected - put files in the folder and Reload"; return SB.status; }
		const clip = clipFromWav(file);
		if (!clip) return SB.status;
		const length = (() => { try { return clip.method("get_length", 0).invoke() as number; } catch { return 3; } })();
		SB.playing = clip;

		if (SB.monitor.v) {                                       // you hear it too
			try {
				if (!audioManager) {
					audioManager = newGO("2DAudioMgr");
					if (AudioSourceCls) { try { addComp(audioManager, AudioSourceCls); } catch { } }
				}
				const src = AudioSourceCls ? getComp(audioManager, AudioSourceCls) : null;
				if (src) {
					src.method("set_spatialBlend", 1).invoke(0);
					src.method("set_volume", 1).invoke(SB.volume.v);
					src.method("PlayOneShot", 1).invoke(clip);
				}
			} catch (e) { errOnce("soundboard monitor", e); }
		}
		if (SB.server.v && !forceLocal) {                          // everyone hears it
			const rec = recorder();
			if (!rec) { SB.status = "loaded, but no voice recorder (not in a room?)"; return SB.status; }
			const wasEcho = (() => { try { return !!rec.method("get_DebugEchoMode", 0).invoke(); } catch { return false; } })();
			try {
				rec.method("set_SourceType", 1).invoke(1);         // 1 = AudioClip
				rec.method("set_AudioClip", 1).invoke(clip);
				rec.method("set_DebugEchoMode", 1).invoke(!!SB.echo.v);
				rec.method("RestartRecording", 0).invoke();
				SB.restoreAt = Date.now() + Math.max(200, length * 1000) + 250;
				SB.status = "playing to the room: " + file.split("/").pop();
			} catch (e) {
				SB.status = "voice push failed: " + e;
			} finally {
				// the clip either started or it didn't - put the recorder back the
				// moment it says it is done, so the mic is never left on a clip
				if (!SB.restoreAt) {
					try { rec.method("set_SourceType", 1).invoke(0); } catch { }
					try { rec.method("set_AudioClip", 1).invoke(null); } catch { }
					try { rec.method("set_DebugEchoMode", 1).invoke(wasEcho); } catch { }
					try { rec.method("RestartRecording", 0).invoke(); } catch { }
				}
			}
		} else {
			SB.status = "playing locally: " + file.split("/").pop();
		}
		return SB.status;
	}

	/* ── whitelist (shared by every targeting gun) ───────────────────────── */

	const WL = { on: ref(true), tokens: [] as string[], targets: {} as { [k: string]: any } };
	function wlToken(p: any): string {
		const bits: string[] = [];
		for (const m of ["get_playerId", "get_displayName", "get_name"]) {
			try { const v = p.method(m).invoke(); const s = String(v?.content ?? v ?? "").trim(); if (s) bits.push(s.toLowerCase()); } catch { }
		}
		try { const v = p.field("_playerId").value; const s = String(v?.content ?? v ?? "").trim(); if (s) bits.push(s.toLowerCase()); } catch { }
		return bits[0] ?? "";
	}
	function wlHas(p: any): boolean {
		if (!WL.on.v) return false;
		const t = wlToken(p);
		return !!t && WL.tokens.indexOf(t) >= 0;
	}
	function wlAdd(p: any): string {
		const t = wlToken(p);
		if (t && WL.tokens.indexOf(t) < 0) WL.tokens.push(t);
		return t || "?";
	}
	function wlRemove(p: any): string {
		const t = wlToken(p);
		WL.tokens = WL.tokens.filter((x) => x !== t);
		return t || "?";
	}
	// every hostile action goes through here
	function mayHit(p: any): boolean {
		return !!p && !isLocal(p) && !wlHas(p);
	}

	/* ── targeting: one ray, every gun uses it ───────────────────────────── */

	let physRayAll: any = null;
	function gunRay(): { hit: any; point: any; player: any; obj: any } | null {
		const hand = handT(true) ?? handT(false);
		const p = posOfT(hand);
		if (!hand || !p) return null;
		const f = get3(hand, "get_forward");
		if (!f) return null;
		let best: any = null, bestD = Infinity, bestPoint: any = null;
		try {
			if (!physRayAll) {
				physRayAll = Physics.method("RaycastAll").overload("UnityEngine.Vector3", "UnityEngine.Vector3", "System.Single", "System.Int32");
			}
			const hits = physRayAll.invoke(v3(p[0], p[1], p[2]), v3(f[0], f[1], f[2]), 256, -1);
			const n = hits ? hits.length : 0;
			for (let i = 0; i < n; i++) {
				const h = hits.get(i);
				if (!h || h.isNull()) continue;
				const pt = h.method("get_point").invoke();
				const d = Vector3.method("Distance", 2).invoke(pt, v3(p[0], p[1], p[2])) as number;
				if (d < 0.1 || d >= bestD) continue;
				bestD = d; best = h; bestPoint = pt;
			}
		} catch (e) { errOnce("raycast", e); }
		if (!best) return null;
		let player: any = null, obj: any = null;
		try {
			const col = best.method("get_collider").invoke();
			if (col && !col.isNull()) {
				player = col.method("GetComponentInParent", 0).inflate(NetPlayerCls).invoke();
				if (player && player.isNull()) player = null;
				obj = col.method("GetComponentInParent", 0).inflate(GBOCls).invoke();
				if (obj && obj.isNull()) obj = null;
			}
		} catch { }
		return { hit: best, point: bestPoint, player, obj };
	}
	function gunPlayer(): any {
		const g = gunRay();
		if (!g || !g.player || !mayHit(g.player)) return null;
		return g.player;
	}
	// the nearest player to a point, for "grab" style mods
	function nearestPlayer(maxDist: number): any {
		let best: any = null, bestD = maxDist;
		const hp = posOfT(headTAC());
		if (!hp) return null;
		for (const p of allPlayers()) {
			const pp = posOfT(p.method("get_transform").invoke());
			if (!pp) continue;
			const d = Math.hypot(pp[0] - hp[0], pp[1] - hp[1], pp[2] - hp[2]);
			if (d < bestD) { bestD = d; best = p; }
		}
		return best;
	}
	function timeNow(): number {
		try { return asmCore.tryClass("UnityEngine.Time").method("get_time", 0).invoke() as number; }
		catch { return Date.now() / 1000; }
	}

	// one shared clock, so every mod agrees on the frame number
	let frameTickNo = 0, dtAC = 0, timeAC = 0;

	/* ── state the mods remember between frames ──────────────────────────── */

	const AC = {
		itemIndex: 0, mobIndex: 0, prefabIndex: 0, prefabCount: 1, sfxIndex: 44,
		gunPlayerIndex: 0, gunPlayerName: "none",
		// toggles
		fly: ref(false), flySpeed: ref(12), noclip: ref(false), sizeChanger: ref(false),
		invincible: ref(false), infAmmo: ref(false), rapidFire: ref(false),
		noShotgunCd: ref(false), noLaserHeat: ref(false), infLaserRange: ref(false),
		infSell: ref(false), allowAnySlot: ref(false), stashAllowMoves: ref(false),
		stashDupe: ref(false), backpackDupe: ref(false), ejectAmount: ref(10),
		localButtonSounds: ref(true), buttonNotifications: ref(true),
		fullbright: ref(false), tracers: ref(false), tracersMobs: ref(false),
		stayMobs: ref(false), orbit: ref(false), spiral: ref(false), platformGrip: ref(false),
		jellySelf: ref(false), jellyAmount: ref(1), headSize: ref(5), negativeHead: ref(false),
		micEcho: ref(false), goodMic: ref(false), freezeVel: ref(false),
	};
	const ACX = {
		gunSpawn: ref(false), gunPrefab: ref(false), gunMob: ref(false),
	};
	let buttonsClicked: number = 0;

	/* ── world prefab list, straight from the game's own sheet ───────────── */
	function prefabNames(): string[] {
		const out: string[] = [];
		try {
			const sheet = acClass("AnimalCompany.NetworkPrefabSheet");
			const refs = sheet.method("get_globalRefs").invoke();
			const fields = refs.class.fields || [];
			for (const f of fields) {
				if (f.isStatic) continue;
				const n = String(f.name);
				if (!n || n.indexOf("<") === 0) continue;
				out.push(n);
			}
		} catch (e) { acLog("prefab list unavailable: " + e); }
		AC.prefabCount = Math.max(1, out.length);
		return out;
	}
	let PREFABS: string[] = [];
	function prefabName(): string {
		if (!PREFABS.length) PREFABS = prefabNames();
		if (!PREFABS.length) return "";
		AC.prefabIndex = ((AC.prefabIndex % PREFABS.length) + PREFABS.length) % PREFABS.length;
		return PREFABS[AC.prefabIndex];
	}
	function cyclePrefab(d: number): void {
		if (!PREFABS.length) PREFABS = prefabNames();
		if (!PREFABS.length) return;
		AC.prefabIndex = (AC.prefabIndex + d + PREFABS.length * 8) % PREFABS.length;
		notify("prefab: " + PREFABS[AC.prefabIndex]);
	}
	function cycleItem(d: number): void {
		AC.itemIndex = (AC.itemIndex + d + ITEMS.length * 8) % ITEMS.length;
		ITEMS_INDEX.v = AC.itemIndex;                           // keep the combo in step
		notify("item: " + ITEMS[AC.itemIndex]);
	}
	function cycleMob(d: number): void {
		AC.mobIndex = (AC.mobIndex + d + MOBS.length * 8) % MOBS.length;
		MOB_INDEX.v = AC.mobIndex;
		notify("mob: " + MOBS[AC.mobIndex].name);
	}

	/* ── item / world prefab ids ─────────────────────────────────────────── */

	const ITEMS: string[] = [
		"item_ac_cola", "item_alien_cube", "item_precision_rifle", "item_rifle_ammo", "item_alienblaster", "item_alphablade",
		"item_ampbattery", "item_ampbattery_mega", "item_anti_gravity_grenade", "item_apescalibur", "item_apple", "item_arena_pistol",
		"item_arena_shotgun", "item_arrow", "item_arrow_bomb", "item_arrow_heart", "item_arrow_lightbulb", "item_arrow_teleport",
		"item_axe", "item_axe_blood", "item_backpack", "item_backpack_black", "item_backpack_dragon", "item_backpack_fish",
		"item_backpack_gold", "item_backpack_green", "item_backpack_large_base", "item_backpack_large_basketball", "item_backpack_large_clover",
		"item_backpack_monkey", "item_backpack_pink", "item_backpack_realistic", "item_backpack_small_base", "item_backpack_space",
		"item_backpack_white", "item_backpack_with_flashlight", "item_backpack_frog", "item_bait_beetle", "item_bait_fly",
		"item_bait_glowworm", "item_bait_magmar_ball", "item_bait_monke", "item_bait_mouse_trap", "item_bait_sardine", "item_bait_shell",
		"item_bait_starfish", "item_bait_wallet", "item_balloon", "item_balloon_heart", "item_balloon_smiley", "item_bamboo_fishing_rod",
		"item_banana", "item_banana_chips", "item_baseball_bat", "item_basic_fishing_rod", "item_batterycell_hydra", "item_beans",
		"item_big_cup", "item_bighead_larva", "item_bloodlust_vial", "item_blox_cube", "item_blox_moon", "item_blox_sphere",
		"item_blox_star", "item_blox_triangle", "item_boombox", "item_boombox_fishing", "item_boombox_neon", "item_boomerang",
		"item_box_fan", "item_brain_chunk", "item_brainslug_blue", "item_brainslug_green", "item_brainslug_pink", "item_brick",
		"item_broccoli_grenade", "item_broccoli_shrink_grenade", "item_broom", "item_broom_halloween", "item_bubble_gun", "item_bubble_staff",
		"item_burrito", "item_butcherpipe", "item_butcherpipe_blood", "item_butcherspear", "item_butchersword", "item_butchersword_blood",
		"item_calculator", "item_cardboard_box", "item_cardboard_dragon_body", "item_cardboard_dragon_head", "item_carrot", "item_castle_archway",
		"item_castle_awning", "item_castle_door", "item_castle_roof_topper", "item_castle_steps", "item_castle_tower", "item_castle_turret_topper",
		"item_castle_wall", "item_ceo_plaque", "item_chakra", "item_clapper", "item_cluster_grenade", "item_coconut_shell", "item_cola",
		"item_cola_large", "item_company_ration", "item_company_ration_heal", "item_cracker", "item_crate", "item_crossbow", "item_crossbow_heart",
		"item_crossbow_vampirehunter", "item_crowbar", "item_crowbar_blood", "item_crowbar_gold", "item_cube_frame", "item_cubetrident",
		"item_cutie_dead", "item_d20", "item_deadmans_draw", "item_deadmans_draw_card", "item_deadmans_draw_card_comedy_drama",
		"item_deadmans_draw_comedy_drama", "item_deck_of_chances", "item_deck_of_chances_card", "item_demon_sword", "item_disc",
		"item_disposable_camera", "item_dna_vial", "item_dragons_claw", "item_drill", "item_drill_fists", "item_drill_galaxy",
		"item_drill_neon", "item_dwarven_hammer", "item_dwarven_hammer_blood", "item_dynamite", "item_dynamite_cube", "item_easter_egg",
		"item_egg", "item_egg_easter_blue", "item_egg_easter_red", "item_egg_easter_yellow", "item_electrical_tape", "item_energy_axe",
		"item_energy_sword_dual", "item_energy_sword_green", "item_energy_sword_red", "item_eraser", "item_eye_googly", "item_film_reel",
		"item_finger_board", "item_fish_anglerfish", "item_fish_big_shark", "item_fish_boomfish", "item_fish_boot", "item_fish_bottled_message",
		"item_fish_carp", "item_fish_chewna", "item_fish_clam_hookshot", "item_fish_cowfish", "item_fish_crappie", "item_fish_crispie",
		"item_fish_cube", "item_fish_diamond_jade_koi", "item_fish_dollar_bill", "item_fish_dragonfish", "item_fish_fishsword",
		"item_fish_ghost_sword", "item_fish_gold_fish", "item_fish_hydracarp", "item_fish_irontusk", "item_fish_kissy",
		"item_fish_license_plate", "item_fish_magma_carp", "item_fish_nebula_fish", "item_fish_nutfish", "item_fish_pufferfish",
		"item_fish_rainbow_trout", "item_fish_redacted", "item_fish_rotten_fish", "item_fish_salmon", "item_fish_salmonster",
		"item_fish_scaldfish", "item_fish_seahorse", "item_fish_seamine", "item_fish_shellfish_shield", "item_fish_spicy_salmon",
		"item_fish_teeth", "item_fish_triclops", "item_fish_tuna", "item_fish_yellowcake", "item_fishing_terminal_bait_button",
		"item_flamethrower", "item_flamethrower_skull", "item_flamethrower_skull_blood", "item_flamethrower_skull_ruby", "item_flaregun",
		"item_flashbang", "item_flashlight", "item_flashlight_galaxy", "item_flashlight_mega", "item_flashlight_red",
		"item_flipflop_realistic", "item_floppy3", "item_floppy5", "item_football", "item_four_leaf_clover",
		"item_four_leaf_clover_gold", "item_four_leaf_radar", "item_friend_launcher", "item_frying_pan", "item_fungi_blue",
		"item_fungi_red", "item_gameboy", "item_glitched_banana", "item_glowing_fishing_rod", "item_glowstick", "item_goldbar",
		"item_goldcoin", "item_goop", "item_goopfish", "item_grappling_hook", "item_grapplinghook", "item_great_sword",
		"item_great_sword_galaxy", "item_grenade", "item_grenade_gold", "item_grenade_launcher", "item_grimstaff", "item_guided_boomerang",
		"item_hammer_candy_cane", "item_harddrive", "item_hatchet", "item_hawaiian_drum", "item_healpack", "item_heart_chunk",
		"item_heart_gun", "item_heartchocolatebox", "item_hermes_staff", "item_hh_key", "item_hookshot", "item_hookshot_clam",
		"item_hookshot_galaxy", "item_hookshot_gold", "item_hookshot_sword", "item_hot_cocoa", "item_hoverpad", "item_hoverpad_galaxy",
		"item_hydra", "item_impulse_grenade", "item_jetpack", "item_joystick", "item_joystick_inv_y", "item_katana_big",
		"item_katana_medium", "item_keycard", "item_lance", "item_landmine", "item_landmine_bee", "item_lantern_cny",
		"item_large_banana", "item_lava_fishing_rod", "item_love_grenade", "item_mage_pirate_sword", "item_mannequin_arm",
		"item_mannequin_arm_left", "item_mannequin_arm_right", "item_mannequin_head", "item_mannequin_leg", "item_mannequin_leg_left",
		"item_mannequin_leg_right", "item_mannequin_torso", "item_marshmallow_bunny_bomb", "item_megaphone", "item_metal_ball",
		"item_metal_ball_easter", "item_metal_ball_xmas", "item_metal_plate", "item_metal_plate_small", "item_metal_plate_xmas",
		"item_metal_rod", "item_metal_rod_curved", "item_metal_rod_easter", "item_metal_rod_small", "item_metal_rod_xmas",
		"item_metal_triangle", "item_midipad", "item_midipad_animal", "item_mining_laser", "item_mining_laser_blood",
		"item_mining_laser_orange", "item_module_blast_1", "item_module_blast_2", "item_module_blast_3", "item_module_boost_1",
		"item_module_boost_2", "item_module_boost_3", "item_module_gravity_1", "item_module_gun_1", "item_module_gun_2",
		"item_module_gun_3", "item_module_hull_1", "item_module_hull_2", "item_module_hull_3", "item_module_joust_1",
		"item_module_joust_2", "item_module_joust_3", "item_module_laser_1", "item_module_laser_2", "item_module_laser_3",
		"item_module_minigun_1", "item_module_minigun_2", "item_module_minigun_3", "item_module_stasis_1", "item_module_tractor_beam_1",
		"item_momboss_box", "item_moneygun", "item_moonhorror_key", "item_moonrock", "item_moonrock_cheesy", "item_moonrock_friend",
		"item_motor", "item_mountain_key", "item_mug", "item_needle", "item_nut", "item_nut_drop", "item_ogre_hands", "item_orange",
		"item_ore_copper_l", "item_ore_copper_m", "item_ore_copper_s", "item_ore_gold_l", "item_ore_gold_m", "item_ore_gold_s",
		"item_ore_hell", "item_ore_silver_l", "item_ore_silver_m", "item_ore_silver_s", "item_painting_canvas", "item_paperpack",
		"item_pelican_case", "item_pennant_spring", "item_pickaxe", "item_pickaxe_cny", "item_pickaxe_cube", "item_pickaxe_realistic",
		"item_pickaxe_realistic_galaxy", "item_pickaxe_spacedwarf", "item_pickaxe_spacedwarf_blood", "item_pinata_bat", "item_pineapple",
		"item_pipe", "item_pistol_dragon", "item_piston", "item_plank", "item_plank_easter", "item_plate_round", "item_plunger",
		"item_pogostick", "item_police_baton", "item_popcorn", "item_portable_safe_zone", "item_portable_teleporter",
		"item_prop_scanner", "item_prune_juice", "item_pumpkin_bomb", "item_pumpkin_pie", "item_pumpkinjack", "item_pumpkinjack_small",
		"item_quest_gy_skull", "item_quest_gy_skull_special", "item_quest_hlal_brain", "item_quest_hlal_eyeball", "item_quest_hlal_flesh",
		"item_quest_hlal_heart", "item_quest_key_graveyard", "item_quest_vhs", "item_quiver", "item_quiver_heart", "item_radiation_gun",
		"item_radioactive_broccoli", "item_radioactive_fishing_rod", "item_randombox_mobloot_big", "item_randombox_mobloot_medium",
		"item_randombox_mobloot_small", "item_randombox_mobloot_weapons", "item_randombox_mobloot_weapons_big", "item_randombox_mobloot_zombie",
		"item_randombox_modules", "item_rare_card", "item_remote_controller", "item_repair_wrench", "item_revolver", "item_revolver_ammo",
		"item_revolver_gold", "item_ring_buoy", "item_ringmaster_staff", "item_robo_monke", "item_robot_arm_left",
		"item_robot_arm_left_galaxy", "item_robot_arm_right", "item_robot_arm_right_galaxy", "item_robot_head", "item_rope",
		"item_rpg", "item_rpg_ammo", "item_rpg_ammo_egg", "item_rpg_ammo_shoe", "item_rpg_ammo_spear", "item_rpg_cny", "item_rpg_easter",
		"item_rpg_shoe", "item_rpg_smshr", "item_rpg_spear", "item_rubberducky", "item_ruby", "item_saddle", "item_salmoncannon",
		"item_sawblade", "item_sawblade_launcher", "item_scanner", "item_scissors", "item_server_pad", "item_shadowboss_key",
		"item_shield", "item_shield_bones", "item_shield_candy_cane", "item_shield_galaxy", "item_shield_police",
		"item_shield_spartan", "item_shield_viking_1", "item_shield_viking_2", "item_shield_viking_3", "item_shield_viking_4",
		"item_shotgun", "item_shotgun_ammo", "item_shotgun_blood", "item_shotgun_gold", "item_shotgun_sawed", "item_shotgun_viper",
		"item_shovel", "item_shredder", "item_shrinking_broccoli", "item_skipole", "item_skishoe", "item_skishoe_2", "item_skishoe_3",
		"item_skishoe_4", "item_sludge", "item_snail_friend", "item_snowball", "item_snowboard", "item_snowboard_2", "item_snowboard_3",
		"item_snowboard_4", "item_snowboard_auto", "item_snowboard_blood", "item_snowboard_galaxy", "item_soccer_ball",
		"item_soccer_goalposts", "item_spear_candy_cane", "item_spear_spartan", "item_spear_spartan_blood", "item_special_fishing_rod",
		"item_special_fishing_rod_radar_part", "item_special_fishing_rod_with_radar", "item_squishy_angler", "item_squishy_armstrong",
		"item_squishy_bighead", "item_squishy_bomber", "item_squishy_chicken", "item_squishy_cutie", "item_squishy_edenzombie",
		"item_squishy_giantthrower", "item_squishy_gold_angler", "item_squishy_gold_armstrong", "item_squishy_gold_bighead",
		"item_squishy_gold_bomber", "item_squishy_gold_chicken", "item_squishy_gold_cutie", "item_squishy_gold_edenzombie",
		"item_squishy_gold_giantthrower", "item_squishy_gold_murderbunny", "item_squishy_gold_puppet", "item_squishy_gold_redgreen",
		"item_squishy_gold_segway", "item_squishy_gold_smiley", "item_squishy_murderbunny", "item_squishy_puppet",
		"item_squishy_redgreen", "item_squishy_segway", "item_squishy_smiley", "item_squishy_template", "item_stapler",
		"item_stash_grenade", "item_stake", "item_steampunk_clip", "item_steampunk_coils_00", "item_steampunk_coils_01",
		"item_steampunk_coils_big", "item_steampunk_coils_small", "item_steampunk_gear_00", "item_steampunk_gear_big",
		"item_steampunk_gear_open_big", "item_steampunk_gear_open_small", "item_steampunk_gear_small", "item_steampunk_gear_spikes_big",
		"item_steampunk_gear_spikes_small", "item_steampunk_gear_wheels", "item_steampunk_lamp", "item_steampunk_lightbulb",
		"item_steampunk_redgreen_hand", "item_steampunk_scaffolding", "item_steampunk_smokestack", "item_steampunk_wings",
		"item_steel_beam", "item_steel_beam_xmas", "item_steelchair", "item_stellarsword_blue", "item_stellarsword_gold",
		"item_stick_armbones", "item_stick_bone", "item_sticker_dispenser", "item_sticky_dynamite", "item_sticky_dynamite_gold",
		"item_stinky_cheese", "item_stopwatch", "item_tablet", "item_tapedispenser", "item_tele_grenade", "item_tele_pearl",
		"item_teleport_dagger", "item_teleport_gun", "item_teleport_gun_galaxy", "item_theremin", "item_timebomb", "item_toilet_paper",
		"item_toilet_paper_mega", "item_toilet_paper_roll_empty", "item_token_circus", "item_tomato", "item_trampoline",
		"item_treestick", "item_tripwire_explosive", "item_trophy", "item_truss", "item_truss_easter", "item_truss_small",
		"item_truss_xmas", "item_turkey_leg", "item_turkey_whole", "item_ukulele", "item_ukulele_gold", "item_umbrella",
		"item_umbrella_clover", "item_umbrella_squirrel", "item_unidentified", "item_upsidedown_loot", "item_uranium_chunk_l",
		"item_uranium_chunk_m", "item_uranium_chunk_s", "item_viking_hammer", "item_viking_hammer_twilight", "item_vuvuzela",
		"item_war_fan", "item_water_balloon_blue", "item_water_balloon_red", "item_water_gun_blue", "item_water_gun_red",
		"item_water_massive_super_soaker", "item_water_supersoaker_blue", "item_water_supersoaker_red", "item_wheelhandle",
		"item_wheelhandle_big", "item_whoopie", "item_wireframe_cube", "item_wireframe_gun", "item_wireframe_gun_ammo",
		"item_wood_log", "item_wood_pallet", "item_wood_pallet_easter", "item_wyrmpiercer", "item_zipline_gun", "item_zombie_meat",
	];
	function currentItem(): string { return ITEMS[AC.itemIndex] ?? ITEMS[0]; }
	function currentMob(): { name: string; id: number } { return MOBS[AC.mobIndex] ?? MOBS[0]; }

	/* ── spawn tab ───────────────────────────────────────────────────────── */

	function tabRpc(ui: any): void {
		ui.text("incoming RPCs from other players", [0.9, 0.9, 1, 1]);
		if (ui.checkbox("RPC guard", RPC.guard, "blocks the hostile RPCs aimed at you")) { if (RPC.guard.v) rpcGuardInstall(); }
		if (RPC.guard.v) {
			ui.indent(12);
			ui.checkbox("block forced teleport", RPC.blockTeleport, "");
			ui.checkbox("block forced scale / buff", RPC.blockBuff, "");
			ui.checkbox("block forced colour", RPC.blockColour, "");
			ui.checkbox("block jelly effect", RPC.blockJelly, "");
			ui.checkbox("block money changes", RPC.blockMoney, "also blocks legit gifts");
			ui.unindent(12);
		}
		ui.text("blocked so far: " + RPC.blocked, [0.7, 0.9, 0.7, 1]);
		ui.separator();
		ui.text("outgoing: lag and crash", [1, 0.8, 0.8, 1]);
		ui.text("both only fire while you hold grip and aim at a player", [0.6, 0.6, 0.6, 1]);
		if (ui.sliderInt("lag shoves per tick", HEAVY.lagBurst, 2, 40)) { }
		if (ui.sliderFloat("lag interval (s)", HEAVY.lagRate, 0.1, 2)) { }
		if (ui.sliderInt("crash objects", HEAVY.crashBurst, 10, 200)) { }
		if (ui.sliderFloat("crash cooldown (s)", HEAVY.crashInterval, 0.5, 10)) { }
		if (ui.button("lag whoever I aim at")) { const p = gunPlayer(); if (p) lagGun(p); else notify("no one under the crosshair"); }
		if (ui.button("crash whoever I aim at")) { const p = gunPlayer(); if (p) crashGun(p); else notify("no one under the crosshair"); }
	}

	function tabClones(ui: any): void {
		ui.text("clones spawn as real networked players, so the room sees them", [0.7, 0.85, 1, 1]);
		ui.text("alive: " + cloneCount(), [1, 0.9, 0.7, 1]);
		ui.separator();
		if (ui.button("spawn 1 at my feet")) { if (cloneAt(posOfT(headTAC()))) notify("clone up"); }
		if (ui.button("ring of 8")) spawnCloneRing(8, 2.5);
		ui.sameLine(); if (ui.button("line of 20")) spawnCloneLine(20, 1.2);
		if (ui.button("ring of 20")) spawnCloneRing(20, 4);
		ui.separator();
		ui.checkbox("orbit clones around me", CLONES.orbit, "30 Hz position drive");
		ui.checkbox("clones follow my position", CLONES.follow, "all of them, on top of each other");
		if (ui.button("clear clones")) clearClones();
		ui.separator();
		ui.text("a clone count over ~30 will cost you frames, that is the", [0.6, 0.6, 0.6, 1]);
		ui.text("game rendering them, not this mod", [0.6, 0.6, 0.6, 1]);
	}

	function tabSpawn(ui: any): void {
		ui.text("item: " + currentItem(), [1, 0.85, 0.6, 1]);
		ui.sameLine(); if (ui.button("-##item")) cycleItem(-1); ui.sameLine(); if (ui.button("+##item")) cycleItem(1);
		ui.sameLine(); if (ui.button("spawn at hand")) spawnItem(currentItem(), posOfT(handT(true)), get3(handT(true), "get_rotation"));

		if (ui.combo("Item", ITEMS_INDEX, ITEMS)) { AC.itemIndex = ITEMS_INDEX.v; }

		ui.separator();
		ui.text("prefab: " + (prefabName() || "(sheet empty)"), [0.7, 0.85, 1, 1]);
		ui.sameLine(); if (ui.button("-##pf")) cyclePrefab(-1); ui.sameLine(); if (ui.button("+##pf")) cyclePrefab(1);
		ui.sameLine(); if (ui.button("spawn here")) netSpawn(prefabName(), posOfT(headTAC()), identityAC);

		ui.separator();
		ui.text("mob: " + currentMob().name + "  (id " + currentMob().id + ")", [1, 0.75, 0.8, 1]);
		ui.sameLine(); if (ui.button("-##mob")) cycleMob(-1); ui.sameLine(); if (ui.button("+##mob")) cycleMob(1);
		ui.sameLine(); if (ui.button("spawn")) spawnMobAt(currentMob(), posOfT(handT(true)));
		if (ui.combo("Mob", MOB_INDEX, MOBS.map((m) => m.name))) AC.mobIndex = MOB_INDEX.v;

		ui.separator();
		if (ui.collapsingHeader("spread", false)) {
			ui.indent(12);
			if (ui.button("ring of 12 around me")) ringSpawn(12, 2.2);
			ui.sameLine(); if (ui.button("line of 16")) lineSpawn(16, 1.2);
			if (ui.button("sphere of 48")) sphereSpawn(48, 2.4);
			ui.sameLine(); if (ui.button("4x4 above head")) gridSpawn(4, 4, 0.5, 2.0);
			if (ui.button("rain 24 from 12m up")) rainSpawn(24, 12);
			ui.unindent(12);
		}
		if (ui.collapsingHeader("guns", false)) {
			ui.indent(12);
			ui.checkbox("Spawn gun (grip+trigger)", ACX.gunSpawn, "the selected item where you aim");
			ui.checkbox("Prefab gun", ACX.gunPrefab, "the selected world prefab where you aim");
			ui.checkbox("Mob gun", ACX.gunMob, "the selected mob where you aim");
			ui.checkbox("Orbit the selected item", AC.orbit, "five of them circle you");
			ui.checkbox("Spiral of the selected prefab", AC.spiral, "a tower, once");
			ui.unindent(12);
		}
		ui.text("hand / room: " + SP.ok + " spawned, " + SP.fail + " failed", [0.7, 0.7, 0.7, 1]);
		if (SP.lastError) ui.text("last error: " + SP.lastError.slice(0, 90), [1, 0.55, 0.55, 1]);
	}

	let ITEMS_INDEX: { v: number } = ref(0), MOB_INDEX: { v: number } = ref(0);
	let SB_INDEX: { v: number } = ref(0);

	function ringSpawn(n: number, r: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			spawnItem(currentItem(), v3(c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r));
		}
		notify("spawned " + n);
	}
	function lineSpawn(n: number, gap: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		for (let i = 0; i < n; i++) spawnItem(currentItem(), v3(c[0] + (i - (n - 1) / 2) * gap, c[1], c[2]));
		notify("spawned " + n);
	}
	function sphereSpawn(n: number, r: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		for (let i = 0; i < n; i++) {
			const phi = Math.acos(1 - 2 * (i + 0.5) / n), th = Math.PI * (1 + Math.sqrt(5)) * i;
			spawnItem(currentItem(), v3(c[0] + r * Math.sin(phi) * Math.cos(th), c[1] + r * Math.cos(phi), c[2] + r * Math.sin(phi) * Math.sin(th)));
		}
		notify("spawned " + n);
	}
	function gridSpawn(w: number, h: number, gap: number, up: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
			spawnItem(currentItem(), v3(c[0] + (x - w / 2) * gap, c[1] + up, c[2] + (y - h / 2) * gap));
		}
		notify("spawned " + (w * h));
	}
	function rainSpawn(n: number, height: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		for (let i = 0; i < n; i++) {
			spawnItem(currentItem(), v3(c[0] + (Math.random() - 0.5) * 8, c[1] + height + Math.random() * 6, c[2] + (Math.random() - 0.5) * 8));
		}
		notify("raining " + n);
	}

	/* ── mod tabs ────────────────────────────────────────────────────────── */

	function tabMovement(ui: any): void {
		ui.text("flying", [1, 0.85, 0.6, 1]);
		if (ui.checkbox("Fly (hold right primary)", AC.fly, "steers with the sticks, no gravity")) { if (!AC.fly.v && FLY.on) { FLY.on = false; flyGuard(false); } }
		if (ui.checkbox("Joystick fly", FLY.stick, "sticks alone fly you, no button")) { }
		if (ui.sliderFloat("fly speed", FLY.speed, 2, 40)) { }
		if (ui.sliderFloat("vertical speed", FLY.vertical, 0.2, 4)) { }
		ui.text("trigger up, left trigger down while flying", [0.6, 0.6, 0.6, 1]);
		ui.separator();
		ui.text("free cam", [1, 0.85, 0.6, 1]);
		if (ui.checkbox("Free cam", FCAM.on, "detached camera, body stays put")) { if (!FCAM.on.v) freeCamExit(); }
		if (ui.sliderFloat("free cam speed", FCAM.speed, 1, 30)) { }
		if (FCAM.active && ui.button("snap back")) freeCamExit();
		ui.separator();
		if (ui.checkbox("Invisible", INVIS.on, "body parked under the map, camera untouched")) { }
		if (ui.checkbox("Ragdoll-ish (freeze velocity)", AC.freezeVel, "kills your momentum every frame")) { }
		ui.separator();
		if (ui.checkbox("Noclip (right trigger)", AC.noclip, "head collisions off while held")) { }
		if (ui.checkbox("Platforms (grip)", AC.platformGrip, "a slab under each held hand")) { }
		if (ui.checkbox("Size changer (triggers)", AC.sizeChanger, "trigger up, left trigger down")) { }
		if (ui.button("Teleport to random player")) {
			const ps = allPlayers();
			if (ps.length) teleportMe(posOfT(ps[Math.floor(Math.random() * ps.length)].method("get_transform").invoke()));
		}
		if (ui.button("Teleport to crosshair")) {
			const g = gunRay();
			if (g) teleportMe(g.point);
		}
		if (ui.button("Checkpoint: place")) cpPlace();
		ui.sameLine(); if (ui.button("return")) cpReturn();
	}

	function tabGuns(ui: any): void {
		ui.text("aim with your right hand, hold grip, pull trigger", [0.7, 0.7, 0.7, 1]);
		ui.text("target whitelist: " + (WL.on.v ? "on" : "off") + "  (" + WL.tokens.length + ")", [0.8, 0.9, 0.8, 1]);
		if (ui.checkbox("Whitelist enforcement", WL.on, "players on the list are never hit")) { }
		if (ui.button("add player under crosshair")) { const p = gunPlayer(); if (p) notify("whitelisted " + wlAdd(p)); }
		ui.sameLine(); if (ui.button("remove")) { const p = gunPlayer(); if (p) notify("removed " + wlRemove(p)); }
		ui.sameLine(); if (ui.button("clear")) { WL.tokens = []; notify("whitelist cleared"); }
		ui.separator();
		const list = GUNS as any;
		for (const g of list) if (ui.checkbox(g.label, g.on, g.desc)) { }
	}

	function tabPlayer(ui: any): void {
		if (ui.checkbox("Invincible", AC.invincible, "local flag, server may reject")) { }
		if (ui.checkbox("Infinite ammo", AC.infAmmo, "hooks ammo getters")) { }
		if (ui.checkbox("No shotgun cooldown", AC.noShotgunCd, "clears reload timers")) { }
		if (ui.checkbox("No laser overheat", AC.noLaserHeat, "fuel regen set high")) { }
		if (ui.checkbox("Infinite laser range", AC.infLaserRange, "distance cap off")) { }
		if (ui.checkbox("Infinite sell value", AC.infSell, "every item sells for 999999")) { }
		if (ui.checkbox("Items in any slot", AC.allowAnySlot, "back / hip slots accept anything")) { }
		if (ui.checkbox("Stash: allow any move", AC.stashAllowMoves, "black crate in a bag, etc")) { }
		if (ui.checkbox("Stash dupe", AC.stashDupe, "the chute ejects N copies")) { }
		if (ui.sliderInt("Dupe copies", AC.ejectAmount, 2, 128)) { }
		if (ui.checkbox("Backpack dupe", AC.backpackDupe, "dumping keeps the item")) { }
		ui.separator();
		if (ui.button("Name: discord invite")) setMyName("gg/EkvqKq6q3V");
		if (ui.button("Name: N5o")) setMyName("N5o Menu");
		ui.separator();
		if (ui.button("Unlock all (spoof developer)")) { try { unlockAll(); notify("unlocked"); } catch (e) { notify("failed: " + e); } }
		if (ui.button("Give me 100M nuts")) {
			const me = myNetPlayer();
			if (me) { try { selfRpc(() => me.method("RPC_AddPlayerMoney").invoke(100000000)); notify("sent"); } catch (e) { notify("failed: " + e); } }
		}
		if (ui.button("Wallet: read")) notify(walletLine());
		if (ui.button("Head size on self")) {
			const me = myNetPlayer();
			if (me) { try { selfRpc(() => me.method("set_playerHeadSize").invoke(AC.negativeHead.v ? -AC.headSize.v : AC.headSize.v)); } catch (e) { notify("failed: " + e); } }
		}
		if (ui.sliderInt("Head size", AC.headSize, -50, 50)) { }
		if (ui.checkbox("Negative (inside out)", AC.negativeHead, "flips the sign")) { }
		if (ui.checkbox("Jelly self", AC.jellySelf, "jelly effect every frame")) { }
		if (ui.sliderFloat("Jelly amount", AC.jellyAmount, 0.1, 10)) { }
	}

	function tabVisualEsp(ui: any): void {
		if (ui.checkbox("ESP + name tags", ESP.on, "a label over every player, through walls")) { }
		ui.indent(12);
		ui.checkbox("show names", ESP.names, "");
		ui.checkbox("show distance", ESP.distance, "");
		ui.checkbox("only whitelisted players", ESP.onlyTargets, "hide everyone else");
		if (ui.sliderInt("refresh Hz", ESP.rate, 2, 30)) { }
		if (ui.sliderInt("max distance (m)", espMaxDist, 20, 500)) ESP.maxDist = espMaxDist.v;
		ui.unindent(12);
		ui.separator();
		if (ui.checkbox("Fullbright light", AC.fullbright, "a light riding your head")) { }
		if (ui.checkbox("Tracers to items", AC.tracers, "line from your hand to every item")) { }
		if (ui.checkbox("Tracers to players", AC.tracersMobs, "line from your hand to every player")) { }
		if (ui.checkbox("Local button sounds", AC.localButtonSounds, "menu clicks you hear")) { }
		if (ui.checkbox("Button notifications", AC.buttonNotifications, "toast on every toggle")) { }
		ui.separator();
		ui.text("tracer + esp rate is deliberately capped, this game", [0.6, 0.6, 0.6, 1]);
		ui.text("stops rendering long before your cpu does", [0.6, 0.6, 0.6, 1]);
	}

	function tabVisible(ui: any): void {
		ui.text("appearance of everything you spawn:", [0.9, 0.9, 1, 1]);
		ui.text("these apply to items, mobs and props spawned from the Spawn tab", [0.6, 0.6, 0.6, 1]);
	}

	function tabLook(ui: any): void {
		ui.text("random / fixed, applied to every spawn", [1, 0.85, 0.6, 1]);
		ui.separator();
		ui.text("hue", [0.9, 0.9, 1, 1]);
		if (ui.checkbox("random hue", LOOK.randomHue, "a fresh hue per spawned item")) { }
		if (ui.checkbox("fixed hue", LOOK.useHue, "same hue every time")) { }
		if (ui.sliderInt("hue value", LOOK.hue, -127, 127)) { }
		if (ui.sliderInt("random hue spread", LOOK.hueSpread, 5, 127)) { }
		ui.separator();
		ui.text("saturation", [0.9, 0.9, 1, 1]);
		if (ui.checkbox("random saturation", LOOK.randomSat, "per item")) { }
		if (ui.checkbox("fixed saturation", LOOK.useSat, "")) { }
		if (ui.sliderInt("sat value", LOOK.sat, -127, 127)) { }
		ui.separator();
		ui.text("scale", [0.9, 0.9, 1, 1]);
		if (ui.checkbox("random scale", LOOK.randomScale, "between min and max, per item")) { }
		if (ui.checkbox("fixed scale", LOOK.useScale, "")) { }
		if (ui.sliderInt("scale value", LOOK.scale, -127, 127)) { }
		if (ui.sliderInt("random scale min", LOOK.scaleMin, -127, 127)) { }
		if (ui.sliderInt("random scale max", LOOK.scaleMax, -127, 127)) { }
		ui.separator();
		if (ui.button("apply current look to every item in the room")) { applyLookToRoom(); }
		if (ui.button("reset look (normal)")) {
			LOOK.randomHue.v = LOOK.randomSat.v = LOOK.randomScale.v = false;
			LOOK.useHue.v = LOOK.useSat.v = LOOK.useScale.v = false;
			LOOK.hue.v = LOOK.sat.v = LOOK.scale.v = 0;
			notify("look reset");
		}
	}

	function tabSoundboard(ui: any): void {
		if (!SB.scanned) { SB.scanned = true; sbRefresh(); }
		ui.text("folder: " + SB.dir, [0.7, 0.85, 1, 1]);
		if (ui.button("rescan folder")) notify(sbRefresh());
		if (!SB.files.length) {
			ui.text("no .wav files yet", [1, 0.7, 0.7, 1]);
			ui.text("drop .wav files into the folder above, then hit rescan", [0.6, 0.6, 0.6, 1]);
		} else {
			ui.text("playing: " + (SB.files[SB.index] ?? "").split("/").pop(), [1, 0.85, 0.6, 1]);
			if (ui.button("< prev")) { SB.index = (SB.index - 1 + SB.files.length) % SB.files.length; SB_INDEX.v = SB.index; }
			ui.sameLine(); if (ui.button("next >")) { SB.index = (SB.index + 1) % SB.files.length; SB_INDEX.v = SB.index; }
			ui.sameLine(); if (ui.button("play")) notify(sbPlay());
			ui.sameLine(); if (ui.button("stop")) { sbStop(); notify("stopped"); }
			if (ui.combo("Clip", SB_INDEX, SB.files.map((f) => f.split("/").pop() ?? f))) SB.index = SB_INDEX.v;
		}
		ui.separator();
		if (ui.checkbox("Push to the server (voice)", SB.server, "routes the clip through your voice recorder, so everyone hears it")) { }
		if (ui.checkbox("Monitor locally", SB.monitor, "you hear it too")) { }
		if (ui.checkbox("Voice echo debug", SB.echo, "")) { }
		if (ui.sliderFloat("volume", SB.volume, 0, 2)) { }
		ui.separator();
		ui.text(SB.status || "ready", [0.8, 0.9, 0.8, 1]);
		ui.text("mic is restored automatically when the clip ends", [0.6, 0.6, 0.6, 1]);
		if (ui.button("restore mic now")) { sbRestoreMic(); notify("mic restored"); }
	}

	function tabMobs(ui: any): void {
		ui.text("mob: " + currentMob().name + "  id " + currentMob().id, [1, 0.8, 0.85, 1]);
		if (ui.button("< prev")) cycleMob(-1);
		ui.sameLine(); if (ui.button("next >")) cycleMob(1);
		ui.sameLine(); if (ui.button("spawn at hand")) spawnMobAt(currentMob(), posOfT(handT(true)));
		if (ui.combo("Mob", MOB_INDEX, MOBS.map((m) => m.name))) AC.mobIndex = MOB_INDEX.v;
		ui.separator();
		if (ui.checkbox("Force spawned mobs to stay", AC.stayMobs, "keeps them active and re-spawns dropped ones")) { }
		if (ui.button("clear tracked mobs")) { MOBSTATE.tracked = []; notify("cleared"); }
		ui.text("tracked: " + MOBSTATE.tracked.length, [0.7, 0.7, 0.7, 1]);
	}

	/* ── extra mods: the rest of ac.ts ──────────────────────────────────── */

	const X = {
		trussGun: ref(false), ironMan: ref(false), longArms: ref(false), speedBoost: ref(false),
		weirdRot: ref(false), noclipV2: ref(false), micEcho2: ref(false), goodMic2: ref(false),
		hsOn: ref(false), hsIdx: ref(0), hsAt: 0, raidAt: 0, fps: ref(0), fpsAt: 0,
		stinkyGun: ref(false), killGun: ref(false), lagNear: ref(false),
	};
	const HANDSPAM: string[] = [
		"item_pelican_case", "item_rare_card", "item_timebomb", "item_cutie_dead", "item_goop",
		"item_backpack_with_flashlight", "item_precision_rifle", "item_rifle_ammo", "item_upsidedown_loot",
		"item_shredder", "item_grenade", "item_mountain_key", "item_bait_glowworm", "item_glowstick",
		"item_deadmans_draw_card", "item_cluster_grenade", "item_rpg_ammo", "item_rpg_ammo_egg",
		"item_company_ration", "item_company_ration_heal", "item_arena_pistol", "item_arena_shotgun",
	];
	const ROCKET_PREFABS: string[] = ["RPGRocket", "RPGRocketSpear", "RPGRocketEgg", "RPGRocketShoe", "RobotDogRPG", "FlareGunProjectile", "GrenadeProjectile", "ExplosiveEgg"];

	function tabExtra(ui: any): void {
		ui.text("raid", [1, 0.8, 0.6, 1]);
		if (ui.button("truss at hand")) { const p = posOfT(handT(true)); if (p) spawnItem("item_truss", p); }
		if (ui.checkbox("truss gun (grip+trigger)", X.trussGun, "10 trusses where you aim")) { }
		ui.separator();
		ui.text("hand spam", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("hold grip: spawn the selected item", X.hsOn, "rate limited to 10/s")) { }
		if (ui.button("<")) X.hsIdx.v = (X.hsIdx.v - 1 + HANDSPAM.length) % HANDSPAM.length;
		ui.sameLine(); ui.text(HANDSPAM[X.hsIdx.v], [1, 0.9, 0.7, 1]);
		ui.sameLine(); if (ui.button(">")) X.hsIdx.v = (X.hsIdx.v + 1) % HANDSPAM.length;
		ui.separator();
		ui.text("more mods", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Iron Man (A / X)", X.ironMan, "thrust with the primaries")) { }
		if (ui.checkbox("Long Arms", X.longArms, "player transform scale 1.25")) { }
		if (ui.checkbox("Speed Boost", X.speedBoost, "jump velocity x2")) { }
		if (ui.checkbox("Weird Rotation", X.weirdRot, "constraints off while the stick is held")) { }
		if (ui.checkbox("Noclip V2 (right trigger)", X.noclipV2, "ignore head collisions")) { }
		if (ui.checkbox("Stinky gun", X.stinkyGun, "stink tags whoever you point at")) { }
		if (ui.checkbox("Kill gun", X.killGun, "RPC_PlayerHit 9999")) { }
		if (ui.checkbox("Fling near machines", X.lagNear, "flings players next to computers / selling machines")) { }
		ui.separator();
		ui.text("guns (one press each, grip + aim + trigger)", [1, 0.8, 0.6, 1]);
		if (ui.button("launch gun (cycle prefab)")) { const p = gunRay(); if (p) netSpawn(ROCKET_PREFABS[X.hsIdx.v % ROCKET_PREFABS.length], p.point, identityAC); }
		if (ui.button("flaregun / rocket / grenade / boomspear / egg / dog / bootzooka")) { }
		ui.separator();
		ui.text("misc", [1, 0.8, 0.6, 1]);
		if (ui.button("item in stash")) { stashSpawn(); }
		if (ui.button("shoot flaregun projectiles")) { const h = handT(true); if (h) netSpawn("FlareGunProjectile", posOfT(h), get3(h, "get_rotation") ?? identityAC); }
		if (ui.button("ding!")) { const h = handT(true); if (h) netSpawn("FlareGunProjectile", posOfT(h), identityAC); }
		if (ui.button("get hand position")) { notify("hand: " + JSON.stringify(posOfT(handT(true)))); }
		if (ui.button("XrInput name")) { setMyName("XrInput"); }
		if (ui.button("grab player (grip+trigger)")) { const p = gunPlayer(); if (p) teleportMe(posOfT(p.method("get_transform").invoke())); }
		if (ui.button("TP all to me")) {
			const c = posOfT(headTAC());
			if (c) for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_Teleport").invoke(v3(c[0], c[1], c[2]))); } catch { } }
		}
		if (ui.button("give 10M nuts")) { const me = myNetPlayer(); if (me) { try { selfRpc(() => me.method("RPC_AddPlayerMoney").invoke(10000000)); } catch { } } }
		if (ui.button("money all +10M")) { for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_AddPlayerMoney").invoke(10000000)); } catch { } } }
		if (ui.button("drain money all")) { for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_AddPlayerMoney").invoke(-10000000)); } catch { } } }
		if (ui.checkbox("mic echo (voice debug)", X.micEcho2, "")) { }
		if (ui.checkbox("good mic quality", X.goodMic2, "bitrate 99999")) { }
		ui.separator();
		ui.text("prefab shape", [1, 0.8, 0.6, 1]);
		if (ui.button("prefab cross")) prefabShape(0);
		ui.sameLine(); if (ui.button("prefab DNA")) prefabShape(1);
		if (ui.button("prefab sphere")) prefabShape(2);
		ui.separator();
		ui.text("raid bombs / more guns", [1, 0.8, 0.6, 1]);
		if (ui.button("nuke")) nukeSpawn(0);
		ui.sameLine(); if (ui.button("orbital strike")) nukeSpawn(1);
		if (ui.button("egg from above")) nukeSpawn(2);
		ui.sameLine(); if (ui.button("crazy sphere bomb")) nukeSpawn(3);
		if (ui.button("spawn copy of held item")) spawnCopyHeld();
		if (ui.button("Hollow Purple")) hollowPurple();
		if (ui.button("WL launcher gun (aim at a whitelisted player)")) wlLauncher();
		if (ui.button("VFX: play selected id at the crosshair")) {
			const g = gunRay();
			const p = g ? g.point : null;
			const pm = acClass("AnimalCompany.ParticleManager");
			if (p && pm) { try { pm.method("PlayVFX", 2).invoke(curVfx, v3(p[0], p[1], p[2])); notify("vfx " + curVfx); } catch (e) { notify("vfx failed: " + e); } }
			else notify("no aim point / no ParticleManager");
		}
		if (ui.button("vfx id -")) curVfx = Math.max(0, curVfx - 1);
		ui.sameLine(); ui.text("vfx id: " + curVfx, [0.9, 0.9, 0.7, 1]);
		ui.sameLine(); if (ui.button("vfx id +")) curVfx = Math.min(255, curVfx + 1);
		if (ui.button("no gravity: held item")) setHeldGravity(false);
		ui.sameLine(); if (ui.button("restore gravity")) setHeldGravity(true);
		if (ui.button("scale all items")) scaleAll(1.0);
		if (ui.button("stinky all")) { for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_TagAsStinky").invoke()); } catch { } } }
		if (ui.button("kill all")) {
			for (const p of allPlayers()) {
				try {
					const dmg = DamageInfo.method("get_Null", 0).invoke();
					selfRpc(() => p.method("RPC_PlayerHit", 5).invoke(9999, posOfT(p.method("get_transform").invoke()), zeroVec(), dmg, false));
				} catch { }
			}
		}
		if (ui.button("Mom Boss gun")) { momBossGun(); }
		if (ui.button("prefab gun")) { const g = gunRay(); if (g) netSpawn(prefabName(), g.point, identityAC); }
		if (ui.button("explosion gun")) { const g = gunRay(); if (g) netSpawn("ExplosiveEgg", g.point, identityAC); }
		if (ui.button("vehicle gun")) { const g = gunRay(); if (g) netSpawn("Vehicle_Buggy", g.point, identityAC); }
		if (ui.button("selling machine follow")) { const c = posOfT(headTAC()); if (c) netSpawn("ItemSellingMachineController", v3(c[0], c[1] + 1, c[2]), identityAC); }
		if (ui.button("prefab scale +")) prefabScaleBy(0.5);
		ui.sameLine(); if (ui.button("prefab scale -")) prefabScaleBy(-0.5);
		ui.separator();
		ui.text("fps cap", [1, 0.8, 0.6, 1]);
		if (ui.button("72 FPS cap")) X.fps.v = 72;
		ui.sameLine(); if (ui.button("60 FPS cap")) X.fps.v = 60;
		ui.sameLine(); if (ui.button("45 FPS cap")) X.fps.v = 45;
		if (ui.button("no cap")) X.fps.v = 0;
		ui.separator();
		ui.text("name changers", [1, 0.8, 0.6, 1]);
		if (ui.button("GRANNY")) setMyName("UH I LOWKE DONT KNOW MAN JUST CALL ME GRANNY");
		if (ui.button("GRANOLA")) setMyName("GRANOLA GRANOLA GRANOLA");
		if (ui.button("TOMOHAWK")) setMyName("TOMOHAWK");
		ui.separator();
		ui.text("dupes / beta", [1, 0.8, 0.6, 1]);
		if (ui.button("read wallet")) notify(walletLine());
		if (ui.button("dump prim type")) primDump();
		if (ui.button("dump money RPCs")) rpcDump();
	}

	function stashSpawn(): void {
		// nearest StashMachineView: reuse its position
		if (!StashView) return;
		const st = objectOf(StashView);
		if (!st) { notify("no stash in the room"); return; }
		const p = posOfT(st.method("get_transform").invoke());
		if (p) spawnItem(currentItem(), p);
	}
	function primDump(): void {
		try {
			const w = wallet();
			if (!w) return;
			const prim = w.method("get_hardCurrency", 0).invoke();
			if (!prim) return;
			acLog("prim type=" + String(prim.class?.name ?? "?"));
		} catch (e) { acLog("prim dump: " + e); }
	}
	function rpcDump(): void {
		try {
			const NP = NetPlayerCls;
			if (!NP) return;
			const names: string[] = [];
			for (const m of NP.methods) if (/money|coin|currency|wallet|research|rp|nut|earn|reward|hard|soft|fish/i.test(m.name)) names.push(m.name);
			acLog("money rpcs: " + names.join(", "));
		} catch (e) { acLog("rpc dump: " + e); }
	}
	function prefabShape(kind: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		const name = prefabName();
		if (kind === 0) { // cross
			for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) for (let i = 1; i <= 5; i++) netSpawn(name, v3(c[0] + d[0] * i * 0.7, c[1], c[2] + d[2] * i * 0.7), identityAC);
		} else if (kind === 1) { // DNA
			for (let i = 0; i < 36; i++) {
				const a = (i / 12) * Math.PI * 2;
				netSpawn(name, v3(c[0] + Math.cos(a) * 2.4, c[1] + i * 0.25, c[2] + Math.sin(a) * 2.4), identityAC);
				netSpawn(name, v3(c[0] - Math.cos(a) * 2.4, c[1] + i * 0.25, c[2] - Math.sin(a) * 2.4), identityAC);
			}
		} else { // sphere
			for (let r = 0; r < 4; r++) {
				const phi = (Math.PI / 3) * r;
				for (let i = 0; i < 8; i++) {
					const th = (i / 8) * Math.PI * 2;
					netSpawn(name, v3(c[0] + 2 * Math.sin(phi) * Math.cos(th), c[1] + 2 * Math.cos(phi), c[2] + 2 * Math.sin(phi) * Math.sin(th)), identityAC);
				}
			}
		}
		notify("prefab shape spawned");
	}
	let netObjCls: any = (() => { try { return asmFusion ? asmFusion.tryClass("Fusion.NetworkObject") : null; } catch { return null; } })();
	function heldGBO(): any {
		const me = myNetPlayer();
		if (!me) return null;
		for (const hand of [1, 0]) {
			try {
				const inter = me.method("GetHandInteractor", 1).invoke(hand);
				if (!inter || inter.isNull()) continue;
				const anchor = inter.field("_itemAnchor").value;
				if (!anchor || anchor.isNull?.()) continue;
				const g = anchor.method("get_grabbableObject").invoke();
				if (!g || g.isNull?.()) continue;
				const gbo = gboOf(g) ?? g;
				if (gbo) return gbo;
			} catch { }
		}
		return null;
	}
	function spawnCopyHeld(): void {
		const gbo = heldGBO();
		if (!gbo) { notify("no item held"); return; }
		const pos = posOfT(handT(true));
		if (!pos) return;
		let id = "";
		try { id = String(gbo.method("get_id", 0).invoke()); } catch { }
		if (!id) { notify("held item has no id"); return; }
		const num = (m: string) => { try { const n = Number(gbo.method(m, 0).invoke()); return isNaN(n) ? null : n; } catch { return null; } };
		spawnItem(id, pos, null, { hue: num("get_colorHue"), sat: num("get_colorSaturation"), scale: num("get_scaleModifier") });
		notify("copy spawned: " + id);
	}
	function setHeldGravity(on: boolean): void {
		const gbo = heldGBO();
		if (gbo) { try { gbo.method("set_useGravity", 1).invoke(on); notify("held gravity " + on); } catch { } }
	}
	function scaleAll(_mult: number): void {
		if (!GBOCls) return;
		let n = 0;
		for (const o of objectsOf(GBOCls)) {
			try {
				const cur = Number(o.method("get_scaleModifier", 0).invoke()) || 0;
				o.method("set_scaleModifier", 1).invoke(Math.max(-127, Math.min(127, cur + 15)));
				n++;
			} catch { }
		}
		notify("scaled " + n + " items");
	}
	function momBossGun(): void {
		const cls = acClass("AnimalCompany.MomBossController");
		if (!cls) { notify("no MomBoss class"); return; }
		let boss: any = null;
		try { boss = objectOf(cls); } catch { }
		if (!boss) { notify("no mom boss in the room"); return; }
		const g = gunRay();
		const t = g ? g.point : posOfT(headTAC());
		if (!t) return;
		try { boss.method("get_transform").invoke().method("set_position").invoke(v3(t[0], t[1], t[2])); } catch { }
		try { boss.field("floorCenter").value = v3(t[0], t[1], t[2]); } catch { }
		try { boss.method("set_n_timerToResetGame", 1).invoke(99999); } catch { }
		notify("mom boss moved");
	}
	function nukeSpawn(kind: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		const at = (dx: number, dy: number, dz: number) => v3(c[0] + dx, c[1] + dy, c[2] + dz);
		if (kind === 0) {
			for (let i = 0; i < 12; i++) spawnItem("item_rpg_ammo", at((Math.random() - 0.5) * 8, 6 + Math.random() * 8, (Math.random() - 0.5) * 8));
			for (let i = 0; i < 6; i++) spawnItem("item_grenade", at((Math.random() - 0.5) * 5, 4 + Math.random() * 6, (Math.random() - 0.5) * 5));
			notify("nuke");
		} else if (kind === 1) {
			const t = gunPlayer();
			const w = t ? (posOfT(t.method("get_transform").invoke()) ?? c) : c;
			for (let i = 0; i < 20; i++) spawnItem("item_rpg_ammo", v3(w[0] + (Math.random() - 0.5) * 8, w[1] + 10 + Math.random() * 10, w[2] + (Math.random() - 0.5) * 8));
			notify("orbital strike");
		} else if (kind === 2) {
			for (let i = 0; i < 10; i++) spawnItem("item_rpg_ammo", at((Math.random() - 0.5) * 6, 8 + Math.random() * 8, (Math.random() - 0.5) * 6));
			netSpawn("ExplosiveEgg", at(0, 10, 0), identityAC);
			notify("egg from above");
		} else {
			for (let r = 0; r <= 4; r++) {
				const n = r === 0 || r === 4 ? 1 : 10;
				for (let i = 0; i < n; i++) {
					const a = (i / 10) * Math.PI * 2;
					spawnItem("item_rpg_ammo", at(2.4 * Math.sin((r / 4) * Math.PI) * Math.cos(a), 10 + 2.4 * Math.cos((r / 4) * Math.PI), 2.4 * Math.sin((r / 4) * Math.PI) * Math.sin(a)));
				}
			}
			netSpawn("ExplosiveEgg", at(0, 10, 0), identityAC);
			notify("crazy sphere");
		}
	}
	function prefabScaleBy(d: number): void {
		if (!netObjCls) { notify("no Fusion.NetworkObject class"); return; }
		const c = posOfT(headTAC());
		if (!c) return;
		let n = 0;
		for (const o of objectsOf(netObjCls)) {
			try {
				const t = o.method("get_transform").invoke();
				const p = posOfT(t);
				if (!p) continue;
				if (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 1000) continue;
				const s = t.method("get_localScale").invoke();
				t.method("set_localScale").invoke(v3(
					Math.max(0.01, Number(s.field("x").value) + d),
					Math.max(0.01, Number(s.field("y").value) + d),
					Math.max(0.01, Number(s.field("z").value) + d)));
				n++;
				if (n > 400) break;
			} catch { }
		}
		notify("prefab scale (" + n + " objects)");
	}
	let _xat = 0;
	let curVfx = 6;
	function hollowPurple(): void {
		const pos = posOfT(handT(true)) ?? posOfT(headTAC());
		if (!pos) return;
		const f = get3(headTAC(), "get_forward") ?? [0, 0, 1];
		spawnItem("item_metal_ball", v3(pos[0] - f[0] * 0.4, pos[1] + 0.3, pos[2] - f[2] * 0.4));
		spawnItem("item_metal_ball", v3(pos[0] + f[0] * 0.4, pos[1] + 0.3, pos[2] + f[2] * 0.4));
		notify("hollow purple");
	}
	function wlLauncher(): void {
		const g = gunRay();
		if (!g || !g.player) { notify("aim at a player first"); return; }
		const p = posOfT(g.player.method("get_transform").invoke());
		if (!p) return;
		const name = ROCKET_PREFABS[X.hsIdx.v % ROCKET_PREFABS.length];
		netSpawn(name, v3(p[0], p[1] + 1.2, p[2]), identityAC);
		notify(name + " at " + playerName(g.player));
	}
	function runExtra(): void {
		if (!acInst()) return;
		const now = timeAC;
		// hand spam
		if (X.hsOn.v && IN.rg && now - X.hsAt > 0.1) {
			X.hsAt = now;
			const h = handT(true); const p = posOfT(h);
			if (p) spawnItem(HANDSPAM[X.hsIdx.v % HANDSPAM.length], p);
		}
		// truss gun
		if (X.trussGun.v && IN.rg && IN.rt && now - X.raidAt > 0.35) {
			X.raidAt = now;
			const g = gunRay();
			if (g) for (let i = 0; i < 10; i++) spawnItem("item_truss", v3(g.point[0] + (Math.random() - 0.5) * 0.6, g.point[1] + (Math.random() - 0.5) * 0.6, g.point[2] + (Math.random() - 0.5) * 0.6));
		}
		// iron man
		if (X.ironMan.v) {
			const rb = rigidbodyOf();
			if (rb) {
				if (IN.lp) { const t = handT(false); const r = get3(t, "get_right"); if (r) { try { rb.method("AddForce", 2).invoke(v3(-r[0] * 15 * dtAC, 0, -r[2] * 15 * dtAC), 2); } catch { } } }
				if (IN.rp) { const t = handT(true); const r = get3(t, "get_right"); if (r) { try { rb.method("AddForce", 2).invoke(v3(r[0] * 15 * dtAC, 0, r[2] * 15 * dtAC), 2); } catch { } } }
			}
		}
		// long arms
		if (X.longArms.v) { try { const g = acInst(); g.method("get_transform").invoke().method("set_localScale").invoke(v3(1.25, 1.25, 1.25)); } catch { } }
		// speed boost
		if (X.speedBoost.v) { try { const g = acInst(); g.method("SetJumpVelocityMultiplier", 1).invoke(2); } catch { } }
		// weird rotation
		if (X.weirdRot.v) {
			const rb = rigidbodyOf();
			if (rb) { try { rb.method("set_constraints", 1).invoke(IN.rs ? 0 : 112); } catch { } }
		}
		// noclip v2
		if (X.noclipV2.v) {
			try {
				const g = acInst();
				const f = GTPlayerCls.fields.find((x: any) => x.name.indexOf("ignoreHeadCollisions") >= 0);
				if (f) f.value = !!IN.rt;
			} catch { }
		}
		// stinky gun
		if (X.stinkyGun.v && IN.rg && IN.rt) {
			const p = gunPlayer();
			if (p && now - X.raidAt > 0.35) { X.raidAt = now; try { selfRpc(() => p.method("RPC_TagAsStinky").invoke()); } catch { } }
		}
		// kill gun
		if (X.killGun.v && IN.rg && IN.rt) {
			const p = gunPlayer();
			if (p && now - X.raidAt > 0.35) {
				X.raidAt = now;
				try { const dmg = DamageInfo.method("get_Null", 0).invoke(); selfRpc(() => p.method("RPC_PlayerHit", 5).invoke(9999, posOfT(p.method("get_transform").invoke()), zeroVec(), dmg, false)); } catch { }
			}
		}
		// mic echo / good mic
		if (X.micEcho2.v || X.goodMic2.v) {
			const me = myNetPlayer();
			if (me) {
				const rec = acField(me, "_recorder");
				if (rec) {
					try { rec.method("set_DebugEchoMode", 1).invoke(!!X.micEcho2.v); } catch { }
					if (X.goodMic2.v && now - X.fpsAt > 1) { X.fpsAt = now; try { rec.method("set_Bitrate", 1).invoke(99999); rec.method("RestartRecording", 0).invoke(); } catch { } }
				}
			}
		}
		// fling everyone near a computer / selling machine
		if (X.lagNear.v && now - X.raidAt > 0.6) {
			try {
				const spots: number[][] = [];
				for (const cls of [SellMachine, acClass("AnimalCompany.ComputerTerminalView")]) {
					if (!cls) continue;
					try { for (const o of objectsOf(cls)) { const p = posOfT(o.method("get_transform").invoke()); if (p) spots.push(p); } } catch { }
				}
				if (spots.length) for (const p of allPlayers()) {
					try {
						const pp = posOfT(p.method("get_transform").invoke());
						if (!pp) continue;
						if (spots.some((t) => Math.hypot(pp[0] - t[0], pp[1] - t[1], pp[2] - t[2]) < 4.2)) {
							selfRpc(() => p.method("RPC_Teleport").invoke(v3(pp[0], pp[1] - 99999, pp[2])));
							selfRpc(() => p.method("RPC_AddForce").invoke(v3(0, 3000, 0)));
						}
					} catch { }
				}
			} catch { }
		}
		// fps cap
		if (X.fps.v > 0 && now - X.fpsAt > 1 / X.fps.v) {
			X.fpsAt = now;
			try {
				// Thread lives in mscorlib, not UnityEngine.CoreModule
				const T = Il2Cpp.corlib.tryClass("System.Threading.Thread");
				if (T) T.method("Sleep", 1).invoke(Math.max(1, Math.floor(1000 / X.fps.v) - 4));
			} catch { }
		}
	}

	/* ── every other ac.ts mod, on one All tab ───────────────────────────── */

	const Y = {
		stickMove: ref(false), triggerFly: ref(false), upDown: ref(false),
		lowG: ref(false), zeroG: ref(false), highG: ref(false),
		tpGun: ref(false), legitArms: ref(false), rigGun: ref(false), grabRig: ref(false),
		useItemGun: ref(false), idGun: ref(false), banGun: ref(false), kickGun: ref(false),
		groundGun: ref(false), voidGun: ref(false), gayGun: ref(false), blindGun: ref(false),
		breakGun: ref(false), jellyHeld: ref(false), bypassContainers: ref(false),
		grabAnywhere: ref(false), rainbowAll: ref(false),
		prefabOrbit: ref(false), prefabOrbitCount: ref(1), orbAngle: 0,
		holdScale: ref(0), holdHue: ref(0), holdSat: ref(0),
		leftIdx: ref(0), rightIdx: ref(0),
		at: 0, at2: 0, palette: 0,
	};

	function kickTarget(p: any): void {
		// every way the game exposes a kick, newest first; each in its own try
		try {
			const NM = acClass("AnimalCompany.NetworkManager");
			const inst = NM ? NM.method("get_instance", 0).invoke() : null;
			const runner = inst ? inst.field("_runner").value : null;
			if (runner && !runner.isNull()) {
				try { runner.method("Shutdown").invoke(); return; } catch { }
			}
		} catch { }
		try {
			// the honest fallback that always "works": send them under the map
			// and zero their velocity
			selfRpc(() => p.method("RPC_Teleport").invoke(v3(0, -9999999, 0)));
			selfRpc(() => p.method("RPC_AddForce").invoke(v3(0, -20000, 0)));
		} catch { }
	}
	function heldId(): string {
		const gbo = heldGBO();
		if (!gbo) return "";
		try { return String(gbo.method("get_id", 0).invoke()); } catch { return ""; }
	}
	function writeCur(getter: string, n: number): boolean {
		const w = wallet();
		if (!w || w.isNull()) return false;
		try {
			const prim = w.method(getter, 0).invoke();
			if (prim && !prim.isNull?.()) {
				try { prim.method("SetValue").invoke(n); return true; } catch { }
				try { prim.method("set_value").invoke(n); return true; } catch { }
				try { prim.field("_value").value = n; return true; } catch { }
			}
		} catch { }
		return false;
	}
	function dumpCur(): void {
		try {
			const w = wallet();
			if (!w) { acLog("no wallet"); return; }
			const words: string[] = [];
			for (const m of w.class.methods) if (/money|coin|research|rp|nut|cc|wallet|currency|balance/i.test(m.name)) words.push("M:" + m.name);
			for (const f of w.class.fields) if (/money|coin|research|rp|nut|cc|wallet|currency|balance/i.test(f.name)) words.push("F:" + f.name);
			acLog("wallet: " + words.join(" "));
		} catch (e) { acLog("dump: " + e); }
	}

	function tabAll(ui: any): void {
		ui.text("movement", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Stick Movement", Y.stickMove, "sticks move your body")) { }
		if (ui.checkbox("Trigger Fly", Y.triggerFly, "hold trigger to fly forward")) { }
		if (ui.checkbox("Up and Down", Y.upDown, "trigger up, grip down")) { }
		if (ui.checkbox("Low Gravity", Y.lowG, "")) { }
		ui.sameLine(); if (ui.checkbox("Zero Gravity", Y.zeroG, "")) { }
		ui.sameLine(); if (ui.checkbox("High Gravity", Y.highG, "")) { }
		if (ui.checkbox("Teleport Gun (grip+trigger)", Y.tpGun, "teleports you to whoever you aim at")) { }
		if (ui.checkbox("Legit Long Arms", Y.legitArms, "scale 1.08")) { }
		ui.separator();
		ui.text("rig", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Rig Gun (grip)", Y.rigGun, "your rig goes to where you aim")) { }
		if (ui.checkbox("Grab Rig (grip)", Y.grabRig, "your rig rides your hand")) { }
		ui.separator();
		ui.text("item mods", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Jelly Held Item", Y.jellyHeld, "jelly runs on the held item")) { }
		if (ui.sliderInt("held scale", Y.holdScale, -127, 127)) { }
		if (ui.sliderInt("held hue", Y.holdHue, -127, 127)) { }
		if (ui.sliderInt("held sat", Y.holdSat, -127, 127)) { }
		if (ui.checkbox("Bypass adding to containers", Y.bypassContainers, "quivers and bags accept anything")) { }
		if (ui.checkbox("Allow grabbing anywhere in held item", Y.grabAnywhere, "")) { }
		if (ui.checkbox("Rainbow all items", Y.rainbowAll, "cycles every GBO hue")) { }
		ui.separator();
		ui.text("guns (grip + aim + trigger)", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Use Item Gun", Y.useItemGun, "uses whatever you aim at")) { }
		if (ui.checkbox("Get ID Gun", Y.idGun, "notifies the player id")) { }
		if (ui.checkbox("Ban Gun", Y.banGun, "attempts a ban, then kicks")) { }
		if (ui.checkbox("Kick Gun", Y.kickGun, "")) { }
		if (ui.checkbox("Ground Gun", Y.groundGun, "")) { }
		if (ui.checkbox("Void Gun", Y.voidGun, "")) { }
		if (ui.checkbox("Gay Gun", Y.gayGun, "cycles their colour")) { }
		if (ui.checkbox("Blind Gun", Y.blindGun, "colorHSV NaN")) { }
		if (ui.checkbox("Break Game Gun", Y.breakGun, "jelly + kick")) { }
		ui.separator();
		ui.text("prefab", [1, 0.8, 0.6, 1]);
		if (ui.checkbox("Prefab Orbit", Y.prefabOrbit, "the selected prefab orbits you")) { }
		if (ui.sliderInt("orbit count", Y.prefabOrbitCount, 1, 8)) { }
		ui.separator();
		ui.text("hand launchers (grip + trigger)", [1, 0.8, 0.6, 1]);
		if (ui.button("< left")) Y.leftIdx.v = (Y.leftIdx.v - 1 + ROCKET_PREFABS.length) % ROCKET_PREFABS.length;
		ui.sameLine(); ui.text("L: " + ROCKET_PREFABS[Y.leftIdx.v % ROCKET_PREFABS.length], [0.9, 0.8, 1, 1]);
		ui.sameLine(); if (ui.button("right >")) Y.rightIdx.v = (Y.rightIdx.v + 1) % ROCKET_PREFABS.length;
		ui.text("R: " + ROCKET_PREFABS[Y.rightIdx.v % ROCKET_PREFABS.length], [0.9, 0.8, 1, 1]);
		ui.separator();
		ui.text("beta / wallet", [1, 0.8, 0.6, 1]);
		if (ui.button("give money 100M")) { const me = myNetPlayer(); if (me) try { selfRpc(() => me.method("RPC_AddPlayerMoney").invoke(100000000)); } catch { } }
		if (ui.button("set CC 10M")) notify(writeCur("get_hardCurrency", 10000000) ? "CC = 10M" : "failed");
		ui.sameLine(); if (ui.button("set Nuts 10M")) notify(writeCur("get_softCurrency", 10000000) ? "Nuts = 10M" : "failed");
		if (ui.button("set RP 4")) notify(writeCur("get_researchPoints", 4) ? "RP = 4" : "failed");
		if (ui.button("dump wallet")) dumpCur();
		if (ui.button("unban all")) { for (const p of allPlayers()) { try { p.method("set_banned").invoke(false); } catch { } try { p.field("_isBanned").value = false; } catch { } } notify("unbanned"); }
		ui.separator();
		ui.text("room / rpc", [1, 0.8, 0.6, 1]);
		if (ui.button("Stun All")) { for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_ApplyBuff").invoke(1)); } catch { } } }
		if (ui.button("No Gravity All")) { for (const p of allPlayers()) { try { selfRpc(() => p.method("RPC_ApplyBuff").invoke(1)); } catch { } } }
		if (ui.button("Give Masterclient")) {
			try {
				const r = fusRunner();
				const me = myNetPlayer();
				if (r && me) { r.method("SetMasterClient", 1).invoke(me.method("get_ref", 0).invoke()); notify("you are master client"); }
			} catch (e) { notify("masterclient: " + e); }
		}
		ui.separator();
		ui.text("settings / world", [1, 0.8, 0.6, 1]);
		if (ui.button("Dump IL2CPP")) { try { Il2Cpp.dump("QuestDump.cs", "/sdcard/Android/data/woosterGames.animalCompany"); notify("dump written"); } catch (e) { notify("dump failed: " + e); } }
		if (ui.button("Activate all robo-monkes")) {
			const cls = acClass("AnimalCompany.RoboMonkeItem");
			if (cls) for (const o of objectsOf(cls)) { try { o.method("RPC_Startup").invoke(myNetPlayer()); } catch { } }
			notify("robo-monkes");
		}
		if (ui.button("Grind ores")) {
			const cls = acClass("AnimalCompany.Ore");
			if (cls) for (const o of objectsOf(cls)) { try { o.method("Hit").invoke(999, 4, zeroVec(), zeroVec()); } catch { } }
			notify("ores");
		}
		if (ui.button("Explode all machines")) {
			if (SellMachine) for (const o of objectsOf(SellMachine)) { try { o.method("RPC_ExplodeMachine").invoke(); } catch { } }
			notify("machines exploded");
		}
		if (ui.button("Recover all machines")) {
			if (SellMachine) for (const o of objectsOf(SellMachine)) { try { o.method("RPC_RecoverExplosion").invoke(); } catch { } }
			notify("machines recovered");
		}
	}

	function runAll(): void {
		const g = acInst();
		if (!g) return;
		const now = timeAC;
		const hand = handT(true);
		const hp = posOfT(headTAC());
		const hf = get3(headTAC(), "get_forward") ?? [0, 0, 1];
		const dt = dtAC;

		if (Y.stickMove.v && (Math.abs(IN.ly) > 0.15 || Math.abs(IN.lx) > 0.15 || Math.abs(IN.ry) > 0.15)) {
			const r = get3(headTAC(), "get_right") ?? [1, 0, 0];
			const f = norm([hf[0], 0, hf[2]]);
			const p = posOfT(g.method("get_transform").invoke());
			if (p) {
				const ly = Math.abs(IN.ly) > 0.15 ? IN.ly : 0, lx = Math.abs(IN.lx) > 0.15 ? IN.lx : 0, ry = Math.abs(IN.ry) > 0.15 ? IN.ry : 0;
				try {
					g.method("get_transform").invoke().method("set_position").invoke(v3(
						p[0] + (f[0] * ly + r[0] * lx) * 12 * dt,
						p[1] + ry * 12 * dt,
						p[2] + (f[2] * ly + r[2] * lx) * 12 * dt));
				} catch { }
			}
		}
		if (Y.triggerFly.v && IN.rt && hp) {
			try { g.method("get_transform").invoke().method("set_position").invoke(v3(hp[0] + hf[0] * 12 * dt, hp[1] + hf[1] * 12 * dt, hp[2] + hf[2] * 12 * dt)); } catch { }
		}
		if (Y.upDown.v) {
			const rb = rigidbodyOf();
			if (rb) {
				if (IN.rt && !IN.rg) { try { rb.method("AddForce", 2).invoke(v3(0, 175 * dt, 0), 2); } catch { } }
				if (!IN.rt && IN.rg) { try { rb.method("AddForce", 2).invoke(v3(0, -175 * dt, 0), 2); } catch { } }
				if (IN.rt && IN.rg) { try { rb.method("set_linearVelocity", 1).invoke(v3(0, 0, 0)); } catch { } }
			}
		}
		if (Y.lowG.v || Y.zeroG.v || Y.highG.v) {
			const rb = rigidbodyOf();
			if (rb) {
				const k = Y.zeroG.v ? 9.81 : Y.lowG.v ? 6.66 : -7.77;
				try { rb.method("AddForce", 2).invoke(v3(0, k * dt, 0), 5); } catch { }
			}
		}
		if ((Y.tpGun.v || Y.idGun.v || Y.banGun.v || Y.kickGun.v || Y.groundGun.v || Y.voidGun.v || Y.gayGun.v || Y.blindGun.v || Y.breakGun.v || Y.useItemGun.v) && IN.rg && IN.rt) {
			const p = gunPlayer();
			if (p && now - Y.at > 0.5) {
				Y.at = now;
				if (Y.tpGun.v) { const t = posOfT(p.method("get_transform").invoke()); if (t) teleportMe(v3(t[0], t[1], t[2])); }
				if (Y.idGun.v) { try { notify("ID: " + String(p.method("get_PlayerId").invoke())); } catch { notify("id unavailable"); } }
				if (Y.banGun.v) kickTarget(p);
				if (Y.kickGun.v) kickTarget(p);
				if (Y.groundGun.v) { try { selfRpc(() => p.method("RPC_Teleport").invoke(v3(0, -9999999, 0))); selfRpc(() => p.method("RPC_AddForce").invoke(v3(0, -20000, 0))); } catch { } }
				if (Y.voidGun.v) { try { selfRpc(() => p.method("RPC_Teleport").invoke(v3(0, -99999999, 0))); } catch { } }
				if (Y.gayGun.v) { try { selfRpc(() => p.method("RPC_SetColorHSV").invoke(5, (now * 60) % 255, 1, 1)); } catch { } }
				if (Y.blindGun.v) { try { selfRpc(() => p.method("RPC_SetColorHSV").invoke(NaN, NaN, NaN, NaN)); } catch { } }
				if (Y.breakGun.v) { try { selfRpc(() => p.method("RPC_SetJellyEffect").invoke(1, 1)); } catch { } kickTarget(p); }
				if (Y.useItemGun.v) { try { p.method("HandleUse").invoke(); } catch { } }
			}
		}
		if (Y.legitArms.v || Y.rigGun.v || Y.grabRig.v || Y.prefabOrbit.v) {
			if (Y.legitArms.v) { try { g.method("get_transform").invoke().method("set_localScale").invoke(v3(1.08, 1.08, 1.08)); } catch { } }
			if (Y.grabRig.v && IN.rg) { if (hp) { try { g.method("get_transform").invoke().method("set_position").invoke(v3(hp[0], hp[1], hp[2])); } catch { } } }
			if (Y.rigGun.v && IN.rg) {
				const s = gunRay();
				if (s) { try { g.method("get_transform").invoke().method("set_position").invoke(v3(s.point[0], s.point[1], s.point[2])); } catch { } }
			}
			if (Y.prefabOrbit.v) {
				const n = Math.max(1, Y.prefabOrbitCount.v);
				Y.orbAngle = (Y.orbAngle + 90 * dt) % 360;
				if (now - Y.at2 > 0.05) {
					Y.at2 = now;
					for (let i = 0; i < n; i++) {
						const a = (Y.orbAngle + (360 / n) * i) * Math.PI / 180;
						netSpawn(prefabName(), v3((hp ? hp[0] : 0) + Math.cos(a) * 2, hp ? hp[1] : 0, (hp ? hp[2] : 0) + Math.sin(a) * 2), identityAC);
					}
				}
			}
		}
		// held item mods
		if (Y.jellyHeld.v || Y.bypassContainers.v || Y.grabAnywhere.v || Y.rainbowAll.v || Y.holdScale.v !== 0 || Y.holdHue.v !== 0 || Y.holdSat.v !== 0) {
			const gbo = heldGBO();
			if (gbo) {
				if (Y.jellyHeld.v) try { gbo.method("HandleJellyStrengthChanged").invoke(); } catch { }
				if (Y.holdScale.v !== 0) try { gbo.method("set_scaleModifier", 1).invoke(Y.holdScale.v); } catch { }
				if (Y.holdHue.v !== 0) try { gbo.method("set_colorHue", 1).invoke(Y.holdHue.v); } catch { }
				if (Y.holdSat.v !== 0) try { gbo.method("set_colorSaturation", 1).invoke(Y.holdSat.v); } catch { }
				if (Y.bypassContainers.v) {
					try {
						const cfg = gbo.field("equippingConfig").value;
						if (cfg && !cfg.isNull()) {
							try { cfg.field("allowAddToQuiver").value = true; } catch { }
							try { cfg.field("allowAddToBag").value = true; } catch { }
						}
					} catch { }
				}
				if (Y.grabAnywhere.v) try { gbo.field("_allowGrabAnywhere").value = true; } catch { }
			}
			if (Y.rainbowAll.v && GBOCls && now - Y.at > 0.1) {
				Y.palette = (Y.palette + 15) % 255;
				let k = 0;
				for (const o of objectsOf(GBOCls)) { try { o.method("set_colorHue", 1).invoke(Y.palette); k++; if (k > 200) break; } catch { } }
			}
		}
		// hand launchers: left grip + trigger fires the left prefab, right fires right
		if ((IN.lg && IN.lt) || (IN.rg && IN.rt)) {
			if (now - Y.at2 > 0.5) {
				Y.at2 = now;
				const lh = handT(false), rh = handT(true);
				if (IN.lg && IN.lt && lh) { const p = posOfT(lh); if (p) netSpawn(ROCKET_PREFABS[Y.leftIdx.v % ROCKET_PREFABS.length], v3(p[0], p[1], p[2]), identityAC); }
				if (IN.rg && IN.rt && rh) { const p = posOfT(rh); if (p) netSpawn(ROCKET_PREFABS[Y.rightIdx.v % ROCKET_PREFABS.length], v3(p[0], p[1], p[2]), identityAC); }
			}
		}
	}

	function tabInfo(ui: any): void {
		const ok = (b: any) => (b ? C.Text : [1, 0.5, 0.5, 1]);
		ui.text("PrefabGenerator: " + (PrefabGen ? "ok" : "MISSING"), ok(PrefabGen));
		ui.text("NetPlayer: " + (NetPlayerCls ? "ok" : "MISSING"), ok(NetPlayerCls));
		ui.text("Physics: " + (Physics ? "ok" : "MISSING"), ok(Physics));
		ui.text("AudioClip: " + (AudioClipCls ? "ok" : "MISSING"), ok(AudioClipCls));
		ui.text("voice recorder: " + (recorder() ? "ok" : "not in a room"), ok(recorder()));
		ui.text("spawns ok/fail: " + SP.ok + " / " + SP.fail);
		if (ui.button("dump diagnostics to log")) acLog(acDiag());
	}

	const GUNS = [
		{ label: "Kill gun", on: ref(false), run: (p: any) => { const dmg = DamageInfo.method("get_Null", 0).invoke(); selfRpc(() => p.method("RPC_PlayerHit", 5).invoke(9999, posOfT(p.method("get_transform").invoke()), zeroVec(), dmg, false)); }, desc: "9999 damage, single target" },
		{ label: "Fling gun", on: ref(false), run: (p: any) => { selfRpc(() => { p.method("RPC_Teleport").invoke(v3(0, -9999999, 0)); p.method("RPC_AddForce").invoke(v3(0, 2000, 0)); }); }, desc: "launches them up" },
		{ label: "Void gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_Teleport").invoke(v3(0, -99999999, 0))); }, desc: "under the map" },
		{ label: "TP-to-me gun", on: ref(false), run: (p: any) => { const c = posOfT(headTAC()); if (c) selfRpc(() => p.method("RPC_Teleport").invoke(v3(c[0], c[1], c[2]))); }, desc: "pulls them to you" },
		{ label: "Grab gun (hold)", on: ref(false), run: (p: any) => { const h = posOfT(handT(true)); if (h) selfRpc(() => p.method("RPC_Teleport").invoke(v3(h[0], h[1], h[2]))); }, desc: "drags them to your hand" },
		{ label: "Jelly gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_SetJellyEffect").invoke(AC.jellyAmount.v, AC.jellyAmount.v)); }, desc: "wobble" },
		{ label: "Stinky gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_TagAsStinky").invoke()); }, desc: "stink tag" },
		{ label: "Poor gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_AddPlayerMoney").invoke(-100)); }, desc: "drains nuts" },
		{ label: "Rich gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_AddPlayerMoney").invoke(9999999)); }, desc: "gives nuts" },
		{ label: "Colour gun", on: ref(false), run: (p: any) => { selfRpc(() => p.method("RPC_SetColorHSV").invoke(5, (timeAC * 60) % 255, 1, 1)); }, desc: "cycles their colour" },
		{ label: "Lag gun", on: ref(false), run: lagGun, desc: "shoves + object spray, rate limited" },
		{ label: "Crash gun", on: ref(false), run: crashGun, desc: "heavy burst, one press per 1.5s" },
	];
	let _lookIdx = 0;
	void _lookIdx;
	let linePool: any[] = [];
	let gunCooldown = 0;
	let hooked = false;
	let cp: any = null;
	let platL: any = null, platR: any = null;
	let lightObj: any = null;
	let rapidAt = 0;
	let lagAt = 0, crashAt = 0;
	let orbitObjs: any[] = [], orbitAngle = 0;
	let spiralObjs: any[] = [];
	let selfRpcDepth = 0;

	/* ── gun / mob / prefab gun loops, one place ─────────────────────────── */
	function runGuns(): void {
		const active = (GUNS as any).some((g: any) => g.on.v);
		const wantSpawn = ACX.gunSpawn.v || ACX.gunPrefab.v || ACX.gunMob.v;
		if (!active && !wantSpawn) return;
		if (!IN.rg) return;
		const g = gunRay();
		if (!g || !IN.rt) return;
		const now = timeAC;
		if (now < gunCooldown) return;
		gunCooldown = now + 0.15;
		for (const gun of (GUNS as any)) {
			if (!gun.on.v) continue;
			const p = gunPlayer();
			if (!p || !mayHit(p)) continue;
			try { gun.run(p); } catch (e) { notify(gun.label + ": " + e); }
		}
		if (ACX.gunSpawn.v) spawnItem(currentItem(), g.point);
		if (ACX.gunPrefab.v) netSpawn(prefabName(), g.point, identityAC);
		if (ACX.gunMob.v) spawnMobAt(currentMob(), g.point);
	}

	/* ── movement, player mods, visual mods ──────────────────────────────── */

	function cpPlace(): void {
		const c = posOfT(headTAC());
		if (!c) return;
		cp = v3(c[0], c[1], c[2]);
		notify("checkpoint set");
	}
	function cpReturn(): void { if (cp) { teleportMe(cp); notify("returned"); } }

	function runMovement(): void {
		const gtp = acInst();
		if (!gtp) return;

		// direction in head space, so it steers where you look
		const camF = get3(headTAC(), "get_forward") ?? [0, 0, 1];
		const camR = get3(headTAC(), "get_right") ?? [1, 0, 0];
		const flat = norm([camF[0], 0, camF[2]]);
		const rightFlat = norm([camR[0], 0, camR[2]]);
		const dz = 0.15;
		const lx = Math.abs(IN.lx) > dz ? IN.lx : 0;
		const ly = Math.abs(IN.ly) > dz ? IN.ly : 0;
		const rx = Math.abs(IN.rx) > dz ? IN.rx : 0;
		const ry = Math.abs(IN.ry) > dz ? IN.ry : 0;

		// "Fly" is hold-right-primary (as the checkbox says); joystick fly is
		// sticks-only. Either way the body is velocity driven, not teleported.
		const holdFly = AC.fly.v && IN.rp;
		const stickFly = FLY.stick.v && (lx !== 0 || ly !== 0 || ry !== 0);
		const wantFly = holdFly || stickFly;
		if (wantFly) {
			if (!FLY.on) { FLY.on = true; flyGuard(true); }
			const dir: number[] = [
				flat[0] * ly + rightFlat[0] * lx,
				0,
				flat[2] * ly + rightFlat[2] * lx,
			];
			const vert = (IN.rt ? FLY.vertical.v : 0) - (IN.lt ? FLY.vertical.v : 0);
			flyTick(dir, vert + ry);
		} else {
			if (FLY.on) { FLY.on = false; flyGuard(false); }
		}

		if (AC.noclip.v) {
			try {
				const g = gtp;
				const f = GTPlayerCls.fields.find((x: any) => x.name.indexOf("ignoreHeadCollisions") >= 0);
				if (f) f.value = !!IN.rt;
			} catch { }
		}

		if (AC.sizeChanger.v) {
			try {
				const fld = GTPlayerCls.fields.find((x: any) => x.name.indexOf("playerScale") >= 0);
				if (fld) {
					let s = Number(fld.value) || 1;
					if (IN.rt) s += 0.01;
					if (IN.lt) s -= 0.01;
					s = Math.max(0.1, Math.min(20, s));
					fld.value = s;
				}
			} catch { }
		}

		// platforms
		for (const side of [0, 1]) {
			const held = side === 0 ? IN.lg : IN.rg;
			if (AC.platformGrip.v && held) {
				const h = posOfT(handT(side === 1));
				const cur = side === 0 ? platL : platR;
				if (h) {
					if (!cur || !alive2(cur)) {
						const made = platform([h[0], h[1] - 0.18, h[2]], [0.24, 0.025, 0.24], [0.95, 0.4, 0.03, 0.9]);
						if (side === 0) platL = made; else platR = made;
					} else {
						try { cur.method("get_transform").invoke().method("set_position").invoke(v3(h[0], h[1] - 0.18, h[2])); } catch { }
					}
				}
			} else {
				if (side === 0 && platL) { destroy(platL); platL = null; }
				if (side === 1 && platR) { destroy(platR); platR = null; }
			}
		}
	}
	function runPlayerMods(): void {
		const me = myNetPlayer();
		if (!me) return;
		if (AC.freezeVel.v) {
			const rb = rigidbodyOf();
			if (rb) { try { rb.method("set_linearVelocity", 1).invoke(v3(0, 0, 0)); } catch { } }
		}
		if (AC.invincible.v) { try { me.method("set_isInvincible").invoke(true); } catch { } }
		if (AC.jellySelf.v) { try { selfRpc(() => me.method("RPC_SetJellyEffect").invoke(AC.jellyAmount.v, AC.jellyAmount.v)); } catch { } }
		if (AC.infSell.v) {
			try {
				const gbi = acClass("AnimalCompany.GrabbableItem");
				if (gbi && !(gbi as any).__infSell) {
					(gbi as any).__infSell = true;
					try { gbi.method("get_sellValue", 0).implementation = function () { return 999999; }; } catch { }
					try { gbi.method("get_additionalSellValue", 0).implementation = function () { return 999999; }; } catch { }
				}
			} catch { }
		}
	}
	function runVisual(): void {
		if (AC.fullbright.v) {
			try {
				const LightCls = asmCore.tryClass("UnityEngine.Light");
				if (!lightObj || !alive2(lightObj)) {
					lightObj = newGO("ac_fullbright");
					if (LightCls) {
						const l = addComp(lightObj, LightCls);
						if (l) { l.method("set_intensity").invoke(5.0); l.method("set_range").invoke(999.0); }
					}
				}
				const h = posOfT(headTAC());
				if (h && lightObj) lightObj.method("get_transform").invoke().method("set_position").invoke(v3(h[0], h[1], h[2]));
			} catch { }
		} else if (lightObj) { destroy(lightObj); lightObj = null; }
		if (AC.tracers.v || AC.tracersMobs.v) {
			if (timeAC - PERF.tracerAt >= 1 / Math.max(1, PERF.heavy.tracersHz)) {
				PERF.tracerAt = timeAC;
				drawTracers();
			}
		} else if (linePool.length) {
			for (const l of linePool) { try { l.method("get_gameObject").invoke().method("SetActive").invoke(false); } catch { } }
		}
	}
	function lineAt(i: number): any {
		while (linePool.length <= i) {
			try {
				const go = newGO("ac_tracer_" + linePool.length);
				const lr = addComp(go, asmCore.tryClass("UnityEngine.LineRenderer"));
				if (!lr) throw new Error("no LineRenderer");
				const sh = Shader.method("Find").invoke(Il2Cpp.string("Sprites/Default"));
				if (sh && !sh.isNull()) lr.method("get_material").invoke().method("set_shader").invoke(sh);
				lr.method("set_startWidth").invoke(0.02);
				lr.method("set_endWidth").invoke(0.02);
				lr.method("set_useWorldSpace").invoke(true);
				lr.method("set_positionCount").invoke(2);
				linePool.push(lr);
			} catch (e) { errOnce("tracer", e); return null; }
		}
		return linePool[i];
	}
	function drawTracers(): void {
		const from = posOfT(handT(true)) ?? posOfT(headTAC());
		if (!from) return;
		let i = 0;
		const done = (lr: any, to: number[]) => {
			try {
				lr.method("get_gameObject").invoke().method("SetActive").invoke(true);
				lr.method("set_position", 2).invoke(0, v3(from[0], from[1], from[2]));
				lr.method("set_position", 2).invoke(1, v3(to[0], to[1], to[2]));
			} catch { }
		};
		if (AC.tracersMobs.v) {
			for (const p of allPlayers()) {
				const t = posOfT(p.method("get_transform").invoke());
				const lr = t ? lineAt(i++) : null;
				if (lr && t) done(lr, t);
			}
		}
		if (AC.tracers.v && GBOCls) {
			for (const o of objectsOf(GBOCls)) {
				const t = posOfT(o.method("get_transform").invoke());
				const lr = t ? lineAt(i++) : null;
				if (lr && t) done(lr, t);
				if (i > 190) break;
			}
		}
		for (let k = i; k < linePool.length; k++) { try { linePool[k].method("get_gameObject").invoke().method("SetActive").invoke(false); } catch { } }
	}
	function applyLookToRoom(): void {
		if (!GBOCls) return;
		const look = rolledLook();
		let n = 0;
		for (const o of objectsOf(GBOCls)) { if (applyLook(o, look)) n++; if (n > 400) break; }
		notify("applied to " + n + " items");
	}

	/* ── ESP and name tags ─────────────────────────────────────────────────
	   One world-space canvas, one label per player, re-positioned from the
	   tracked camera every frame. Text is a plain UI.Text, so it renders
	   through whatever shader the menu already found. Nothing here calls
	   FindObjectsOfType except on the throttled player list.               */

	const ESP = {
		on: ref(false), names: ref(true), distance: ref(true), box: ref(true),
		onlyTargets: ref(false),
		rate: ref(12),
		canvas: null as any, canvasT: null as any,
		labels: new Map<string, { go: any; tr: any; txt: any; tag: any }>(),
		pending: new Map<string, string>(),
		at: -1, built: false,
		maxDist: 300,
	};
	let espMaxDist: { v: number } = ref(300);
	function espRoot(): any {
		if (ESP.canvas && alive2(ESP.canvas)) return ESP.canvas;
		const go = newGO("ac_esp_root");
		persist(go);
		const cv = addComp(go, Canvas);
		if (cv) {
			try { cv.method("set_renderMode", 1).invoke(2); } catch { }        // world space
			try { cv.method("set_sortingOrder", 1).invoke(30000); } catch { }
		}
		ESP.canvas = keep(go);
		ESP.canvasT = keep(go.method("get_transform").invoke());
		return go;
	}
	function espLabel(key: string): any {
		let e = ESP.labels.get(key);
		if (e && alive2(e.go)) return e;
		const root = espRoot();
		if (!root) return null;
		const go = newGO("ac_esp_" + key);
		const txt = keep(addComp(go, UIText));
		const tr = keep(go.method("get_transform").invoke());
		if (ESP.canvasT) call(tr, "SetParent", ESP.canvasT, false);
		if (txt) {
			call(txt, "set_horizontalOverflow", 1);
			call(txt, "set_verticalOverflow", 1);
			try { txt.method("set_raycastTarget", 1).invoke(false); } catch { }
			if (font) call(txt, "set_font", font);
			call(txt, "set_fontSize", 18);
			call(txt, "set_alignment", ALIGN_CENTER);
			try { txt.method("set_color", 1).invoke(col([1, 1, 1, 1])); } catch { }
		}
		call(tr, "set_localScale", v3(1, 1, 1));
		e = { go, tr, txt, tag: "" };
		ESP.labels.set(key, e);
		return e;
	}
	function espDrop(key: string): void {
		const e = ESP.labels.get(key);
		if (e) { try { destroy(e.go); } catch { } ESP.labels.delete(key); }
	}
	// put a world point a little to the right of the camera, at hand-ish scale
	function espPlace(tr: any, world: number[], cameraPos: number[], cameraFwd: number[]): void {
		const right = norm(cross([0, 1, 0], cameraFwd));
		const up = norm(cross(cameraFwd, right));
		const toward = norm(sub(world, cameraPos));
		const dist = len(sub(world, cameraPos));
		const p = add(add(world, mul(right, 0.0)), mul(up, 0.28 + dist * 0.004));
		call(tr, "set_position", v3(p[0], p[1], p[2]));
		try { tr.method("set_rotation", 1).invoke(qt(quatFromBasis(right, up, mul(toward, -1)))); } catch { }
		const s = Math.max(0.00035, Math.min(0.0022, 0.00042 * (1 + dist * 0.06)));
		call(tr, "set_localScale", v3(s, s, s));
	}
	function runEsp(): void {
		if (!ESP.on.v) {
			if (ESP.built) {
				for (const k of Array.from(ESP.labels.keys())) espDrop(k);
				if (ESP.canvas && alive2(ESP.canvas)) { try { destroy(ESP.canvas); } catch { } ESP.canvas = null; ESP.canvasT = null; }
				ESP.built = false;
			}
			return;
		}
		if (timeAC - ESP.at < 1 / Math.max(1, ESP.rate.v)) return;
		ESP.at = timeAC;
		ESP.built = true;
		const cam = rig.head;
		const cp = cam ? posOfT(cam) : posOfT(headTAC());
		const cf = cam ? get3(cam, "get_forward") : [0, 0, 1];
		if (!cp || !cf) return;
		espRoot();
		const seen = new Set<string>();
		for (const p of allPlayers()) {
			const key = (() => { try { return String(p.handle); } catch { return "x"; } })();
			seen.add(key);
			if (ESP.onlyTargets.v && !wlHas(p)) continue;
			const t = p.method("get_transform").invoke();
			const wp = posOfT(t);
			if (!wp) continue;
			const d = Math.hypot(wp[0] - cp[0], wp[1] - cp[1], wp[2] - cp[2]);
			if (d > ESP.maxDist) { espDrop(key); continue; }
			const e = espLabel(key);
			if (!e) continue;
			const name = playerName(p);
			const line = (ESP.names.v ? name : "") + (ESP.distance.v ? (ESP.names.v ? "  " : "") + Math.round(d) + "m" : "");
			if (e.txt && e.tag !== line) { try { e.txt.method("set_text", 1).invoke(Il2Cpp.string(line)); } catch { } e.tag = line; }
			espPlace(e.tr, v3(wp[0], wp[1] + 0.35, wp[2]), cp, cf);
			try { e.go.method("SetActive").invoke(true); } catch { }
		}
		for (const k of Array.from(ESP.labels.keys())) if (!seen.has(k)) espDrop(k);
	}
	/* ── clones ────────────────────────────────────────────────────────────
	   ac.ts cloned NetPlayer through the runner's 6-arg Spawn by hand-building
	   Nullable<T> field arrays. That worked only sometimes, and the clones it
	   did make fought the game over rig data. This one helper does the spawn
	   once, correctly typed, and every clone feature uses it.               */

	function spawnNetPlayerAt(pos: any, rot: any): any {
		const run = fusRunner();
		if (!run || !PrefabGen) return null;
		// 1) the prefab the runner actually carries for players
		let prefab: any = null;
		try {
			const src = run.field("_config").value.field("PrefabTable").value.field("_sources").value;
			const n = src.method("get_Count").invoke() as number;
			for (let i = 0; i < n; i++) {
				try {
					const s = src.method("get_Item").invoke(i);
					const d = String(s.method("get_Description").invoke());
					if (d.indexOf("NetworkPlayer") >= 0 || d.indexOf("NetPlayer") >= 0) {
						const o = s.method("WaitForResult").invoke();
						if (o && !o.isNull()) { prefab = o; break; }
					}
				} catch { }
			}
		} catch (e) { acLog("clone prefab lookup: " + e); }
		if (!prefab) { notify("clone: no player prefab in the runner table"); return null; }

		let localRef: any = null;
		try { localRef = run.method("get_LocalPlayer").invoke(); } catch { }

		// 2) the 6-arg Spawn, with the parameter types read off the overload
		let spawnM: any = null;
		try {
			for (const ov of run.method("Spawn").overloads()) {
				const p = ov.parameters;
				if (ov.isGeneric || p.length !== 6) continue;
				if (!String(p[0].type.name).includes("Fusion.NetworkObject")) continue;
				spawnM = ov; break;
			}
		} catch { }
		if (!spawnM) { notify("clone: no usable Spawn overload"); return null; }

		try {
			const pa = nullableOf(spawnM.parameters[1].type, flatValue(spawnM.parameters[1].type, pos ?? identityAC), true);
			const ra = nullableOf(spawnM.parameters[2].type, flatValue(spawnM.parameters[2].type, rot ?? identityAC), true);
			const aa = nullableOf(spawnM.parameters[3].type, flatValue(spawnM.parameters[3].type, localRef), localRef != null);
			const oa = spawnM.parameters[4].type.class.isValueType ? zeroOf(spawnM.parameters[4].type) : nullRef();
			const obj = spawnM.bind(run).invoke(prefab, pa, ra, aa, oa, 0);
			if (!obj || obj.isNull()) { notify("clone: spawn returned null"); return null; }
			SP.ok++;
			return obj;
		} catch (e) {
			SP.lastError = "clone: " + e;
			notify("clone failed: " + e);
			return null;
		}
	}
	function netPlayerOf(obj: any): any {
		if (!obj || !NetPlayerCls) return null;
		try {
			const np = obj.method("GetComponent", 1).inflate(NetPlayerCls).invoke();
			return np && !np.isNull() ? np : null;
		} catch { return null; }
	}

	const CLONES = {
		list: [] as { np: any; tf: any; pos: any; rot: any }[],
		orbit: ref(false), follow: ref(false), angle: 0,
		lastAt: 0,
	};
	function cloneCount(): number { return CLONES.list.length; }
	function clearClones(): void {
		for (const c of CLONES.list) {
			try {
				const go = c.np.method("get_gameObject").invoke();
				if (go && !go.isNull()) destroy(go);
			} catch { }
		}
		CLONES.list = [];
		notify("clones cleared");
	}
	function cloneAt(pos: any, rot: any = null, copyRig = true): any {
		const obj = spawnNetPlayerAt(pos, rot ?? (rig.head ? get3(rig.head, "get_rotation") : identityAC));
		if (!obj) return null;
		const np = netPlayerOf(obj);
		if (!np) return null;
		const me = myNetPlayer();
		if (copyRig && me) {
			// one frame late: the components come up after the spawn returns
			SP.pending.push({ obj, look: null, frame: frameTickNo });
			try {
				const rigData = me.method("get_rigData", 0).invoke();
				if (rigData && !rigData.isNull()) np.method("set_rigData", 1).invoke(rigData);
			} catch { }
			try {
				const vol = me.method("get_playerVolume", 0).invoke();
				if (vol && !vol.isNull()) np.method("set_playerVolume", 1).invoke(vol);
			} catch { }
		}
		try { np.method("set_isInvincible").invoke(true); } catch { }
		const entry = { np, tf: obj.method("get_transform").invoke(), pos, rot };
		CLONES.list.push(entry);
		return entry;
	}
	function spawnCloneRing(n: number, r: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		let made = 0;
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			if (cloneAt(v3(c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r))) made++;
		}
		notify("clones: " + made + "/" + n);
	}
	function spawnCloneLine(n: number, gap: number): void {
		const c = posOfT(headTAC());
		if (!c) return;
		let made = 0;
		for (let i = 0; i < n; i++) {
			if (cloneAt(v3(c[0] + (i - (n - 1) / 2) * gap, c[1], c[2]))) made++;
		}
		notify("clones: " + made + "/" + n);
	}
	function runClones(): void {
		if (!CLONES.list.length) return;
		if (timeAC - CLONES.lastAt < 1 / 30) return;
		CLONES.lastAt = timeAC;
		const c = posOfT(headTAC());
		if (!c) return;
		if (CLONES.orbit.v) {
			CLONES.angle = (CLONES.angle + 90 * dtAC) % 360;
			for (let i = 0; i < CLONES.list.length; i++) {
				const a = (CLONES.angle + (360 / CLONES.list.length) * i) * Math.PI / 180;
				try { CLONES.list[i].tf.method("set_position", 1).invoke(v3(c[0] + Math.cos(a) * 2, c[1], c[2] + Math.sin(a) * 2)); } catch { }
			}
		} else if (CLONES.follow.v) {
			for (const cl of CLONES.list) {
				try { cl.tf.method("set_position", 1).invoke(v3(c[0], c[1], c[2])); } catch { }
			}
		}
	}

	/* ── invisible, flying and free cam all live together below ───────────── */

	const FLY = {
		stick: ref(false), hold: ref(true), speed: ref(9), vertical: ref(1),
		on: false, saved: null as any,
	};
	const FCAM = {
		on: ref(false), speed: ref(6), active: false,
		view: null as any, saved: false, savedPos: null as any, savedRot: null as any,
	};
	const INVIS = {
		on: ref(false), active: false,
		savedBody: null as any, savedRot: null as any, savedColl: null as any,
	};

	/* ── flying ────────────────────────────────────────────────────────────
	   The ac.ts "Fly" wrote the player transform directly, so the rigidbody
	   still owned the position and dragged you back down the moment you let
	   go - that is the falling. Flying is now: gravity off, velocity driven,
	   and body constraints freed while the mode is on, restored after.      */

	function rigidbodyOf(): any {
		// the instance field first (that is what the game's own code uses),
		// then the collider's attached body, then nothing - never a stale cache
		try {
			const direct = acField(acInst(), "_playerRigidBody");
			if (direct && !direct.isNull()) return direct;
		} catch { }
		try {
			const bc = acField(acInst(), "bodyCollider");
			if (!bc) return null;
			for (const m of ["get_attachedRigidbody", "get_attachedRigidBody"]) {
				try {
					const rig = bc.method(m, 0).invoke();
					if (rig && !rig.isNull()) return rig;
				} catch { }
			}
		} catch { }
		return null;
	}
	function flyGuard(enable: boolean): void {
		const rb = rigidbodyOf();
		if (!rb) return;
		if (enable && !FLY.saved) {
			FLY.saved = {
				rb,
				gravity: (() => { try { return rb.method("get_useGravity", 0).invoke(); } catch { return true; } })(),
				constraints: (() => { try { return rb.method("get_constraints", 0).invoke(); } catch { return null; } })(),
			};
		}
		if (enable) {
			try { rb.method("set_useGravity", 1).invoke(false); } catch { }
			try { rb.method("set_constraints", 1).invoke(0); } catch { }
		} else if (FLY.saved && FLY.saved.rb) {
			try { FLY.saved.rb.method("set_useGravity", 1).invoke(FLY.saved.gravity); } catch { }
			try { if (FLY.saved.constraints !== null) FLY.saved.rb.method("set_constraints", 1).invoke(FLY.saved.constraints); } catch { }
			FLY.saved = null;
		}
	}
	function flyTick(dir: number[] | null, up: number): void {
		const rb = rigidbodyOf();
		const sp = FLY.speed.v;
		const v = dir ? v3(dir[0] * sp, (dir[1] + up) * sp, dir[2] * sp) : v3(0, up * sp, 0);
		if (rb) {
			// zero first: leftover momentum between frames is what made it sag
			try { rb.method("set_linearVelocity", 1).invoke(v3(0, 0, 0)); } catch { }
			try { rb.method("set_linearVelocity", 1).invoke(v); return; } catch { }
		}
		// no rigidbody access on this build: move the body collider itself,
		// which keeps the physics collider (and so the camera) with you
		const body = bodyT();
		const p = posOfT(body);
		if (!body || !p) return;
		try {
			body.method("set_position", 1).invoke(v3(
				p[0] + (dir ? dir[0] * sp * dtAC : 0),
				p[1] + (dir ? (dir[1] + up) * sp * dtAC : up * sp * dtAC),
				p[2] + (dir ? dir[2] * sp * dtAC : 0),
			));
		} catch { }
	}

	/* ── free cam ──────────────────────────────────────────────────────────
	   The game's player view is driven every frame by the rig, so a real
	   detached camera means taking the view object off the rig and driving
	   it by hand. Body stays put; the camera flies and snaps back.          */

	function playerView(): any {
		try {
			const pc = PCCls ? PCCls.method("get_instance", 0).invoke() : null;
			if (!pc || pc.isNull()) return null;
			const v = pc.method("get_playerView", 0).invoke();
			return v && !v.isNull() ? v : null;
		} catch { return null; }
	}
	function freeCamEnter(): void {
		const v = playerView();
		if (!v) { notify("free cam: no player view yet"); FCAM.on.v = false; return; }
		FCAM.view = v;
		const camField = (() => { try { const c = v.field("_cameraTransform").value; return c && !c.isNull() ? c : null; } catch { return null; } })();
		if (!camField) { notify("free cam: no camera transform"); FCAM.on.v = false; return; }
		FCAM.savedPos = posOfT(camField);
		FCAM.savedRot = (() => { try { return camField.method("get_rotation", 0).invoke(); } catch { return null; } })();
		FCAM.active = true;
		notify("free cam on - sticks to move, trigger up, grip down");
	}
	function freeCamExit(): void {
		if (!FCAM.active) return;
		FCAM.active = false;
		const cam = (() => { try { return FCAM.view.field("_cameraTransform").value; } catch { return null; } })();
		if (cam && !cam.isNull()) {
			if (FCAM.savedPos) { try { cam.method("set_position", 1).invoke(v3(FCAM.savedPos[0], FCAM.savedPos[1], FCAM.savedPos[2])); } catch { } }
			if (FCAM.savedRot) { try { cam.method("set_rotation", 1).invoke(FCAM.savedRot); } catch { } }
		}
		FCAM.on.v = false;
		notify("free cam off");
	}
	function runFreeCam(): void {
		if (FCAM.on.v && !FCAM.active) freeCamEnter();
		if (!FCAM.active) return;
		if (!FCAM.on.v) { freeCamExit(); return; }
		const cam = (() => { try { return FCAM.view.field("_cameraTransform").value; } catch { return null; } })();
		if (!cam || cam.isNull()) { FCAM.active = false; return; }
		const p = posOfT(cam);
		if (!p) return;
		const dz = 0.15;
		const lx = Math.abs(IN.lx) > dz ? IN.lx : 0;
		const ly = Math.abs(IN.ly) > dz ? IN.ly : 0;
		const f = norm(get3(cam, "get_forward") ?? [0, 0, 1]);
		const r = norm(get3(cam, "get_right") ?? [1, 0, 0]);
		const sp = FCAM.speed.v * dtAC;
		const up = (IN.rt ? 1 : 0) - (IN.lg ? 1 : 0);
		const nx = p[0] + (f[0] * ly + r[0] * lx) * sp;
		const ny = p[1] + (f[1] * ly + up) * sp;
		const nz = p[2] + (f[2] * ly + r[2] * lx) * sp;
		try { cam.method("set_position", 1).invoke(v3(nx, ny, nz)); } catch { }
	}

	/* ── invisible ─────────────────────────────────────────────────────────
	   The ac.ts version wrote [0, -99999, 0] into the player-view camera and
	   then tried to put it back from headCollider, which the body had already
	   moved out from under. Here the body collider is parked, the camera keeps
	   tracking your head so the world stays put, and the exact saved pose and
	   collider states are restored on the way out.                          */

	function invisOn(): void {
		if (INVIS.active) return;
		const body = bodyT();
		if (!body) { notify("invisible: no body transform"); INVIS.on.v = false; return; }
		INVIS.savedBody = posOfT(body);
		INVIS.savedRot = (() => { try { return body.method("get_rotation", 0).invoke(); } catch { return null; } })();
		INVIS.savedColl = [];
		try {
			const bc = acField(acInst(), "bodyCollider");
			const hc = acField(acInst(), "headCollider");
			for (const c of [bc, hc]) {
				if (!c) continue;
				const en = (() => { try { return c.method("get_enabled", 0).invoke(); } catch { return null; } })();
				const trig = (() => { try { return c.method("get_isTrigger", 0).invoke(); } catch { return null; } })();
				INVIS.savedColl.push({ c, en, trig });
				try { c.method("set_enabled", 1).invoke(false); } catch { }
				try { c.method("set_isTrigger", 1).invoke(true); } catch { }
			}
		} catch { }
		INVIS.active = true;
	}
	function invisOff(): void {
		if (!INVIS.active) return;
		INVIS.active = false;
		const body = bodyT();
		if (body && INVIS.savedBody) {
			try { body.method("set_position", 1).invoke(v3(INVIS.savedBody[0], INVIS.savedBody[1], INVIS.savedBody[2])); } catch { }
			if (INVIS.savedRot) { try { body.method("set_rotation", 1).invoke(INVIS.savedRot); } catch { } }
		}
		for (const s of (INVIS.savedColl ?? [])) {
			try { if (s.en !== null) s.c.method("set_enabled", 1).invoke(s.en); } catch { }
			try { if (s.trig !== null) s.c.method("set_isTrigger", 1).invoke(s.trig); } catch { }
		}
		INVIS.savedColl = null;
		const rb = rigidbodyOf();
		if (rb) { try { rb.method("set_linearVelocity", 1).invoke(v3(0, 0, 0)); } catch { } }
	}
	function identityRotation(): any { return (() => { try { return Quaternion.method("get_identity", 0).invoke(); } catch { return identityAC; } })(); }
	function runInvisible(): void {
		if (INVIS.on.v && !INVIS.active) invisOn();
		if (!INVIS.on.v && INVIS.active) invisOff();
		if (!INVIS.active) return;
		const body = bodyT();
		if (body) { try { body.method("set_position", 1).invoke(v3(-99999, -99999, -99999)); } catch { } }
		try {
			const view = playerView();
			if (view) {
				const camT = view.field("_cameraTransform").value;
				if (camT && !camT.isNull()) {
					const h = posOfT(headTAC());
					if (h) {
						try { camT.method("set_position", 1).invoke(v3(h[0], h[1], h[2])); } catch { }
						try { camT.method("set_rotation", 1).invoke(get3(headTAC(), "get_rotation") ?? identityRotation()); } catch { }
					}
				}
			}
		} catch { }
	}

	/* ── game-side hooks: the toggles above are only real once these land ── */

	function hookBool(cls: any, name: string, allow: () => boolean, value: any): void {
		if (!cls) return;
		try {
			const m = cls.method(name, 0);
			m.implementation = function () {
				try { if (allow()) return value; } catch { }
				try { return m.invokeRaw(this); } catch { return value; }
			};
		} catch { /* method not in this build */ }
	}
	function hookVoid(cls: any, name: string, fn: (self: any) => void): void {
		if (!cls) return;
		try {
			const m = cls.method(name, 0);
			m.implementation = function () {
				fn(this);
				try { return m.invokeRaw(this); } catch { }
			};
		} catch { }
	}
	function hardenPlayer(): void {
		if (hooked) return;
		hooked = true;

		// ammo / reload / overheat getters
		hookBool(acClass("AnimalCompany.FlareGun"), "get_hasAmmo", () => AC.infAmmo.v, true);
		hookBool(acClass("AnimalCompany.ZiplineGun"), "get_isLoaded", () => AC.infAmmo.v, true);
		hookBool(acClass("AnimalCompany.Revolver"), "get_ammoLoaded", () => AC.infAmmo.v, 255);
		hookBool(acClass("AnimalCompany.Revolver"), "get_isHammerCocked", () => AC.infAmmo.v, true);
		hookBool(acClass("AnimalCompany.AutoReloadGun"), "get__ammoLeft", () => AC.infAmmo.v, 255);
		hookBool(acClass("AnimalCompany.Shotgun"), "get__ammoLeft", () => AC.infAmmo.v, 255);
		hookBool(acClass("AnimalCompany.RPG"), "get_loadedState", () => AC.infAmmo.v, 1);

		// shotgun cooldown: the reload machinery is a set of timers, so blank them
		const SG = acClass("AnimalCompany.Shotgun");
		for (const n of ["UpdateReload", "ReloadUpdate"]) {
			hookVoid(SG, n, (self) => {
				if (AC.noShotgunCd.v) { try { self.field("_reloadTimer").value = 0; } catch { } }
			});
		}

		// mining laser
		hookVoid(acClass("AnimalCompany.MiningLaser"), "OnUpdate", (self) => {
			if (AC.noLaserHeat.v) {
				for (const f of ["_overheatPenaltyDelay", "_regenDelay", "_hitInterval", "_consumedFuelPerSecond"]) {
					try { self.field(f).value = 0; } catch { }
				}
				try { self.field("__didOverheat").value = false; } catch { }
				try { self.field("__fuel").value = self.field("_maxFuel").value; } catch { }
			}
			if (AC.infLaserRange.v) { try { self.field("_maxDistance").value = 9999; } catch { } }
		});

		// inventory / stash
		try {
			const GBO = GBOCls;
			for (const n of ["get_allowAttachToBack", "get_allowAttachToHip"]) {
				const m = GBO.method(n, 0);
				m.implementation = function () {
					try { const orig = m.invokeRaw(this); return AC.allowAnySlot.v ? true : orig; } catch { return true; }
				};
			}
		} catch { }
		try {
			const util = acClass("AnimalCompany.StashMachine.StashMachineActionsUtility");
			const m = util.method("CanPerformMove", 0);
			m.implementation = function (a: any, b: any, c: any) {
				try { return AC.stashAllowMoves.v ? true : m.invokeRaw(this, a, b, c); } catch { return true; }
			};
		} catch { }
		try {
			const m = ChuteView.method("EjectItem", 0);
			m.implementation = function (item: any) {
				const n = AC.stashDupe.v ? Math.max(1, AC.ejectAmount.v) : 1;
				for (let i = 0; i < n; i++) { try { m.invokeRaw(this, item); } catch { } }
			};
		} catch { }
		try {
			const bp = acClass("AnimalCompany.BackpackItem");
			const m = bp.method("RemoveItem", 0);
			m.implementation = function (key: any) {
				if (AC.backpackDupe.v) return false;
				try { return m.invokeRaw(this, key); } catch { }
			};
		} catch { }

		// RPC mods: nothing hostile from other players lands on you
		installRpcGuard();
		acLog("player hooks installed");
	}
	function runRapidFire(): void {
		if (!AC.rapidFire.v || !IN.rt) return;
		const now = timeAC;
		if (now - rapidAt < 0.016) return;
		rapidAt = now;
		const me = myNetPlayer();
		if (!me) return;
		for (const hand of [1, 0]) {
			try {
				const it = me.method("GetHandInteractor", 1).invoke(hand);
				if (!it || it.isNull()) continue;
				const anchor = it.field("_itemAnchor").value;
				if (!anchor || anchor.isNull()) continue;
				const g = anchor.method("get_grabbableObject").invoke();
				if (!g || g.isNull()) continue;
				try { g.method("HandleTriggerUse", 0).invoke(); } catch { }
			} catch { }
		}
	}

	function zeroVec(): any { return v3(0, 0, 0); }

	/* ── RPC mods ──────────────────────────────────────────────────────────
	   At the instance level an incoming hostile RPC and my own outgoing call
	   look identical: both land on my NetPlayer. So the guard is a window,
	   not a heuristic - every call the suite makes goes through selfRpc(),
	   and anything arriving outside that window is somebody else.            */

	function selfRpc<T>(fn: () => T): T {
		selfRpcDepth++;
		try { return fn(); } finally { selfRpcDepth--; }
	}
	(globalThis as any).selfRpc = selfRpc;
	const RPC = {
		guard: ref(false),
		blockTeleport: ref(true), blockBuff: ref(true), blockColour: ref(true),
		blockJelly: ref(true), blockMoney: ref(false),
		blocked: 0, installed: false, armed: [] as string[],
	};
	function rpcGuardInstall(): void {
		if (RPC.installed) return;
		RPC.installed = true;
		const NP = NetPlayerCls;
		if (!NP) { acLog("RPC guard: no NetPlayer"); return; }
		const rules: { name: string; on: () => boolean }[] = [
			{ name: "RPC_Teleport", on: () => RPC.blockTeleport.v },
			{ name: "RPC_ApplyBuff", on: () => RPC.blockBuff.v },
			{ name: "RPC_SetColorHSV", on: () => RPC.blockColour.v },
			{ name: "RPC_SetJellyEffect", on: () => RPC.blockJelly.v },
			{ name: "RPC_AddPlayerMoney", on: () => RPC.blockMoney.v },
		];
		for (const r of rules) {
			let ols: any[] = [];
			try { ols = NP.method(r.name).overloads(); } catch { continue; }
			for (const ov of ols) {
				try {
					ov.implementation = function (this: any, ...args: any[]) {
						if (RPC.guard.v && selfRpcDepth === 0 && r.on()) { RPC.blocked++; return undefined; }
						// invokeRaw's calling convention differs between builds:
						// some take the args spread, some take one array
						try { return ov.invokeRaw(this, ...args); } catch { }
						try { return ov.invokeRaw(this, args); } catch { }
						return undefined;
					};
					if (RPC.armed.indexOf(r.name) < 0) RPC.armed.push(r.name);
				} catch { }
			}
		}
		acLog("RPC guard armed: " + (RPC.armed.join(", ") || "nothing matched"));
	}
	function installRpcGuard(): void { rpcGuardInstall(); }

	/* ── lag gun and crash gun ────────────────────────────────────────────
	   lag: floods their client with position updates and forced re-sends so
	   their interpolation debt piles up. crash: a heavy burst of network
	   objects and RPCs at their position, which is what makes the client
	   drop frames or disconnect. Both are rate-limited hard so they cannot
	   wedge the room in one press.                                           */

	const HEAVY = {
		lagBurst: ref(12), lagRate: ref(0.35), crashBurst: ref(60),
		crashInterval: ref(1.5),
	};
	function lagGun(p: any): void {
		const now = timeAC;
		if (now - lagAt < HEAVY.lagRate.v) return;
		lagAt = now;
		const where = posOfT(p.method("get_transform").invoke());
		if (!where) return;
		// 1) shove their transform, they have to re-interpolate every packet
		for (let i = 0; i < HEAVY.lagBurst.v; i++) {
			const jitter = v3(where[0] + (Math.random() - 0.5) * 0.4, where[1] + (Math.random() - 0.5) * 0.4, where[2] + (Math.random() - 0.5) * 0.4);
			try { selfRpc(() => p.method("RPC_Teleport").invoke(jitter)); } catch { }
		}
		// 2) and a real object spray at their feet, which costs them spawn +
		//    physics + draw for every one of them
		for (let i = 0; i < Math.max(2, Math.floor(HEAVY.lagBurst.v / 3)); i++) {
			spawnItem("item_rpg_ammo", v3(where[0], where[1] + 0.4, where[2]));
		}
		notify("lag: " + HEAVY.lagBurst.v + " shoves + spray");
	}
	function crashGun(p: any): void {
		const now = timeAC;
		if (now - crashAt < HEAVY.crashInterval.v) { notify("crash gun cooling down"); return; }
		crashAt = now;
		const where = posOfT(p.method("get_transform").invoke());
		if (!where) return;
		const n = Math.min(200, Math.max(10, HEAVY.crashBurst.v));
		// a wall of network objects directly on them
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			netSpawn("RPGRocket", v3(where[0] + Math.cos(a) * 0.6, where[1] + 0.2 + (i % 5) * 0.1, where[2] + Math.sin(a) * 0.6), identityAC);
		}
		// stacked projectiles that all resolve at once
		for (let i = 0; i < Math.floor(n / 2); i++) {
			netSpawn("GrenadeProjectile", v3(where[0], where[1] + 0.5 + i * 0.05, where[2]), identityAC);
		}
		// and the jelly/scale churn that makes the client rebuild meshes
		for (let i = 0; i < 20; i++) {
			try { selfRpc(() => p.method("RPC_SetJellyEffect").invoke(Math.random() * 10, Math.random() * 10)); } catch { }
			try { selfRpc(() => p.method("RPC_SetColorHSV").invoke(5, Math.random() * 255, Math.random(), Math.random())); } catch { }
		}
		notify("crash burst: " + n + " objects on " + playerName(p));
	}

	function wallet(): any {
		try {
			const st = acClass("AnimalCompany.App").method("get_state", 0).invoke();
			const user = st.method("get_user", 0).invoke();
			return user && !user.isNull() ? user.method("get_wallet", 0).invoke() : null;
		} catch { return null; }
	}
	function readCur(getter: string): string {
		const w = wallet();
		if (!w || w.isNull()) return "?";
		try {
			const prim = w.method(getter, 0).invoke();
			if (!prim || prim.isNull()) return "?";
			try { return String(prim.method("GetValue", 0).invoke()); } catch { }
			try { return String(prim.method("get_value", 0).invoke()); } catch { }
			try { return String(prim.field("_value").value); } catch { }
		} catch { }
		return "?";
	}
	function walletLine(): string {
		return "nuts " + readCur("get_softCurrency") + " | cc " + readCur("get_hardCurrency") +
			" | rp " + readCur("get_researchPoints") + " | fish " + readCur("get_fishCurrency");
	}
	function setMyName(name: string): void {
		const me = myNetPlayer();
		if (!me) { notify("name: not in a room yet"); return; }
		try { me.method("set_displayName").invoke(Il2Cpp.string(name)); } catch { }
		try { me.field("cache_displayName").value = Il2Cpp.string(name); } catch { }
		notify("name set: " + name);
	}
	function unlockAll(): void {
		const st = acClass("AnimalCompany.App").method("get_state", 0).invoke();
		const user = st.method("get_user", 0).invoke();
		try { const dev = user.method("get_isDeveloper", 0).invoke(); if (dev && !dev.isNull()) dev.method("set_value").invoke(true); } catch { }
		try {
			const inv = user.method("get_inventory", 0).invoke();
			const all = inv.method("get_devOwnAllAvatarItemsOverride", 0).invoke();
			if (all && !all.isNull()) all.method("set_value").invoke(true);
		} catch { }
		// the per-item flags, so hidden entries show up too
		let n = 0;
		try {
			const items = st.method("get_gameplayItems", 0).invoke().method("get_all", 0).invoke().method("get_Values", 0).invoke();
			const en = items.method("GetEnumerator", 0).invoke();
			while (en.method("MoveNext", 0).invoke()) {
				const it = en.method("get_Current", 0).invoke();
				if (!it || it.isNull()) continue;
				for (const g of ["get_isUnlocked", "get_unlockDependenciesSatisfied", "get_unlockable"]) {
					try { const b = it.method(g, 0).invoke(); if (b && !b.isNull()) b.method("set_value").invoke(true); } catch { }
				}
				n++;
			}
		} catch { }
		notify("unlock all: " + n + " items");
	}

	/* ── mobs stay, orbit, spiral ────────────────────────────────────────── */

	function runMobs(): void {
		if (!AC.stayMobs.v) return;
		if (timeAC - PERF.mobAt < 1 / Math.max(1, PERF.heavy.mobsHz)) return;
		PERF.mobAt = timeAC;
		for (const t of MOBSTATE.tracked) {
			try {
				if (!t.obj || t.obj.isNull()) continue;
				const go = t.obj.method("get_gameObject").invoke();
				if (go && !go.isNull()) go.method("SetActive").invoke(true);
				const tf = t.obj.method("get_transform").invoke();
				const p = posOfT(tf);
				if (p && p[1] < -5000) tf.method("set_position").invoke(t.pos);
			} catch { }
		}
	}
	function runOrbit(): void {
		if (AC.orbit.v) {
			if (!orbitObjs.length) {
				for (let i = 0; i < 5; i++) { const o = spawnItem(currentItem(), posOfT(headTAC())); if (o) orbitObjs.push(o); }
			}
			orbitAngle += 90 * dtAC;
			const c = posOfT(headTAC());
			// 20 Hz is plenty for a visual ring; every frame is wasted work
			if (c && timeAC - PERF.orbitAt >= 0.05) {
				PERF.orbitAt = timeAC;
				for (let i = 0; i < orbitObjs.length; i++) {
					const a = (orbitAngle + (360 / orbitObjs.length) * i) * Math.PI / 180;
					const p = v3(c[0] + Math.cos(a) * 1.5, c[1] + 0.3, c[2] + Math.sin(a) * 1.5);
					try { orbitObjs[i].method("get_transform").invoke().method("set_position").invoke(p); } catch { }
				}
			}
		} else if (orbitObjs.length) {
			for (const o of orbitObjs) { try { const go = o.method("get_gameObject").invoke(); if (go && !go.isNull()) destroy(go); } catch { } }
			orbitObjs = [];
		}
	}
	function runSpiral(): void {
		if (AC.spiral.v && !spiralObjs.length) {
			const c = posOfT(headTAC());
			if (c) for (let i = 0; i < 30; i++) {
				const a = (i / 30) * Math.PI * 4;
				const o = netSpawn(prefabName(), v3(c[0] + Math.cos(a) * 3, c[1] + i * 0.6, c[2] + Math.sin(a) * 3), identityAC);
				if (o) spiralObjs.push(o);
			}
			notify("spiral: " + spiralObjs.length + " spawned");
			AC.spiral.v = false;
		} else if (!AC.spiral.v && spiralObjs.length) { spiralObjs = []; }
	}

	/* ── frame entry ─────────────────────────────────────────────────────── */

	function acSetTime(): void {
		const fld = asmCore.tryClass("UnityEngine.Time");
		try { timeAC = fld.method("get_time", 0).invoke() as number; } catch { timeAC = Date.now() / 1000; }
		try { dtAC = fld.method("get_deltaTime", 0).invoke() as number; } catch { dtAC = 0.016; }
		if (!(dtAC > 0)) dtAC = 0.016;
	}
	function acTick(): void {
		acSetTime();
		frameTickNo++;
		pollInput();
		flushLooks();
		runGuns();
		runRapidFire();
		runMovement();
		runFreeCam();
		runInvisible();
		runPlayerMods();
		runVisual();
		runEsp();
		runClones();
		runMobs();
		runOrbit();
		runSpiral();
		runExtra();
		runAll();
		// soundboard: hand the mic back when the clip is done
		if (SB.restoreAt && Date.now() >= SB.restoreAt) { SB.restoreAt = 0; sbRestoreMic(); SB.status = "clip finished, mic back"; }
	}

	function acDiag(): string {
		const lines: string[] = [];
		lines.push("PrefabGenerator=" + !!PrefabGen + " NetPlayer=" + !!NetPlayerCls + " GBO=" + !!GBOCls +
			" PC=" + !!PCCls + " GTP=" + !!GTPlayerCls + " Physics=" + !!Physics +
			" AudioClip=" + !!AudioClipCls + " Microphone=" + !!MicrophoneCls + " Fusion=" + !!asmFusion);
		lines.push("runner=" + !!fusRunner() + " recorder=" + !!recorder() + " prefabs=" + prefabNames().length);
		lines.push("spawns ok=" + SP.ok + " fail=" + SP.fail + (SP.lastError ? " last=" + SP.lastError : ""));
		lines.push("clones=" + CLONES.list.length + " esp=" + (ESP.on.v ? ESP.labels.size : 0) + " pressed=" + buttonsClicked);
		lines.push("soundboard dir=" + SB.dir + " files=" + SB.files.length + " status=" + SB.status);
		return lines.join("\n");
	}

	/* ── menu shell ──────────────────────────────────────────────────────── */

	function acDrawMenu(ui: any): void {
		buttonsClicked++;
		if (!ui.begin("anine / ac suite")) return;
		ui.beginTabBar("ac_tabs");
		if (ui.tabItem("Spawn")) tabSpawn(ui);
		if (ui.tabItem("Mobs")) tabMobs(ui);
		if (ui.tabItem("Clones")) tabClones(ui);
		if (ui.tabItem("Guns")) tabGuns(ui);
		if (ui.tabItem("RPC")) tabRpc(ui);
		if (ui.tabItem("Player")) tabPlayer(ui);
		if (ui.tabItem("Movement")) tabMovement(ui);
		if (ui.tabItem("Looks")) tabLook(ui);
		if (ui.tabItem("Visual")) tabVisualEsp(ui);
		if (ui.tabItem("Soundboard")) tabSoundboard(ui);
		if (ui.tabItem("More")) tabExtra(ui);
		if (ui.tabItem("All")) tabAll(ui);
		if (ui.tabItem("Info")) tabInfo(ui);
		if (ui.tabItem("Settings")) ui.settings();
		if (ui.tabItem("Plugins")) ui.pluginsTab();
		ui.endTabBar();
		ui.end();
	}

	/* ── the game-side hooks ─────────────────────────────────────────────── */

	// The suite is driven by the imgui frame: tick() -> onUpdate() -> acTick(),
	// so there is exactly one cadence and no fight over a game method. All this
	// needs to do at load is install the getter hooks the toggles rely on.
	try {
		hardenPlayer();
	} catch (e) { acLog("hook install failed: " + e); }

	(globalThis as any).acTick = acTick;
	(globalThis as any).acDrawMenu = acDrawMenu;
	(globalThis as any).acDiag = acDiag;
	(globalThis as any).acPlay = (path?: string) => sbPlay(path);
	(globalThis as any).acSounds = () => { sbRefresh(); return SB.files.join("\n"); };
	(globalThis as any).acSpawn = (id: string, n = 1) => {
		const c = posOfT(headTAC());
		let made = 0;
		for (let i = 0; i < n; i++) if (c && spawnItem(id, v3(c[0], c[1] + 1, c[2]))) made++;
		return made + "/" + n;
	};
	acLog("suite bound - the menu is the module's menu(), acDiag() prints what resolved");

	const ui = {
		begin, end, text, textColored: (c: number[], s: string) => text(s, c), textDisabled: (s: string) => text(s, C.TextDisabled),
		button, checkbox, sliderFloat, sliderInt, combo, collapsingHeader, separator, spacing, sameLine, indent, unindent,
		progressBar, beginTabBar, tabItem, endTabBar, settings, info, notify, confirm, openUrl, style, ref,
		pluginsTab, plugins: () => filePlugins(), pluginPage,
		theme: (name: string) => applyTheme(name), themes: () => THEME_NAMES.slice(),
		fonts: () => loadedFonts.map(f => f.name),
		recenter: () => { for (const w of wins.values()) place(w); },
		windows: () => [...wins.values()].map(w => ({ title: w.title, visible: w.wasVisible, W: w.W, H: w.H, scroll: w.scroll, collapsed: w.collapsed })),
	};
	(globalThis as any).ui = ui;

	let menuOpen = false, menuForced = false, xPrev = false, greeted = false, wasOpen = false, lastTickMs = Date.now();
	let driverSrc = "none", openSrc = "-", pointerMode = "-", triggerSeen = false;
	(globalThis as any).menu = () => { menuForced = !menuForced; menuOpen = menuForced; return menuForced; };

	let gestureOn = false, gestureT = 0;
	function wristGesture(dt: number): boolean {
		const hp = headPose(), lp = leftT ? posOf(leftT) : null;
		if (!hp || !lp) { gestureOn = false; gestureT = 0; return false; }
		const d = sub(lp, hp.p), dist = len(d), c = dot(norm(d), norm(hp.f));
		if (!gestureOn) { gestureT = c > 0.9 && dist < 0.65 ? gestureT + dt : 0; if (gestureT > 0.35) { gestureOn = true; gestureT = 0; } }
		else { gestureT = c < 0.45 || dist > 0.9 ? gestureT + dt : 0; if (gestureT > 0.5) { gestureOn = false; gestureT = 0; } }
		return gestureOn;
	}
	function readXButton(): { pressed: boolean; srcs: string[] } {
		const srcs: string[] = [];
		let pressed = false;
		if (xrReady) { srcs.push("XR"); if (xrButton(4, usagePrimBtn) || xrButton(4, usageSecBtn)) pressed = true; }
		if (ovr.btn) { srcs.push("OVRInput"); if (ovrX()) pressed = true; }
		if (hvrReady()) { srcs.push("HurricaneVR"); if (hvrX()) pressed = true; }
		if (legacyOK !== false && legacyGetKey) {
			const x = legacyKey(KEY_X);
			if (legacyOK) { srcs.push("Unity X"); if (x) pressed = true; }
		}
		return { pressed, srcs };
	}

	function choosePointer(): string {
		if (POINTER_MODE !== "auto") return POINTER_MODE;
		if (rightT) return "ray";
		return "gaze";
	}
	function anyClick(): boolean {
		if (xrReady && (xrButton(5, usageTrigBtn) || xrButton(5, usagePrimBtn) || xrButton(4, usagePrimBtn))) return true;
		if (ovr.axis && ovrRightTrigger() > TRIG_THRESH) return true;
		if (hvr.inputs && hvrTrigger() > TRIG_THRESH) return true;
		if (legacyGetAxis && legacyTrigger() > TRIG_THRESH) return true;
		if (legacyOK !== false && legacyGetKey) {
			if (legacyKey(KEY_A) || legacyKey(0) || legacyKey(14) || legacyKey(15) || legacyKey(4) || legacyKey(5)) return true;
		}
		return false;
	}
	let dwell = { x: -1, y: -1, t: 0, fired: false };
	function pokeRay(): { o: number[]; d: number[]; down: boolean } | null {
		let tip = get3(rightT, "get_position");
		const fwd = get3(rightT, "get_forward");
		if (!tip || !fwd) return null;
		tip = add(tip, mul(fwd, POKE_REACH));
		let best: Win | null = null, bestD = 1e9;
		for (const w of wins.values()) {
			if (!w.wasVisible || !w.placed) continue;
			const d = dot(sub(tip, w.P), w.f);
			if (Math.abs(d) < Math.abs(bestD)) { bestD = d; best = w; }
		}
		if (!best) return null;
		return { o: sub(tip, mul(best.f, 0.2)), d: best.f, down: bestD > -0.025 && bestD < 0.05 };
	}

	const mainQueue: { at: number; fn: () => void }[] = [];
	(globalThis as any).__imguiMain = (fn: () => void, ms: number = 0) => {
		if (typeof fn === "function") mainQueue.push({ at: Date.now() + (+ms || 0), fn });
	};
	function runMainQueue() {
		if (!mainQueue.length) return;
		const now = Date.now();
		for (let i = 0; i < mainQueue.length;) {
			if (mainQueue[i].at > now) { i++; continue; }
			const job = mainQueue.splice(i, 1)[0];
			try { job.fn(); } catch (e) { errOnce("main-thread task", e); }
		}
	}

	function tick() {
		updateRig();
		runMainQueue();
		initResources();
		if (!greeted) { greeted = true; notify(MENU_TITLE + " loaded"); }
		try { onUpdate(); } catch (e) { errOnce("onUpdate", e); }
		try { pluginsFrame(); } catch (e) { errOnce("plugins", e); }

		const now = Date.now(), dt = Math.min(0.1, Math.max(0.001, (now - lastTickMs) / 1000));
		lastTickMs = now;
		const xb = readXButton();
		const haveButton = xb.srcs.length > 0;
		const gestureAvail = OPEN_GESTURE && !!leftT && !haveButton;
		const gestureOpen = gestureAvail ? wristGesture(dt) : false;
		openSrc = haveButton ? xb.srcs.join(" / ") : gestureAvail ? "wrist gesture" : "menu() in the REPL";
		if (haveButton) {
			if (setHold.v === 1) {
				if (xb.pressed && !xPrev) { menuOpen = !menuOpen; menuForced = menuOpen; }
				else menuOpen = menuForced;
			} else {
				menuOpen = xb.pressed;
				menuForced = false;
			}
			xPrev = xb.pressed;
		} else if (gestureAvail) {
			menuOpen = gestureOpen || menuForced;
		}
		if (menuOpen && !wasOpen) { wristPosF.reset(); wristDirF.reset(); rayPosF.reset(); rayDirF.reset(); }
		wasOpen = menuOpen;

		pointerMode = choosePointer();
		let rayO: number[] | null = null, rayD: number[] | null = null, down = false;
		if (menuOpen) {
			try {
				if (pointerMode === "ray" && rightT) {
					rayO = get3(rightT, "get_position");
					rayD = get3(rightT, "get_forward");
					if (rayD && RAY_PITCH_DEG !== 0) {
						const up = get3(rightT, "get_up") ?? [0, 1, 0], a = RAY_PITCH_DEG * Math.PI / 180;
						rayD = add(mul(rayD, Math.cos(a)), mul(up, -Math.sin(a)));
					}
					down = anyClick();
					if (down) triggerSeen = true;
					if (!triggerSeen && rightT) { const pr = pokeRay(); if (pr && pr.down) down = true; }
				} else if (pointerMode === "poke" && rightT) {
					const pr = pokeRay();
					if (pr) { rayO = pr.o; rayD = pr.d; down = pr.down; }
				} else if (pointerMode === "gaze") {
					const hp = headPose();
					if (hp) { rayO = hp.p; rayD = hp.f; }
				}
				if (rayO && rayD && style.stabilize && pointerMode !== "poke") { rayO = rayPosF.filter(rayO, now); rayD = norm(rayDirF.filter(rayD, now)); }
			} catch { rayO = rayD = null; }
		}
		let scroll = 0;
		if (menuOpen) {
			let y = ovr.stick ? ovrRightStickY() : 0;
			if (Math.abs(y) < 0.2 && hvr.inputs) y = hvrStickY();
			if (Math.abs(y) < 0.2) y = legacyStickY();
			if (Math.abs(y) > 0.2) scroll = -y * SCROLL_SPEED * dt;
		}

		if (menuOpen && !lateActive()) for (const w of wins.values()) if (isWrist(w) && !(activeWin === w && activeId.endsWith("##resize"))) anchorWrist(w);
		newFrame({ rayO, rayD, down, open: menuOpen, scroll });
		if (pointerMode === "gaze" && menuOpen && mouseWin) {
			if (Math.hypot(mouseX - dwell.x, mouseY - dwell.y) > 8) dwell = { x: mouseX, y: mouseY, t: 0, fired: false };
			else dwell.t += dt;
			if (!dwell.fired && dwell.t > 0.8) { dwell.fired = true; io.pressed = true; io.down = true; }
			else if (dwell.fired && io.down) { io.down = false; io.released = true; io.pressed = false; }
		}
		let animating = false;
		for (const w of wins.values()) if (Math.abs(w.scroll - w.scrollTarget) > 0.5) animating = true;
		idleFrames++;
		const moved = mouseWin !== lastFull.win || Math.abs(mouseX - lastFull.x) >= 1 || Math.abs(mouseY - lastFull.y) >= 1;
		if (io.pressed || io.released) followUp = 2;
		const full = menuOpen !== lastRenderedOpen || budgetHit || animating || followUp > 0 ||
			(menuOpen && (io.pressed || io.released || io.down || io.scroll !== 0 || idleFrames >= (moved && mouseWin ? UI_IDLE_RATE : UI_STILL_RATE)));
		if (followUp > 0 && !io.pressed && !io.released) followUp--;
		const hudContent = updateHud();
		if (full) {
			idleFrames = 0; fullPasses++;
			lastFull.win = mouseWin; lastFull.x = mouseX; lastFull.y = mouseY;
			lastRenderedOpen = menuOpen;
			if (menuOpen) {
				try { drawMenu(ui); } catch (e) { errOnce("drawMenu", e); }
				if (cur) { log("begin() without end() in drawMenu"); cur = null; }
			}
			render(hudContent);
		} else renderLight(hudContent);
		if (pointerMode !== "ray" && laser && laserOn) { call(laser.go, "SetActive", false); laserOn = false; }
	}
	let idleFrames = 0, fullPasses = 0, lastRenderedOpen = false, followUp = 0;
	const lastFull = { win: null as Win | null, x: -1, y: -1 };

	const perfStats = { tickMs: 0, lateMs: 0, frames: 0, fullPerSec: 0, at: Date.now(), acc: 0, lateAcc: 0, n: 0, fulls: 0 };
	function perfSample() {
		const now = Date.now();
		if (now - perfStats.at >= 1000 && perfStats.n > 0) {
			perfStats.tickMs = perfStats.acc / perfStats.n; perfStats.lateMs = perfStats.lateAcc / perfStats.n;
			perfStats.fullPerSec = (fullPasses - perfStats.fulls) * 1000 / (now - perfStats.at);
			perfStats.fulls = fullPasses; perfStats.acc = perfStats.lateAcc = 0; perfStats.n = 0; perfStats.at = now;
		}
	}
	(globalThis as any).perf = () => {
		const s = "script " + (perfStats.tickMs + perfStats.lateMs).toFixed(2) + " ms/frame (tick " + perfStats.tickMs.toFixed(2) +
			" + render-time " + perfStats.lateMs.toFixed(2) + "), full UI passes " + perfStats.fullPerSec.toFixed(0) + "/s, fps " + fps.toFixed(0);
		log(s); return s;
	};

	const Time = asmCore.tryClass("UnityEngine.Time");
	const frameCountM = Time ? Time.tryMethod("get_frameCount", 0) : null;
	let lastFrame = -1, lastTickAt = 0, ticks = 0;
	let multiDriver = false;
	function tickOnce(src: string) {
		let f = -1;
		if (multiDriver && frameCountM) { try { f = frameCountM.invoke() as number; } catch {} }
		if (f >= 0) { if (f === lastFrame) return; lastFrame = f; }
		else { const n = Date.now(); if (n - lastTickAt < 4) return; }
		lastTickAt = Date.now();
		if (driverSrc !== src) { driverSrc = src; log("frame hook: " + src); }
		ticks++;
		const t0p = Date.now();
		try { tick(); } catch (e) { errOnce("tick", e); }
		perfStats.acc += Date.now() - t0p; perfStats.n++;
		perfSample();
	}
	const origCache = new Map<string, any>();
	function callOriginal(self: any, name: string): any {
		const key = name + "@" + self.handle;
		let m = origCache.get(key);
		if (!m) { m = self.method(name, 0); origCache.set(key, m); }
		return m.invoke();
	}
	function hookStatic(klass: any, name: string, before: boolean, fn: () => void): boolean {
		const m = klass ? klass.tryMethod(name, 0) : null;
		if (!m) return false;
		m.implementation = function (this: any) {
			if (before) fn();
			let r: any;
			try { r = callOriginal(this, name); } catch {}
			if (!before) fn();
			return r;
		};
		return true;
	}

	let canvasHooked = false;
	try {
		const swrc = Canvas.tryMethod ? Canvas.tryMethod("SendWillRenderCanvases", 0) : Canvas.method("SendWillRenderCanvases", 0);
		const va = swrc ? swrc.virtualAddress : null;
		if (va && (typeof va.isNull !== "function" || !va.isNull())) {
			Interceptor.attach(va, { onEnter() { tickOnce("Canvas.SendWillRenderCanvases"); } });
			canvasHooked = true;
		}
	} catch (e) { log("canvas frame hook unavailable: " + e); }
	const ovrUpdate = OVRRigCls ? hookMethodOf(OVRRigCls) : null;
	if (ovrUpdate) {
		const hn: string = ovrUpdate.name;
		ovrUpdate.implementation = function (this: any) {
			let r: any;
			try { r = callOriginal(this, hn); } catch {}
			tickOnce("OVRCameraRig." + hn);
			return r;
		};
	}
	let backupSrc = "";
	for (const name of EXTRA_FRAME_HOOKS) {
		const k = findClassAnywhere(name);
		const m = k ? hookMethodOf(k) : null;
		if (!m) continue;
		try {
			const label = k.name + "." + m.name;
			Interceptor.attach(m.virtualAddress, { onLeave() { tickOnce(label); } });
			backupSrc = label;
			break;
		} catch (e) { log("backup frame hook " + name + " failed: " + e); }
	}
	multiDriver = (canvasHooked ? 1 : 0) + (ovrUpdate ? 1 : 0) + (backupSrc ? 1 : 0) > 1;
	function installFallbackDriver() {
		multiDriver = true;
		if (PlayerCls) {
			const hm = hookMethodOf(PlayerCls);
			if (hm) {
				const hn: string = hm.name;
				hm.implementation = function (this: any) {
					let r: any;
					try { r = this.method(hn, 0).invoke(); } catch {}
					tickOnce(PlayerCls.name + "." + hn);
					return r;
				};
				return log("fallback frame hook: " + PlayerCls.name + "." + hn);
			}
		}
		log("no frame hook fired - is this a Unity IL2CPP game with UI?");
	}
	if (!canvasHooked && !ovrUpdate && !backupSrc) installFallbackDriver();
	setTimeout(() => { if (ticks === 0) Il2Cpp.perform(() => installFallbackDriver()); }, 4000);
	let tickWarned = false;
	setInterval(() => {
		const idle = Date.now() - lastTickAt;
		if (ticks > 0 && idle > 5000 && !tickWarned) { tickWarned = true; log("no frame for " + Math.round(idle / 1000) + "s (game paused or loading?) - last hook: " + driverSrc); }
		else if (idle < 1000) tickWarned = false;
	}, 2000);

	function lateAnchor() {
		const t0p = Date.now();
		try {
			if (!menuOpen || !style.wrist) return;
			lateAt = Date.now();
			for (const w of wins.values()) {
				if (!isWrist(w) || !w.rootT || !w.rootOn) continue;
				if (activeWin === w && activeId.endsWith("##resize")) continue;
				if (anchorWrist(w)) pushPose(w);
			}
		} catch (e) { errOnce("late anchor", e); }
		finally { perfStats.lateAcc += Date.now() - t0p; }
	}
	const lateSrc = (OVRRigCls && OVRRigCls.tryMethod("OnBeforeRenderCallback", 0)) ? (() => {
			const m = OVRRigCls.tryMethod("OnBeforeRenderCallback", 0);
			m.implementation = function (this: any) { let r: any; try { r = callOriginal(this, "OnBeforeRenderCallback"); } catch {} lateAnchor(); return r; };
			return "OVRCameraRig.OnBeforeRenderCallback";
		})() : "none (anchored every frame instead)";

	log("frame hooks: " + [ovrUpdate ? "OVRCameraRig." + ovrUpdate.name : "", canvasHooked ? "Canvas.SendWillRenderCanvases" : "", backupSrc ? backupSrc + " (backup)" : ""].filter(s => s).join(" + ") + " | late anchoring: " + lateSrc);
	log("input: " + (ovr.btn ? "OVRInput X" : legacyGetKey ? "Unity input (X = joystick button 2) / wrist gesture" : "wrist gesture / menu()") +
		(ovr.axis ? " + trigger" : "") + (ovr.stick ? " + stick scroll" : "") + " | pointer: " + POINTER_MODE + " (auto picks ray / poke / gaze)");
	log("ready - rig is detected on the first frames; hold X (or look at your left wrist) to open");

	function compatReport(): string {
		const has = (asm: string, cls: string) => { try { const a = Il2Cpp.domain.tryAssembly(asm); return !!(a && a.image.tryClass(cls)); } catch { return false; } };
		const anyClass = (n: string) => !!findClassAnywhere(n);
		const lines: string[] = [];
		lines.push("=== imgui compatibility ===");
		lines.push("uGUI (required): Canvas=" + has("UnityEngine.UIModule", "UnityEngine.Canvas") +
			" Text=" + has("UnityEngine.UI", "UnityEngine.UI.Text") + " CanvasScaler=" + has("UnityEngine.UI", "UnityEngine.UI.CanvasScaler"));
		lines.push("render: shader=" + (menuShader ? menuShaderName || "ok" : "MISSING") + " material=" + (uiMat ? "ok" : "MISSING") + " font=" + (font ? "ok" : "MISSING") +
			" mesh=" + (asmCore.tryClass("UnityEngine.Mesh") ? "ok" : "no") + " canvasRenderer=" + (asmUIM.tryClass("UnityEngine.CanvasRenderer") ? "ok" : "no"));
		lines.push("frame hook: " + driverSrc);
		lines.push("head: " + (rig.head ? "ok" : "MISSING") + "  hands: " + (rig.left && rig.right ? "ok (" + (rig.handSrc || "?") + ")" : "MISSING - pointer=" + pointerMode));
		lines.push("input: OVRInput=" + (ovr.btn ? "yes" : "no") + " HVR=" + (hvr.inputs ? "yes" : "no") +
			" legacy=" + (legacyGetKey ? "yes" : "no") + " XR-InputDevices=" + (xrReady ? "yes" : "no") + " XRIT=" + anyClass("UnityEngine.XR.Interaction.Toolkit.ActionBasedController"));
		lines.push("VR stack: OVR=" + !!OVRRigCls + " HVR=" + anyClass("HurricaneVR.Framework.Core.Player.HVRPlayerController") +
			" XRIT=" + anyClass("UnityEngine.XR.Interaction.Toolkit.XRController") + " SteamVR=" + anyClass("Valve.VR.SteamVR_Behaviour_Pose"));
		const verdict = (font && menuShader) ? (rig.left && rig.right ? "SHOULD WORK (ray/poke pointer)" : "loads, but no hands yet - uses gaze until hands appear")
			: "MAY NOT RENDER - missing " + (!font ? "font " : "") + (!menuShader ? "shader" : "");
		lines.push("verdict: " + verdict);
		return lines.join("\n");
	}
	(globalThis as any).diag = () => { const r = compatReport(); console.log("[imgui]\n" + r); return r; };
	setTimeout(() => { try { Il2Cpp.perform(() => log("\n" + compatReport())); } catch {} }, 2500);
	} catch (e) {
		const msg = String((e && (e as any).message) || e).replace("[imgui] ", "");
		if (msg.indexOf("UnityEngine.UI") >= 0 || msg.indexOf("stripped") >= 0 || msg.indexOf("not in this game") >= 0)
			console.log("[imgui] LOAD FAILED - this game doesn't ship Unity's legacy UI (uGUI); the menu is built on it and can't render here. (" + msg + ")");
		else
			console.log("[imgui] LOAD FAILED during init: " + msg);
	}
});
