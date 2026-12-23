import { useMemo, useState } from "react";
import { DEFAULT_LIMITS, parseProgram, simulateProgram } from "./gcode";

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
  const blocks = useMemo(() => parseProgram(program), [program]);
  const simulation = useMemo(() => simulateProgram(blocks), [blocks]);
  const position = simulation[Math.max(0, step - 1)]?.to ?? { x: 0, y: 0, z: 0 };
  const warnings = simulation.flatMap((item) => item.warnings.map((warning) => `Dòng ${item.block.line}: ${warning}`));
  const current = simulation[step - 1];
  const project = (x: number, y: number) => ({ x: 8 + (x / DEFAULT_LIMITS.max.x) * 84, y: 88 - (y / DEFAULT_LIMITS.max.y) * 76 });

  return <main className="shell">
    <header className="topbar">
      <div className="brand-mark">CNC</div>
      <div><strong>Learning Lab</strong><small>OFFLINE-FIRST SIMULATOR</small></div>
      <span className="status">MVP 0.2</span>
    </header>
    <section className="intro">
      <p className="eyebrow">XƯỞNG THỰC HÀNH SỐ</p>
      <h1>Học CNC.<br/><em>Từng dòng lệnh.</em></h1>
      <p className="sub">Môi trường mô phỏng G-code dành cho học tập. Chưa kết nối và không điều khiển máy thật.</p>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">01 / CHƯƠNG TRÌNH</span><h2>G-code editor</h2></div><button className="quiet" onClick={() => { setProgram(SAMPLE); setStep(0); }}>Nạp mẫu</button></div>
      <textarea spellCheck={false} value={program} onChange={(e) => { setProgram(e.target.value); setStep(0); }} aria-label="G-code editor" />
      <div className="controls">
        <button className="secondary" onClick={() => setStep(0)}>Đặt lại</button>
        <button onClick={() => setStep((n) => Math.min(n + 1, blocks.length))} disabled={step >= blocks.length}>Chạy 1 dòng →</button>
      </div>
      <p className="hint">Đã đọc {blocks.length} dòng · Đang mô phỏng {step}/{blocks.length}</p>
    </section>
    <section className="panel">
      <div className="panel-heading"><div><span className="eyebrow">02 / TRẠNG THÁI MÁY</span><h2>Vị trí dao</h2></div><span className="live-dot">● LOCAL</span></div>
      <div className="coordinates">
        {(["x", "y", "z"] as const).map((axis) => <div className="coordinate" key={axis}><span>{axis.toUpperCase()}</span><strong>{position[axis].toFixed(3)}</strong><small>mm</small></div>)}
      </div>
      <div className="machine-view">
        <div className="grid-floor"/>
        <svg className="toolpath" viewBox="0 0 100 100" role="img" aria-label="Đường chạy dao trên mặt phẳng XY">
          {simulation.slice(0, step).filter((item) => item.accepted && item.block.motion).map((item) => {
            const from = project(item.from.x, item.from.y);
            const to = project(item.to.x, item.to.y);
            return <line key={item.block.line} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={item.block.motion === "G0" ? "rapid-path" : "cut-path"} />;
          })}
          <circle cx={project(position.x, position.y).x} cy={project(position.x, position.y).y} r="2.2" className="toolpath-head"/>
        </svg>
        <div className="axis axis-x">X → 300 mm</div><div className="axis axis-y">Y ↑ 200 mm</div>
        <p>Đường dao XY · G0 nét đứt · G1 nét liền</p>
      </div>
      <p className="hint">Giới hạn mô phỏng: X 0–300 · Y 0–200 · Z -150–150 mm. Đây là vùng tọa độ mẫu, không đại diện cho mọi máy.</p>
      {current && <p className={current.block.motion === null && current.warnings.length === 0 ? "hint" : current.accepted ? "success" : "blocked"}>{current.block.motion === null && current.warnings.length === 0 ? `Dòng ${current.block.line}: lệnh thiết lập, không có chuyển động` : current.accepted ? `Dòng ${current.block.line}: chuyển động được chấp nhận` : `Dòng ${current.block.line}: chuyển động bị chặn`}</p>}
    </section>
    <section className="panel">
      <span className="eyebrow">03 / KIỂM TRA AN TOÀN</span><h2>Cảnh báo & hành trình</h2>
      {warnings.length ? <ul className="warnings">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul> : <p className="success">Không có cảnh báo trong phần chương trình đã phân tích.</p>}
      <p className="hint">Bộ mô phỏng hiện chỉ hỗ trợ G0/G1, G90/G91, G20/G21 và XYZ. Giới hạn hành trình là vùng minh họa, không thay thế kiểm tra máy thật.</p>
    </section>
    <footer>OPEN SOURCE · LOCAL BY DEFAULT · FOR EDUCATION ONLY</footer>
  </main>;
}
