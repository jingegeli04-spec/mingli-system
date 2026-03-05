import { useState, useRef, useEffect, useCallback } from "react";

const MODEL = "claude-sonnet-4-20250514";

// ── AI调用 ────────────────────────────────────────────────────────
async function callAI(apiKey, system, userMsg, maxTokens = 2000, messages = null) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages: messages ?? [{ role: "user", content: userMsg }],
    }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e?.error?.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()).content[0].text;
}

// ── 颜色系统 ──────────────────────────────────────────────────────
const C = {
  navy: "#0f1e3c", navyMid: "#1a3260", blue: "#1a4f8a", blue2: "#2563b0",
  red: "#b91c1c", gold2: "#ca8a04", sand: "#f7f4ef", sand2: "#ede9e0",
  white: "#fdfcfb", muted: "#6b7280", border: "#d6d0c8",
  success: "#15803d", warn: "#d97706",
};

// ── 通用样式 ──────────────────────────────────────────────────────
const ST = {
  inp: { border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 11px", fontSize: 13.5, fontFamily: "inherit", background: "#fff", color: C.navy, width: "100%", outline: "none" },
  ta: { border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 11px", fontSize: 13.5, fontFamily: "inherit", background: "#fff", color: C.navy, width: "100%", outline: "none", resize: "vertical" },
  sel: { border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 11px", fontSize: 13.5, fontFamily: "inherit", background: "#fff", color: C.navy, width: "100%", outline: "none" },
  btnP: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 18px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, background: `linear-gradient(135deg,${C.blue},${C.navyMid})`, color: "#fff", fontFamily: "inherit" },
  btnR: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 18px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, background: `linear-gradient(135deg,${C.red},#991b1b)`, color: "#fff", fontFamily: "inherit" },
  btnG: { display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 15px", borderRadius: 6, border: `1.5px solid ${C.border}`, cursor: "pointer", fontSize: 13, fontWeight: 600, background: "#fff", color: C.navy, fontFamily: "inherit" },
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 22px", boxShadow: "0 1px 3px rgba(15,30,60,.07),0 4px 14px rgba(15,30,60,.05)", marginBottom: 18 },
  out: { background: "#f9f8f6", border: `1px solid ${C.border}`, borderRadius: 6, padding: "15px 17px", fontSize: 13.5, lineHeight: 1.9, color: C.navy, whiteSpace: "pre-wrap", fontFamily: "inherit", minHeight: 60 },
  g2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 },
  lbl: { display: "block", fontSize: 11, fontWeight: 700, letterSpacing: .5, color: C.muted, textTransform: "uppercase", marginBottom: 5 },
  aI: { display: "flex", alignItems: "flex-start", gap: 8, padding: "9px 13px", borderRadius: 6, background: "#eff6ff", borderLeft: `3px solid ${C.blue2}`, fontSize: 13, lineHeight: 1.7, marginBottom: 12 },
  aW: { display: "flex", alignItems: "flex-start", gap: 8, padding: "9px 13px", borderRadius: 6, background: "#fffbeb", borderLeft: "3px solid #d97706", fontSize: 13, lineHeight: 1.7, marginBottom: 12 },
  aOk: { display: "flex", alignItems: "flex-start", gap: 8, padding: "9px 13px", borderRadius: 6, background: "#f0fdf4", borderLeft: "3px solid #4ade80", fontSize: 13, lineHeight: 1.7, marginBottom: 12 },
  aE: { display: "flex", alignItems: "flex-start", gap: 8, padding: "9px 13px", borderRadius: 6, background: "#fef2f2", borderLeft: `3px solid ${C.red}`, fontSize: 13, lineHeight: 1.7, marginBottom: 12 },
};

// ── 小组件 ────────────────────────────────────────────────────────
function Loader({ on }) {
  if (!on) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <style>{`@keyframes sh{0%{margin-left:-40%}100%{margin-left:100%}}`}</style>
      <div style={{ height: 3, background: C.sand2, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: "40%", background: `linear-gradient(90deg,${C.blue},${C.red})`, borderRadius: 2, animation: "sh 1.1s ease-in-out infinite" }} />
      </div>
      <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>AI 处理中，请稍候……</div>
    </div>
  );
}

function CT({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "serif", fontSize: 14.5, fontWeight: 700, color: C.navy, marginBottom: 13 }}>
      <div style={{ width: 3, height: 16, borderRadius: 2, background: `linear-gradient(${C.red},${C.gold2})`, flexShrink: 0 }} />
      {children}
    </div>
  );
}

function FG({ label, children, full }) {
  return (
    <div style={{ gridColumn: full ? "1/-1" : undefined }}>
      {label && <label style={ST.lbl}>{label}</label>}
      {children}
    </div>
  );
}

function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button style={{ ...ST.btnG, padding: "5px 12px", fontSize: 12.5 }}
      onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 2000); }}>
      {done ? "✅ 已复制" : "📋 复制"}
    </button>
  );
}

function NavI({ icon, label, page, cur, go }) {
  const active = cur === page;
  return (
    <div onClick={() => go(page)} style={{
      display: "flex", alignItems: "center", gap: 9, padding: "10px 18px", cursor: "pointer",
      color: active ? "#fff" : "rgba(255,255,255,.55)", fontSize: 13.5,
      background: active ? "rgba(185,28,28,.18)" : "transparent",
      borderLeft: `3px solid ${active ? C.red : "transparent"}`, userSelect: "none",
    }}>
      <span style={{ width: 20, textAlign: "center" }}>{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function Chip({ label, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 13px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
      border: `1.5px solid ${C.border}`, color: C.navyMid, background: "#fff", fontFamily: "inherit",
    }}>{label}</button>
  );
}

// ══════════════════════════════════════════════════════════════════
// KEY SETUP 弹窗
// ══════════════════════════════════════════════════════════════════
function KeySetup({ onDone }) {
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");

  const confirm = () => {
    if (!val.trim()) { setErr("请输入 API Key"); return; }
    if (!val.trim().startsWith("sk-")) { setErr("格式不正确，应以 sk- 开头"); return; }
    localStorage.setItem("mingli_key", val.trim());
    onDone(val.trim());
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(10,18,32,.9)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div style={{ background: C.white, borderRadius: 14, padding: "40px 44px", maxWidth: 480, width: "90%", boxShadow: "0 24px 64px rgba(0,0,0,.3)" }}>
        <div style={{ fontFamily: "serif", fontSize: 22, fontWeight: 700, marginBottom: 8 }}>🔐 首次使用配置</div>
        <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.8, marginBottom: 20 }}>
          本系统内嵌专属 AI 助手，需要您的 Anthropic API Key。<br />
          密钥仅保存在您的浏览器本地，不会上传至任何服务器。
        </div>
        <input type="password" placeholder="sk-ant-api03-..."
          style={{ ...ST.inp, marginBottom: 10, padding: "11px 13px", fontSize: 14 }}
          value={val} onChange={e => { setVal(e.target.value); setErr(""); }}
          onKeyDown={e => e.key === "Enter" && confirm()} />
        <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 20, lineHeight: 1.7 }}>
          🔑 前往{" "}
          <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: C.blue2 }}>
            console.anthropic.com
          </a>{" "}
          注册并创建 API Key（新账号赠送免费额度）
        </div>
        {err && <div style={{ ...ST.aE, marginBottom: 14 }}><span>⚠️</span><span>{err}</span></div>}
        <button style={{ ...ST.btnP, width: "100%", justifyContent: "center", padding: "12px 18px" }} onClick={confirm}>
          ✅ 确认激活系统
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 工作台
// ══════════════════════════════════════════════════════════════════
function Home({ stats, go }) {
  return (
    <div>
      <div style={{ marginBottom: 22, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>工作台</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>系统概览 · 快速入口</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 13, marginBottom: 20 }}>
        {[["📋", "生成提纲", stats.outline, C.blue2], ["📝", "整理笔录", stats.record, C.success], ["⚠️", "风险预警", stats.warn, C.red], ["💬", "AI 对话", stats.chat, C.gold2]].map(([ic, lb, v, col]) => (
          <div key={lb} style={{ ...ST.card, marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "serif", fontSize: 28, fontWeight: 700 }}>{v}</div>
              <span style={{ fontSize: 22 }}>{ic}</span>
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>{lb}</div>
            <div style={{ height: 4, background: C.sand2, borderRadius: 2, overflow: "hidden", marginTop: 8 }}>
              <div style={{ height: "100%", width: `${Math.min(100, v * 15)}%`, background: col, borderRadius: 2, transition: "width .5s" }} />
            </div>
          </div>
        ))}
      </div>

      <div style={ST.card}>
        <CT>快速开始</CT>
        <div style={{ ...ST.aI, marginBottom: 16 }}>
          <span>ℹ️</span>
          <div>系统已就绪。所有 AI 辅助内容须经办案人员最终审核确认，AI 不具备独立决策权，严格遵循辅助审判原则。</div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {[["📋 谈话前准备", "before"], ["🎙️ 谈话中辅助", "during"], ["📝 整理笔录", "after"], ["🤖 AI 法律助手", "chat"], ["⚖️ 法规检索", "legal"]].map(([lb, pg]) => (
            <button key={pg} style={pg === "before" ? ST.btnP : ST.btnG} onClick={() => go(pg)}>{lb}</button>
          ))}
        </div>
      </div>

      <div style={ST.card}>
        <CT>功能说明</CT>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
          {[
            ["📋", "谈话前准备", "依据《监察法》第20、21条，AI 自动生成结构化谈话提纲，涵盖程序告知、核心查证、取证要点等完整模块。"],
            ["🎙️", "谈话中辅助", "实时分析发问合规性，识别预设答案、施压引导等诱导性风险，即时红色预警，统计合规率。"],
            ["📝", "谈话后整理", "笔录规范化转译 + 证据三性自动核查报告 + 调查报告框架建议，三合一一键生成。"],
            ["🤖", "AI 法律助手", "专属多轮对话 AI，精通《监察法》《刑诉法》《党纪处分条例》等，随时咨询法律问题。"],
          ].map(([ic, ti, de]) => (
            <div key={ti} style={{ padding: "13px 15px", background: C.sand, borderRadius: 6 }}>
              <div style={{ fontWeight: 700, marginBottom: 5, color: C.navyMid }}>{ic} {ti}</div>
              <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.75 }}>{de}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 谈话前准备
// ══════════════════════════════════════════════════════════════════
function Before({ apiKey, onStat }) {
  const [f, setF] = useState({ cid: "", type: "讯问（被调查人）", name: "", role: "党政机关干部", desc: "", ev: "", focus: "" });
  const [loading, setL] = useState(false);
  const [res, setR] = useState("");
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  const gen = async () => {
    if (!f.desc.trim()) { alert("请填写涉嫌违纪违法行为"); return; }
    setL(true); setR("");
    try {
      const r = await callAI(apiKey,
        `你是资深纪检监察办案专家，精通《监察法》《监察法实施条例》《刑事诉讼法》及党纪法规。根据案件信息生成专业合规的谈话提纲。
要求：
1. 遵守《监察法》第20条（讯问）或第21条（询问）程序规范；
2. 涵盖五大模块：程序性告知→基本情况核实→核心违纪事实查证→证据关联核实→权利义务告知；
3. 所有问题中立客观，禁止预设答案、暗示表述、施压用语；
4. 核心查证问题下附【取证要点】；
5. 程序敏感环节加注【程序提示】；
6. 文风正式规范，问题用数字序号标注。`,
        `案件编号：${f.cid || "暂定"}\n谈话类型：${f.type}\n被谈话人：${f.name || "某公职人员"}（${f.role}）\n涉嫌行为：${f.desc}\n已掌握证据：${f.ev || "暂无"}\n重点核查：${f.focus || "无"}\n\n请按结构输出：\n一、程序性告知与记录\n二、基本情况核实模块（5-6个问题）\n三、核心违纪违法事实查证模块（6-10个问题，附取证要点）\n四、证据关联核实模块（4-6个问题）\n五、权利义务告知与收尾`,
        2400);
      setR(r); onStat("outline");
    } catch (e) { alert("生成失败：" + e.message); }
    finally { setL(false); }
  };

  return (
    <div>
      <div style={{ marginBottom: 22, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>📋 谈话前准备</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>录入案件信息 → AI 生成谈话提纲 → 证据取证预判</div>
      </div>
      <div style={ST.card}>
        <CT>案件基本信息</CT>
        <div style={ST.g2}>
          <FG label="案件编号"><input style={ST.inp} placeholder="如：JJC-2025-0042" value={f.cid} onChange={set("cid")} /></FG>
          <FG label="谈话类型"><select style={ST.sel} value={f.type} onChange={set("type")}>{["讯问（被调查人）", "询问（证人）", "谈话（一般性谈话）"].map(o => <option key={o}>{o}</option>)}</select></FG>
          <FG label="被谈话人姓名"><input style={ST.inp} placeholder="姓名" value={f.name} onChange={set("name")} /></FG>
          <FG label="被谈话人身份"><select style={ST.sel} value={f.role} onChange={set("role")}>{["党政机关干部", "国有企业管理人员", "基层村社干部", "事业单位人员", "其他公职人员"].map(o => <option key={o}>{o}</option>)}</select></FG>
          <FG label="涉嫌违纪违法行为（详细描述）" full>
            <textarea style={{ ...ST.ta, minHeight: 90 }} placeholder="详细描述涉嫌行为，包括时间、地点、金额、涉及单位等已掌握线索。" value={f.desc} onChange={set("desc")} />
          </FG>
          <FG label="已掌握证据材料" full>
            <textarea style={{ ...ST.ta, minHeight: 60 }} placeholder="如：银行转账记录3份、证人陈述2份、合同文件1份……" value={f.ev} onChange={set("ev")} />
          </FG>
          <FG label="重点核查事项（可选）" full>
            <textarea style={{ ...ST.ta, minHeight: 50 }} placeholder="如：重点核查2022年3月某项目资金流向……" value={f.focus} onChange={set("focus")} />
          </FG>
        </div>
      </div>
      <div style={ST.card}>
        <CT>AI 生成谈话提纲</CT>
        <div style={ST.aI}><span>📌</span><div style={{ fontSize: 12.5 }}>系统将依据《监察法》第20、21条及证据规则，生成含程序告知、核心查证、取证要点等完整模块的结构化提纲。</div></div>
        <button style={{ ...ST.btnP, opacity: loading ? .6 : 1 }} onClick={gen} disabled={loading}>🤖 生成谈话提纲</button>
        <Loader on={loading} />
        {res && (
          <div style={{ marginTop: 16 }}>
            <div style={ST.out}>{res}</div>
            <div style={{ display: "flex", gap: 9, marginTop: 10 }}><CopyBtn text={res} /></div>
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 谈话中辅助
// ══════════════════════════════════════════════════════════════════
function During({ apiKey, onStat }) {
  const [tab, setTab] = useState("input");
  const [spk, setSpk] = useState("调查人员");
  const [seq, setSeq] = useState(1);
  const [txt, setTxt] = useState("");
  const [loading, setL] = useState(false);
  const [res, setRes] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [log, setLog] = useState([]);
  const [rec, setRec] = useState(false);
  const [recSec, setRS] = useState(0);
  const rt = useRef(null);
  const [st, setSt] = useState({ total: 0, ok: 0, warn: 0 });

  const toggleRec = () => {
    if (!rec) { setRec(true); setRS(0); rt.current = setInterval(() => setRS(s => s + 1), 1000); }
    else { setRec(false); clearInterval(rt.current); }
  };
  useEffect(() => () => clearInterval(rt.current), []);

  const analyze = async () => {
    if (!txt.trim()) { alert("请输入发问内容"); return; }
    setL(true); setRes(null);
    try {
      const r = await callAI(apiKey,
        `你是纪检监察调查合规专家，依据《监察法实施条例》第64-66条分析发问合规性。
分析维度：①预设答案型 ②施压引导型 ③暗示后果型 ④封闭陷阱型 ⑤叠加累积型
严格按格式输出：
【合规评级】合规 / 轻微风险 / 高风险
【风险类型】无 / [具体类型]
【法律依据】[具体条款或"符合程序规范"]
【分析说明】[3-5句具体分析]
【改问建议】[合规填"无需修改"；有风险给出改问方案]`,
        `发言角色：${spk}\n发言内容："${txt}"\n（纪检监察调查谈话场景）`, 900);
      const isH = r.includes("高风险"), isM = r.includes("轻微风险");
      const lv = isH ? "err" : isM ? "warn" : "ok";
      setRes({ text: r, lv });
      setSt(p => ({ total: p.total + 1, ok: isH || isM ? p.ok : p.ok + 1, warn: isH || isM ? p.warn + 1 : p.warn }));
      if (isH || isM) onStat("warn");
      setAlerts(p => [{ id: Date.now(), txt, lv, label: isH ? "⛔ 高风险" : isM ? "⚠️ 轻微风险" : "✅ 合规", seq }, ...p.slice(0, 8)]);
    } catch (e) { alert("分析失败：" + e.message); }
    finally { setL(false); }
  };

  const addLog = () => {
    if (!txt.trim()) { alert("请输入内容"); return; }
    setLog(p => [...p, { role: spk, txt, seq }]);
    setTxt(""); setSeq(s => s + 1);
  };

  const rate = st.total > 0 ? Math.round(st.ok / st.total * 100) + "%" : "—";
  const mm = String(Math.floor(recSec / 60)).padStart(2, "0");
  const ss2 = String(recSec % 60).padStart(2, "0");
  const lvStyle = { ok: ST.aOk, warn: ST.aW, err: ST.aE };
  const lvTag = {
    ok: { background: "#f0fdf4", color: C.success, border: "1px solid #bbf7d0" },
    warn: { background: "#fffbeb", color: C.warn, border: "1px solid #fde68a" },
    err: { background: "#fef2f2", color: C.red, border: "1px solid #fecaca" },
  };

  return (
    <div>
      <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>🎙️ 谈话中实时辅助</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>实时速记 · 诱导性发问预警 · 合规监控</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16, alignItems: "start" }}>
        <div>
          <div style={ST.card}>
            <CT>录音 & 速记</CT>
            <div style={{ display: "flex", alignItems: "center", gap: 13, marginBottom: 16 }}>
              <style>{`@keyframes rp{0%,100%{box-shadow:0 0 0 0 rgba(185,28,28,.4)}50%{box-shadow:0 0 0 10px rgba(185,28,28,0)}}`}</style>
              <button onClick={toggleRec} style={{ width: 50, height: 50, borderRadius: "50%", border: "none", cursor: "pointer", fontSize: 20, background: rec ? "linear-gradient(135deg,#b91c1c,#7f1d1d)" : "linear-gradient(135deg,#dc2626,#991b1b)", color: "#fff", animation: rec ? "rp 1s infinite" : "none" }}>
                {rec ? "⏹️" : "🎙️"}
              </button>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: rec ? C.red : C.navy }}>{rec ? "录音中 ●" : "就绪 · 点击开始"}</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{rec ? `已记录 ${mm}:${ss2}` : recSec > 0 ? `本次 ${Math.floor(recSec / 60)}分${recSec % 60}秒` : "—"}</div>
              </div>
            </div>

            <div style={{ display: "flex", borderBottom: `2px solid ${C.border}`, marginBottom: 16 }}>
              {[["input", "输入分析"], ["log", "对话记录"]].map(([id, lb]) => (
                <div key={id} onClick={() => setTab(id)} style={{ padding: "8px 18px", cursor: "pointer", fontSize: 13.5, fontWeight: 600, color: tab === id ? C.navy : C.muted, borderBottom: tab === id ? `3px solid ${C.red}` : "3px solid transparent", marginBottom: -2 }}>{lb}</div>
              ))}
            </div>

            {tab === "input" && (
              <div>
                <div style={{ ...ST.g2, marginBottom: 12 }}>
                  <FG label="发言角色"><select style={ST.sel} value={spk} onChange={e => setSpk(e.target.value)}>{["调查人员", "被调查人", "见证人"].map(o => <option key={o}>{o}</option>)}</select></FG>
                  <FG label="发言序号"><input style={ST.inp} type="number" min="1" value={seq} onChange={e => setSeq(+e.target.value)} /></FG>
                </div>
                <FG label="发问/陈述内容">
                  <textarea style={{ ...ST.ta, minHeight: 100, marginBottom: 12 }}
                    placeholder={"输入发问或陈述内容……\n\n示例：你和张某是什么关系？有过资金来往吗？"}
                    value={txt} onChange={e => setTxt(e.target.value)} />
                </FG>
                <div style={{ display: "flex", gap: 9 }}>
                  <button style={{ ...ST.btnR, opacity: loading ? .6 : 1 }} onClick={analyze} disabled={loading}>🔍 分析合规性</button>
                  <button style={ST.btnG} onClick={addLog}>➕ 加入记录</button>
                </div>
                <Loader on={loading} />
                {res && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
                      <span style={{ padding: "3px 11px", borderRadius: 20, fontSize: 12, fontWeight: 700, ...lvTag[res.lv] }}>
                        {res.lv === "ok" ? "✅ 合规" : res.lv === "warn" ? "⚠️ 轻微风险" : "⛔ 高风险"}
                      </span>
                      <span style={{ fontSize: 12, color: C.muted }}>第 {st.total} 条</span>
                    </div>
                    <div style={ST.out}>{res.text}</div>
                  </div>
                )}
              </div>
            )}

            {tab === "log" && (
              <div>
                <div style={{ maxHeight: 320, overflowY: "auto" }}>
                  {log.length === 0
                    ? <div style={{ textAlign: "center", padding: 20, color: C.muted, fontSize: 13 }}>暂无记录</div>
                    : log.map((item, i) => (
                      <div key={i} style={{ marginBottom: 8, padding: "9px 12px", borderRadius: 6, fontSize: 13, background: item.role === "调查人员" ? "#eef4fb" : "#f5f5f5", borderLeft: `3px solid ${item.role === "调查人员" ? C.blue2 : C.border}` }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: item.role === "调查人员" ? C.blue2 : C.muted, marginBottom: 3 }}>[{item.seq}] {item.role}</div>
                        {item.txt}
                      </div>
                    ))}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button style={{ ...ST.btnG, padding: "5px 12px", fontSize: 12.5 }} onClick={() => { if (confirm("确认清空？")) setLog([]); }}>🗑️ 清空</button>
                  {log.length > 0 && (
                    <button style={{ ...ST.btnG, padding: "5px 12px", fontSize: 12.5 }} onClick={() => {
                      const a = document.createElement("a");
                      a.href = "data:text/plain;charset=utf-8," + encodeURIComponent(log.map(i => `[${i.seq}] ${i.role}：${i.txt}`).join("\n"));
                      a.download = "谈话记录.txt"; a.click();
                    }}>📤 导出记录</button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <div style={ST.card}>
            <CT>⚠️ 实时合规预警</CT>
            {alerts.length === 0
              ? <div style={{ textAlign: "center", padding: "24px 10px", color: C.muted, fontSize: 13 }}><div style={{ fontSize: 28, marginBottom: 8 }}>🛡️</div>暂无预警<br /><span style={{ fontSize: 12 }}>分析发问后显示于此</span></div>
              : alerts.map(a => (
                <div key={a.id} style={{ ...lvStyle[a.lv], marginBottom: 8 }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{a.lv === "ok" ? "✅" : a.lv === "warn" ? "⚠️" : "⛔"}</span>
                  <div><strong>#{a.seq} {a.label}</strong><br /><span style={{ fontSize: 12, color: C.muted }}>"{a.txt.substring(0, 40)}{a.txt.length > 40 ? "…" : ""}"</span></div>
                </div>
              ))}
          </div>
          <div style={ST.card}>
            <CT>📊 本次统计</CT>
            {[["已分析", st.total, C.navy], ["合规", st.ok, C.success], ["预警", st.warn, C.red], ["合规率", rate, C.blue2]].map(([l, v, col]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.sand2}`, padding: "6px 0", fontSize: 13 }}>
                <span style={{ color: C.muted }}>{l}</span><strong style={{ color: col }}>{v}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 谈话后整理
// ══════════════════════════════════════════════════════════════════
function After({ apiKey, onStat }) {
  const [tab, setTab] = useState("norm");
  const [nF, setNF] = useState({ loc: "", date: "", officer: "", witness: "", raw: "" });
  const [nL, setNL] = useState(false); const [nR, setNR] = useState("");
  const setN = k => e => setNF(p => ({ ...p, [k]: e.target.value }));
  const [evT, setEvT] = useState(""); const [evL, setEvL] = useState(false); const [evR, setEvR] = useState("");
  const [rF, setRF] = useState({ name: "", post: "", fact: "", amount: "", concl: "证据充分，建议移送检察机关审查起诉", note: "" });
  const [rL, setRL] = useState(false); const [rR, setRR] = useState("");
  const setRr = k => e => setRF(p => ({ ...p, [k]: e.target.value }));

  const normalize = async () => {
    if (!nF.raw.trim()) { alert("请输入原始谈话记录"); return; }
    setNL(true); setNR("");
    try {
      const r = await callAI(apiKey,
        `你是纪检监察文书专家，将原始记录转化为规范调查笔录。要求：①正式法言法语；②标准格式（首部→正文问答→尾部）；③保留事实仅规范语言；④程序瑕疵加【程序提示：xxx】；⑤需补充内容加【待补充：xxx】；⑥诱导性问句加【合规提示：存在诱导性风险】。`,
        `谈话地点：${nF.loc || "第一谈话室"}\n谈话时间：${nF.date || new Date().toLocaleString("zh-CN")}\n主调查人员：${nF.officer || "（待填）"}\n见证人员：${nF.witness || "（待填）"}\n\n原始记录：\n${nF.raw}\n\n请输出完整规范化笔录（首部+正文+尾部）。`, 2400);
      setNR(r); onStat("record");
    } catch (e) { alert("失败：" + e.message); }
    finally { setNL(false); }
  };

  const checkEv = async () => {
    if (!evT.trim()) { alert("请输入证据材料"); return; }
    setEvL(true); setEvR("");
    try {
      const r = await callAI(apiKey,
        `你是纪检监察证据审查专家，依据《刑事诉讼法》证据三性（客观性、合法性、关联性）对证据材料进行系统审查。每项证据逐一评级：✅通过/⚠️存疑/❌不足。输出格式：一、逐项证据审查；二、证据链整体评估；三、补强取证建议；四、综合结论。`,
        `请对以下证据材料进行证据三性核查：\n\n${evT}`, 2200);
      setEvR(r);
    } catch (e) { alert("失败：" + e.message); }
    finally { setEvL(false); }
  };

  const genReport = async () => {
    if (!rF.fact.trim()) { alert("请填写主要违纪违法事实"); return; }
    setRL(true); setRR("");
    try {
      const r = await callAI(apiKey,
        `你是纪检监察调查报告撰写专家。所有内容为参考建议，须经审核。引用具体法条编号。格式：一、基本情况；二、调查经过；三、主要违纪违法事实；四、证据认定意见；五、定性处理建议（引用具体条款）；六、后续工作建议；七、风险与注意事项。`,
        `当事人：${rF.name || "某公职人员"}\n职务：${rF.post || "（待填）"}\n主要事实：${rF.fact}\n涉案金额：${rF.amount || "待核实"}\n初步结论：${rF.concl}\n补充：${rF.note || "无"}`, 2200);
      setRR(r); onStat("record");
    } catch (e) { alert("失败：" + e.message); }
    finally { setRL(false); }
  };

  return (
    <div>
      <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>📝 谈话后整理</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>笔录规范化 · 证据三性核查 · 调查报告建议</div>
      </div>
      <div style={{ display: "flex", borderBottom: `2px solid ${C.border}`, marginBottom: 20 }}>
        {[["norm", "一、笔录规范化"], ["ev", "二、证据三性核查"], ["rep", "三、调查报告建议"]].map(([id, lb]) => (
          <div key={id} onClick={() => setTab(id)} style={{ padding: "8px 20px", cursor: "pointer", fontSize: 13.5, fontWeight: 600, color: tab === id ? C.navy : C.muted, borderBottom: tab === id ? `3px solid ${C.red}` : "3px solid transparent", marginBottom: -2 }}>{lb}</div>
        ))}
      </div>

      {tab === "norm" && <>
        <div style={ST.card}>
          <CT>原始记录输入</CT>
          <div style={ST.g2}>
            <FG label="谈话地点"><input style={ST.inp} placeholder="如：第一谈话室" value={nF.loc} onChange={setN("loc")} /></FG>
            <FG label="谈话日期时间"><input style={ST.inp} type="datetime-local" value={nF.date} onChange={setN("date")} /></FG>
            <FG label="主调查人员"><input style={ST.inp} placeholder="姓名" value={nF.officer} onChange={setN("officer")} /></FG>
            <FG label="见证人员"><input style={ST.inp} placeholder="姓名" value={nF.witness} onChange={setN("witness")} /></FG>
            <FG label="原始谈话记录" full>
              <textarea style={{ ...ST.ta, minHeight: 130 }} placeholder={"粘贴或输入原始记录……\n\n问：你跟张某认识多久？\n答：大概5年。\n问：是不是有50万的资金往来？\n答：有过一些往来……"} value={nF.raw} onChange={setN("raw")} />
            </FG>
          </div>
          <button style={{ ...ST.btnP, opacity: nL ? .6 : 1 }} onClick={normalize} disabled={nL}>🤖 AI 规范化笔录</button>
          <Loader on={nL} />
        </div>
        {nR && <div style={ST.card}><CT>规范化笔录输出</CT><div style={ST.aW}><span>⚠️</span><span style={{ fontSize: 12.5 }}>AI 辅助输出，须经办案人员审核后方可作为正式笔录。</span></div><div style={ST.out}>{nR}</div><div style={{ marginTop: 10 }}><CopyBtn text={nR} /></div></div>}
      </>}

      {tab === "ev" && <>
        <div style={ST.card}>
          <CT>证据材料清单</CT>
          <FG label="逐项列举本次调查所有证据材料及内容要点">
            <textarea style={{ ...ST.ta, minHeight: 150 }} placeholder={"逐项列举，例如：\n\n1.【当事人陈述】承认与张某存在资金往来，金额约30万元。\n2.【银行转账凭证】2022年3月至8月三笔合计28万元。\n3.【证人证词】李某称曾见当事人与张某会面。\n4.【谈话笔录】两名调查人员在场签字，全程录音。"} value={evT} onChange={e => setEvT(e.target.value)} />
          </FG>
          <button style={{ ...ST.btnP, opacity: evL ? .6 : 1 }} onClick={checkEv} disabled={evL}>🔍 自动核查证据三性</button>
          <Loader on={evL} />
        </div>
        {evR && <div style={ST.card}><CT>《证据三性自查报告》</CT><div style={ST.out}>{evR}</div></div>}
      </>}

      {tab === "rep" && <>
        <div style={ST.card}>
          <CT>调查报告参数</CT>
          <div style={ST.g2}>
            <FG label="当事人姓名"><input style={ST.inp} placeholder="姓名" value={rF.name} onChange={setRr("name")} /></FG>
            <FG label="当事人职务"><input style={ST.inp} placeholder="如：某局副局长" value={rF.post} onChange={setRr("post")} /></FG>
            <FG label="主要违纪违法事实" full><textarea style={{ ...ST.ta, minHeight: 80 }} placeholder="如：利用职务便利收受贿赂约50余万元……" value={rF.fact} onChange={setRr("fact")} /></FG>
            <FG label="调查结论"><select style={ST.sel} value={rF.concl} onChange={setRr("concl")}>{["证据充分，建议移送检察机关审查起诉", "证据基本充分，需补充核实后移送", "证据不足，建议继续开展调查", "已查明违纪事实，建议给予党纪处分", "无违纪违法事实，建议结案"].map(o => <option key={o}>{o}</option>)}</select></FG>
            <FG label="涉案金额"><input style={ST.inp} placeholder="如：约52.8万元" value={rF.amount} onChange={setRr("amount")} /></FG>
            <FG label="补充说明" full><textarea style={{ ...ST.ta, minHeight: 50 }} placeholder="如需补充特殊情节等……" value={rF.note} onChange={setRr("note")} /></FG>
          </div>
          <button style={{ ...ST.btnP, opacity: rL ? .6 : 1 }} onClick={genReport} disabled={rL}>🤖 生成调查报告建议</button>
          <Loader on={rL} />
        </div>
        {rR && <div style={ST.card}><CT>调查报告建议</CT><div style={ST.aW}><span>⚠️</span><span style={{ fontSize: 12.5 }}>AI 辅助参考框架，不构成正式法律文书，须经办案人员最终审核。</span></div><div style={ST.out}>{rR}</div><div style={{ marginTop: 10 }}><CopyBtn text={rR} /></div></div>}
      </>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// AI 法律助手
// ══════════════════════════════════════════════════════════════════
const CSYS = `你是明理系统专属 AI 法律助手，专注纪检监察领域。精通《监察法》《监察法实施条例》《刑事诉讼法》《党纪处分条例》《监督执纪工作规则》《政务处分法》及中央纪委最新规范性文件。要求：①准确引用法条编号；②先结论后分析；③如有争议如实说明；④600字以内；⑤可操作建议；⑥注明须专业人员审核。`;

function Chat({ apiKey, onStat }) {
  const [msgs, setMsgs] = useState([{ role: "ai", text: "您好，我是明理系统专属 AI 法律助手，专注纪检监察领域。\n\n熟悉《监察法》《监察法实施条例》《刑事诉讼法》《党纪处分条例》等核心法规。\n\n请直接提问：法律条文查询、程序合规判断、证据规则适用、定性处理建议……\n\n⚠️ 演示版请勿输入真实涉密案件信息。" }]);
  const [input, setIn] = useState("");
  const [loading, setL] = useState(false);
  const [hist, setHist] = useState([]);
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollTo(0, ref.current.scrollHeight); }, [msgs]);

  const QUICK = ["讯问程序的法定要求是什么？", "诱导性发问如何认定？", "证据三性的判断标准？", "监察证据与刑事诉讼证据如何衔接？", "非法证据排除规则如何适用？", "留置措施的适用条件？", "党纪处分与政务处分的区别？", "新型腐败和隐性腐败的认定难点？"];

  const send = async (txt) => {
    const q = (txt || input).trim();
    if (!q || loading) return;
    setIn("");
    setMsgs(p => [...p, { role: "user", text: q }]);
    const nh = [...hist, { role: "user", content: q }];
    setHist(nh); setL(true);
    try {
      const r = await callAI(apiKey, CSYS, null, 1600, nh);
      setMsgs(p => [...p, { role: "ai", text: r }]);
      setHist(p => [...p, { role: "assistant", content: r }].slice(-24));
      onStat("chat");
    } catch (e) {
      setMsgs(p => [...p, { role: "ai", text: "抱歉，响应失败：" + e.message }]);
    }
    finally { setL(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 100px)" }}>
      <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: `2px solid ${C.border}`, flexShrink: 0 }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>🤖 AI 法律助手</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>专属多轮对话 · 纪检监察法律咨询</div>
      </div>
      <div style={{ ...ST.card, padding: "13px 18px", marginBottom: 14, flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: .5 }}>快捷问题</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {QUICK.map(q => <Chip key={q} label={q} onClick={() => send(q)} />)}
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div ref={ref} style={{ flex: 1, overflowY: "auto", padding: 14, background: "#f9f8f6", border: `1px solid ${C.border}`, borderRadius: "8px 8px 0 0", display: "flex", flexDirection: "column", gap: 12 }}>
          {msgs.map((m, i) => (
            <div key={i} style={{ maxWidth: "76%", padding: "10px 14px", fontSize: 13.5, lineHeight: 1.85, whiteSpace: "pre-wrap", alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? `linear-gradient(135deg,${C.blue},${C.navyMid})` : C.white, color: m.role === "user" ? "#fff" : C.navy, border: m.role === "ai" ? `1px solid ${C.border}` : "none", borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px", boxShadow: m.role === "ai" ? "0 1px 3px rgba(15,30,60,.07)" : "none" }}>
              {m.role === "ai" && <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 5 }}>🤖 明理 AI 助手</div>}
              {m.text}
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: "flex-start", display: "flex", gap: 4, padding: "11px 14px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 12 }}>
              <style>{`@keyframes bo{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}`}</style>
              {[0, .18, .36].map((d, i) => <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: C.muted, display: "block", animation: `bo .9s ${d}s infinite` }} />)}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 9, border: `1px solid ${C.border}`, borderTop: "none", borderRadius: "0 0 8px 8px", padding: 11, background: C.white, flexShrink: 0 }}>
          <textarea value={input} onChange={e => setIn(e.target.value)} onKeyDown={e => { if (e.ctrlKey && e.key === "Enter") { e.preventDefault(); send(); } }} placeholder="输入法律问题……（Ctrl+Enter 发送）" style={{ ...ST.ta, flex: 1, minHeight: 42, maxHeight: 110, marginBottom: 0 }} />
          <button style={{ ...ST.btnP, alignSelf: "flex-end", opacity: loading ? .6 : 1 }} onClick={() => send()} disabled={loading}>发送 ➤</button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 法规检索
// ══════════════════════════════════════════════════════════════════
function Legal({ apiKey }) {
  const [q, setQ] = useState("");
  const [loading, setL] = useState(false);
  const [res, setR] = useState("");
  const QUICK = ["《监察法》第20条 讯问规定", "《监察法》第33条 证据衔接", "非法证据排除规则 第64-66条", "证据三性 客观性合法性关联性", "留置措施 适用条件与程序", "党纪处分 六大类处分种类", "行贿受贿 最新认定标准", "新型腐败隐性腐败 2024年证据指引"];

  const search = async () => {
    if (!q.trim()) { alert("请输入检索内容"); return; }
    setL(true); setR("");
    try {
      const r = await callAI(apiKey,
        `你是纪检监察法律专家，精准解答法律检索问题。格式：【相关条文】→【条文解释】→【实践适用】→【注意事项】。引用条文编号，说明立法目的，如有争议呈现不同观点，600-900字。`,
        q, 1600);
      setR(r);
    } catch (e) { alert("检索失败：" + e.message); }
    finally { setL(false); }
  };

  return (
    <div>
      <div style={{ marginBottom: 22, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>⚖️ 法规检索</div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>纪检监察法律法规精准查询</div>
      </div>
      <div style={ST.card}>
        <CT>快捷检索</CT>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
          {QUICK.map(k => <Chip key={k} label={k} onClick={() => setQ(k)} />)}
        </div>
        <FG label="自定义检索内容">
          <textarea style={{ ...ST.ta, minHeight: 75 }} placeholder="输入您想查询的法律问题、条文名称或具体场景……" value={q} onChange={e => setQ(e.target.value)} />
        </FG>
        <button style={{ ...ST.btnP, opacity: loading ? .6 : 1, marginTop: 4 }} onClick={search} disabled={loading}>🔍 检索法规</button>
        <Loader on={loading} />
      </div>
      {res && (
        <div style={ST.card}>
          <CT>检索结果</CT>
          <div style={ST.out}>{res}</div>
          <div style={{ ...ST.aW, marginTop: 12, marginBottom: 0 }}><span>📌</span><span style={{ fontSize: 12.5 }}>以上为 AI 生成参考，请以官方法规文本为准。</span></div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// 系统设置
// ══════════════════════════════════════════════════════════════════
function Settings({ apiKey, onUpdate }) {
  const [val, setVal] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const save = () => {
    if (!val.trim()) { alert("请输入 API Key"); return; }
    localStorage.setItem("mingli_key", val.trim());
    onUpdate(val.trim()); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  return (
    <div>
      <div style={{ marginBottom: 22, paddingBottom: 14, borderBottom: `2px solid ${C.border}` }}>
        <div style={{ fontFamily: "serif", fontSize: 21, fontWeight: 700 }}>⚙️ 系统设置</div>
      </div>
      <div style={ST.card}>
        <CT>API Key 管理</CT>
        <FG label="Anthropic API Key">
          <input type="password" style={{ ...ST.inp, maxWidth: 480, marginBottom: 12 }} placeholder="sk-ant-api03-..." value={val} onChange={e => setVal(e.target.value)} />
        </FG>
        <div style={{ display: "flex", gap: 9 }}>
          <button style={ST.btnP} onClick={save}>💾 更新密钥</button>
          <button style={ST.btnG} onClick={() => { if (confirm("确认清除？")) { localStorage.removeItem("mingli_key"); onUpdate(""); } }}>🗑️ 清除并重置</button>
        </div>
        {saved && <div style={{ ...ST.aOk, marginTop: 12, marginBottom: 0 }}><span>✅</span><span>API Key 已更新保存</span></div>}
      </div>
      <div style={ST.card}>
        <CT>安全说明</CT>
        <div style={{ ...ST.aOk, marginBottom: 10 }}><span>🔒</span><div>API Key 仅保存在您本地浏览器（localStorage），不会上传至任何第三方服务器。</div></div>
        <div style={ST.aW}><span>⚠️</span><div>当前为演示版，AI 请求经过 Anthropic 服务器处理。<strong>请勿输入真实案件信息或涉密内容。</strong>生产环境建议使用本地私有化部署大模型。</div></div>
      </div>
      <div style={ST.card}>
        <CT>关于本系统</CT>
        <div style={{ fontSize: 13, color: C.muted, lineHeight: 2.2 }}>
          {[["系统名称", "明理·纪检监察调查笔录智能辅助系统"], ["版本", "演示版 v1.0"], ["AI 模型", `Anthropic ${MODEL}`], ["法规依据", "《监察法》《监察法实施条例》《刑事诉讼法》《党纪处分条例》等"], ["使用声明", "所有 AI 输出须经办案人员最终审核，不构成正式法律文书"]].map(([k, v]) => (
            <div key={k} style={{ display: "flex", gap: 12 }}><span style={{ minWidth: 72, fontWeight: 600, color: C.navy, flexShrink: 0 }}>{k}</span><span>{v}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// ROOT APP
// ══════════════════════════════════════════════════════════════════
const NAV = [
  { ic: "🏠", lb: "工作台", pg: "home" },
  { ic: "📋", lb: "谈话前准备", pg: "before" },
  { ic: "🎙️", lb: "谈话中辅助", pg: "during" },
  { ic: "📝", lb: "谈话后整理", pg: "after" },
  null,
  { ic: "🤖", lb: "AI 法律助手", pg: "chat" },
  { ic: "⚖️", lb: "法规检索", pg: "legal" },
  null,
  { ic: "⚙️", lb: "系统设置", pg: "settings" },
];

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("mingli_key") || "");
  const [page, setPage] = useState("home");
  const [stats, setStats] = useState({ outline: 0, record: 0, warn: 0, chat: 0 });
  const [showKey, setShowKey] = useState(!localStorage.getItem("mingli_key"));

  const handleKey = k => { setApiKey(k); setShowKey(false); };
  const onStat = useCallback(type => setStats(p => ({ ...p, [type]: p[type] + 1 })), []);

  return (
    <div style={{ fontFamily: "'Noto Sans SC',sans-serif", background: C.sand, height: "100vh", display: "flex", flexDirection: "column", color: C.navy, fontSize: 14 }}>
      {showKey && <KeySetup onDone={handleKey} />}

      {/* 顶栏 */}
      <header style={{ height: 52, background: `linear-gradient(135deg,${C.navy},${C.navyMid})`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", boxShadow: "0 2px 12px rgba(0,0,0,.3)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "linear-gradient(135deg,#e8c84a,#c8960a)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 16, color: C.navy }}>明</div>
          <div>
            <div style={{ fontFamily: "serif", fontSize: 18, fontWeight: 700, color: "#fff", letterSpacing: 3 }}>明　理</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,.4)", letterSpacing: 1 }}>纪检监察调查笔录智能辅助系统</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "rgba(255,255,255,.55)", background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 20, padding: "4px 13px" }}>
          <style>{`@keyframes bk{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ade80", display: "inline-block", animation: "bk 2s infinite" }} />
          AI 已就绪
        </div>
      </header>

      {/* 主体 */}
      <div style={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>
        {/* 侧边栏 */}
        <nav style={{ width: 190, flexShrink: 0, background: C.navy, display: "flex", flexDirection: "column", padding: "14px 0 20px", overflowY: "auto" }}>
          {NAV.map((item, i) => item
            ? <NavI key={i} icon={item.ic} label={item.lb} page={item.pg} cur={page} go={setPage} />
            : <hr key={i} style={{ border: "none", borderTop: "1px solid rgba(255,255,255,.07)", margin: "9px 0" }} />
          )}
        </nav>

        {/* 内容区 */}
        <main style={{ flex: 1, overflowY: "auto", padding: "24px 28px", background: C.sand }}>
          {page === "home" && <Home stats={stats} go={setPage} />}
          {page === "before" && <Before apiKey={apiKey} onStat={onStat} />}
          {page === "during" && <During apiKey={apiKey} onStat={onStat} />}
          {page === "after" && <After apiKey={apiKey} onStat={onStat} />}
          {page === "chat" && <Chat apiKey={apiKey} onStat={onStat} />}
          {page === "legal" && <Legal apiKey={apiKey} />}
          {page === "settings" && <Settings apiKey={apiKey} onUpdate={handleKey} />}
        </main>
      </div>
    </div>
  );
}
