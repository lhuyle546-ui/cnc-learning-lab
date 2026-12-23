import { useMemo, useState } from "react";
import { MACHINE_PROFILES, cloneProfile, validateMachineProfile, type MachineProfile } from "./machine";
import { parseProgram, simulateProgram } from "./gcode";
import { MachineScene } from "./MachineScene";

const SAMPLE = `G21
G90
G0 X0 Y0 Z10
G1 Z-2 F120
G1 X40 Y0
G1 X40 Y30
G0 Z10
G0 X0 Y0`;

export function App() {
  const [program, setProgram] = useState(SAMPLE);
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<MachineProfile>(() => cloneProfile(MACHINE_PROFILES[0]));
  const blocks = useMemo(() => parseProgram(program), [program]);
  const profileErrors = useMemo(() => validateMachineProfile(profile), [profile]);
  const simulation = useMemo(
    () => simulateProgram(blocks, profile.travel, profile.workZero, profile.workZero),
    [blocks, profile],
  );
  const position = simulation[Math.max(0, step - 1)]?.to ?? profile.workZero;
  const workPosition = {
    x: position.x - profile.workZero.x,
    y: position.y - profile.workZero.y,
    z: position.z - profile.workZero.z,
  };
  const warnings = [
    ...profileErrors.map((warning) => `Hồ sơ máy: ${warning}`),
    ...simulation.flatMap((item) => item.warnings.map((warning) => `Dòng ${item.block.line}: ${warning}`)),
  ];
  const current = simulation[step - 1];
  const project = (x: number, y: number) => ({
    x: 8 + ((x - profile.travel.min.x) / (profile.travel.max.x - profile.travel.min.x)) * 84,
    y: 88 - ((y - profile.travel.min.y) / (profile.travel.max.y - profile.travel.min.y)) * 76,
  });
  const stockA = project(profile.workZero.x, profile.workZero.y);
  const stockB = project(profile.workZero.x + profile.stock.x, profile.workZero.y + profile.stock.y);
  const updateTravel = (axis: "x" | "y" | "z", edge: "min" | "max", value: number) =>
    setProfile((old) => ({ ...old, travel: { ...old.travel, [edge]: { ...old.travel[edge], [axis]: value } } }));
  const updateVector = (key: "stock" | "workZero", axis: "x" | "y" | "z", value: number) =>
    setProfile((old) => ({ ...old, [key]: { ...old[key], [axis]: value } }));

  return <main className="shell">
    <header className="topbar">
      <div className="brand-mark">CNC</div>
      <div><strong>Learning Lab</strong><small>OFFLINE-FIRST SIMULATOR</small></div>
      <span className="status">MVP 0.3</span>
    </header>
    <section className="intro">
      <p className="eyebrow">XƯỞNG THỰC HÀNH SỐ</p>
      <h1>Học CNC.<br/><em>Từng dòng lệnh.</em></h1>
      <p className="sub">Môi trường mô phỏng G-code dành cho học tập. Chưa kết nối và không điều khiển máy thật.</p>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">01 / CẤU HÌNH MÁY</span><h2>Machine profile</h2></div><span className="live-dot">● LOCAL</span></div>
      <label className="field-label" htmlFor="machine-profile">Chọn máy mô phỏng</label>
      <select id="machine-profile" value={profile.id} onChange={(event) => {
        const selected = MACHINE_PROFILES.find((item) => item.id === event.target.value);
        if (selected) { setProfile(cloneProfile(selected)); setStep(0); }
      }}>
        {MACHINE_PROFILES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        {!MACHINE_PROFILES.some((item) => item.id === profile.id) && <option value={profile.id}>Hồ sơ tùy chỉnh</option>}
      </select>
      <p className="hint">{MACHINE_PROFILES.find((item) => item.id === profile.id)?.description ?? "Thông số tùy chỉnh trong phiên hiện tại"}. Đơn vị: mm.</p>
      <div className="profile-grid">
        <div className="profile-group">
          <strong>Hành trình máy</strong>
          <small>X/Y từ 0; Z có thể âm hoặc dương.</small>
          <div className="profile-fields">
            <label>X tối đa<input type="number" min="1" step="1" value={profile.travel.max.x} onChange={(e) => updateTravel("x", "max", Number(e.target.value))}/></label>
            <label>Y tối đa<input type="number" min="1" step="1" value={profile.travel.max.y} onChange={(e) => updateTravel("y", "max", Number(e.target.value))}/></label>
            <label>Z tối thiểu<input type="number" step="1" value={profile.travel.min.z} onChange={(e) => updateTravel("z", "min", Number(e.target.value))}/></label>
            <label>Z tối đa<input type="number" step="1" value={profile.travel.max.z} onChange={(e) => updateTravel("z", "max", Number(e.target.value))}/></label>
          </div>
        </div>
        <div className="profile-group">
          <strong>Kích thước phôi</strong>
          <small>Chiều dài X × rộng Y × dày Z.</small>
          <div className="profile-fields three">
            {(["x", "y", "z"] as const).map((axis) => <label key={axis}>{axis.toUpperCase()} mm<input type="number" min="0.1" step="1" value={profile.stock[axis]} onChange={(e) => updateVector("stock", axis, Number(e.target.value))}/></label>)}
          </div>
        </div>
        <div className="profile-group">
          <strong>Gốc phôi (work zero)</strong>
          <small>Vị trí machine-coordinate của góc trên/trước/trái phôi.</small>
          <div className="profile-fields three">
            {(["x", "y", "z"] as const).map((axis) => <label key={axis}>{axis.toUpperCase()} mm<input type="number" step="1" value={profile.workZero[axis]} onChange={(e) => updateVector("workZero", axis, Number(e.target.value))}/></label>)}
          </div>
        </div>
      </div>
      {profileErrors.length > 0 && <ul className="warnings">{profileErrors.map((error) => <li key={error}>{error}</li>)}</ul>}
      <div className="controls"><button className="secondary" onClick={() => { setProfile(cloneProfile(MACHINE_PROFILES[0])); setStep(0); }}>Khôi phục hồ sơ mặc định</button></div>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">02 / CHƯƠNG TRÌNH</span><h2>G-code editor</h2></div><button className="quiet" onClick={() => { setProgram(SAMPLE); setStep(0); }}>Nạp mẫu</button></div>
      <textarea spellCheck={false} value={program} onChange={(e) => { setProgram(e.target.value); setStep(0); }} aria-label="G-code editor" />
      <div className="controls">
        <button className="secondary" onClick={() => setStep(0)}>Đặt lại</button>
        <button onClick={() => setStep((n) => Math.min(n + 1, blocks.length))} disabled={step >= blocks.length || profileErrors.length > 0}>Chạy 1 dòng →</button>
      </div>
      <p className="hint">Đã đọc {blocks.length} dòng · Đang mô phỏng {step}/{blocks.length}</p>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">03 / TRẠNG THÁI MÁY</span><h2>Vị trí dao</h2></div><span className="live-dot">● LOCAL</span></div>
      <div className="coordinates">
        {(["x", "y", "z"] as const).map((axis) => <div className="coordinate" key={axis}><span>{axis.toUpperCase()} WORK</span><strong>{workPosition[axis].toFixed(3)}</strong><small>mm</small></div>)}
      </div>
      <p className="hint">Machine XYZ: {position.x.toFixed(2)} / {position.y.toFixed(2)} / {position.z.toFixed(2)} mm</p>
      <MachineScene profile={profile} steps={simulation} step={step} position={position} />
      <div className="machine-view">
        <div className="grid-floor"/>
        <svg className="toolpath" viewBox="0 0 100 100" role="img" aria-label="Đường chạy dao XY và biên phôi">
          <rect x={stockA.x} y={stockB.y} width={Math.max(0, stockB.x - stockA.x)} height={Math.max(0, stockA.y - stockB.y)} className="stock-outline"/>
          {simulation.slice(0, step).filter((item) => item.accepted && item.block.motion).map((item) => {
            const from = project(item.from.x, item.from.y);
            const to = project(item.to.x, item.to.y);
            return <line key={item.block.line} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={item.block.motion === "G0" ? "rapid-path" : "cut-path"} />;
          })}
          <circle cx={project(position.x, position.y).x} cy={project(position.x, position.y).y} r="2.2" className="toolpath-head"/>
        </svg>
        <div className="axis axis-x">X → {profile.travel.max.x} mm</div><div className="axis axis-y">Y ↑ {profile.travel.max.y} mm</div>
        <p>Biên phôi · G0 nét đứt · G1 nét liền</p>
      </div>
      <p className="hint">Phôi {profile.stock.x} × {profile.stock.y} × {profile.stock.z} mm · Work zero ({profile.workZero.x}, {profile.workZero.y}, {profile.workZero.z}).</p>
      {current && <p className={current.block.motion === null && current.warnings.length === 0 ? "hint" : current.accepted ? "success" : "blocked"}>{current.block.motion === null && current.warnings.length === 0 ? `Dòng ${current.block.line}: lệnh thiết lập, không có chuyển động` : current.accepted ? `Dòng ${current.block.line}: chuyển động được chấp nhận` : `Dòng ${current.block.line}: chuyển động bị chặn`}</p>}
    </section>
    <section className="panel">
      <span className="eyebrow">04 / KIỂM TRA AN TOÀN</span><h2>Cảnh báo & hành trình</h2>
      {warnings.length ? <ul className="warnings">{warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul> : <p className="success">Hồ sơ máy hợp lệ; chưa phát hiện chuyển động vượt hành trình.</p>}
      <p className="hint">G-code XYZ được hiểu theo gốc phôi đã khai báo; các lệnh tuyệt đối được cộng work offset. Hồ sơ chỉ là thông số minh họa, không thay thế dữ liệu hiệu chuẩn máy thật.</p>
    </section>
    <footer>OPEN SOURCE · LOCAL BY DEFAULT · FOR EDUCATION ONLY</footer>
  </main>;
}
