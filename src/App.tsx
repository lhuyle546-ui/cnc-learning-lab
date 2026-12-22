import { useMemo, useState } from "react";
import { applyBlock, parseProgram, type Position } from "./gcode";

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
  const position = useMemo(() => blocks.slice(0, step).reduce<Position>(
    (pos, block) => applyBlock(pos, block),
    { x: 0, y: 0, z: 0 },
  ), [blocks, step]);
  const warnings = blocks.flatMap((b) => b.warnings.map((warning) => `Dòng ${b.line}: ${warning}`));

  return <main className="shell">
    <header className="topbar">
      <div className="brand-mark">CNC</div>
      <div><strong>Learning Lab</strong><small>OFFLINE-FIRST SIMULATOR</small></div>
      <span className="status">MVP 0.1</span>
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
      <div className="machine-view"><div className="grid-floor"/><div className="axis axis-x">X</div><div className="axis axis-y">Y</div><div className="tool" style={{ left: `${18 + Math.max(0, Math.min(64, position.x)) * .8}%`, top: `${24 + Math.max(-20, Math.min(50, position.y)) * .65}%` }}><span/></div><p>Khung xem mô phỏng 2D tạm thời · 3D sẽ được bổ sung ở giai đoạn tiếp theo.</p></div>
    </section>
    <section className="panel">
      <span className="eyebrow">03 / KIỂM TRA</span><h2>Cảnh báo cú pháp</h2>
      {warnings.length ? <ul className="warnings">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul> : <p className="success">Không phát hiện mã G chưa hỗ trợ trong phần đã phân tích.</p>}
      <p className="hint">Bộ phân tích hiện chỉ nhận G0, G1, G90/G91, G20/G21 và tọa độ X/Y/Z. Đây chưa phải bộ kiểm tra G-code công nghiệp.</p>
    </section>
    <footer>OPEN SOURCE · LOCAL BY DEFAULT · FOR EDUCATION ONLY</footer>
  </main>;
}