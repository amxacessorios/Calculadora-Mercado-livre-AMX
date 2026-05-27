import { useState, useMemo } from "react";

const REPUTACAO = [
  { label: "MercadoLíder / Verde escuro", desconto: 0.70 },
  { label: "Verde", desconto: 0.50 },
  { label: "Amarelo", desconto: 0.30 },
  { label: "Sem reputação", desconto: 0.0 },
];

const FRETE_REGIOES = [
  { label: "Sul / Sudeste", base: 14 },
  { label: "Centro-Oeste", base: 22 },
  { label: "Nordeste", base: 30 },
  { label: "Norte", base: 38 },
];

const MARGENS = [15, 20, 25, 30, 35];

function fmt(v) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function calcPreco(custo, margem, comPct, impPct, freteBase, repDesc, emb) {
  const fretePago = freteBase * (1 - repDesc);
  const pAlto = (custo + fretePago + emb) / (1 - comPct - impPct - margem);
  if (pAlto >= 79) return Math.max(pAlto, 0);
  const pBaixo = (custo + 6 + emb) / (1 - comPct - impPct - margem);
  if (pBaixo < 79) return Math.max(pBaixo, 0);
  return Math.max(pAlto, 0);
}

export default function App() {
  const [nome, setNome] = useState("");
  const [custo, setCusto] = useState("");
  const [tipo, setTipo] = useState("premium");
  const [regIdx, setRegIdx] = useState(0);
  const [repIdx, setRepIdx] = useState(0);
  const [imposto, setImposto] = useState(6);
  const [embalagem, setEmbalagem] = useState(3);
  const [margemAlvo, setMargemAlvo] = useState(20);
  const [precoManual, setPrecoManual] = useState("");

  const custoNum = parseFloat(custo) || 0;
  const comPct = tipo === "premium" ? 0.17 : 0.12;
  const freteBase = FRETE_REGIOES[regIdx].base;
  const repDesc = REPUTACAO[repIdx].desconto;
  const impPct = imposto / 100;
  const embNum = parseFloat(embalagem) || 0;

  // Preço sugerido em tempo real
  const precoSugerido = useMemo(() => {
    if (custoNum <= 0) return 0;
    return calcPreco(custoNum, margemAlvo / 100, comPct, impPct, freteBase, repDesc, embNum);
  }, [custoNum, margemAlvo, comPct, impPct, freteBase, repDesc, embNum]);

  // Sugestões por faixa
  const sugestoes = useMemo(() => {
    if (custoNum <= 0) return MARGENS.map(m => ({ margem: m, preco: 0 }));
    return MARGENS.map(m => ({
      margem: m,
      preco: calcPreco(custoNum, m / 100, comPct, impPct, freteBase, repDesc, embNum),
    }));
  }, [custoNum, comPct, impPct, freteBase, repDesc, embNum]);

  // Preço final em uso (manual ou sugerido)
  const precoFinal = parseFloat(precoManual) || 0;

  // Cálculos finais
  const calc = useMemo(() => {
    if (precoFinal <= 0 || custoNum <= 0) return null;
    const custoFixo = precoFinal < 79 ? 6.0 : 0;
    const fretePago = precoFinal >= 79 ? freteBase * (1 - repDesc) : (precoFinal >= 19 ? 0 : freteBase);
    const comissao = precoFinal * comPct;
    const impostoVal = precoFinal * impPct;
    const totalML = comissao + custoFixo + fretePago;
    const lucro = precoFinal - custoNum - totalML - impostoVal - embNum;
    const margem = (lucro / precoFinal) * 100;
    const mlPct = (totalML / precoFinal) * 100;
    return { comissao, custoFixo, fretePago, impostoVal, totalML, lucro, margem, mlPct };
  }, [precoFinal, custoNum, comPct, impPct, freteBase, repDesc, embNum]);

  // Simulação por região
  const regioes = useMemo(() => {
    if (precoFinal <= 0 || custoNum <= 0) return [];
    return FRETE_REGIOES.map((r, i) => {
      const custoFixo = precoFinal < 79 ? 6 : 0;
      const fp = precoFinal >= 79 ? r.base * (1 - repDesc) : (precoFinal >= 19 ? 0 : r.base);
      const com = precoFinal * comPct;
      const imp = precoFinal * impPct;
      const lucro = precoFinal - custoNum - com - custoFixo - fp - imp - embNum;
      const margem = (lucro / precoFinal) * 100;
      return { ...r, fp, lucro, margem, active: i === regIdx };
    });
  }, [precoFinal, custoNum, comPct, impPct, repDesc, embNum, regIdx]);

  const mc = (v) => v >= 25 ? "#5DCA85" : v >= 15 ? "#EF9F27" : v >= 0 ? "#D85A30" : "#E24B4A";

  const segments = calc ? [
    { label: "Custo", value: custoNum, color: "#3a6ea5" },
    { label: "Comissão", value: calc.comissao, color: "#c46b2e" },
    { label: "Frete", value: calc.fretePago, color: "#7a5fbf" },
    { label: "Impostos", value: calc.impostoVal, color: "#6a6860" },
    { label: "Embalagem", value: embNum, color: "#5a7a5a" },
    { label: "Fixo", value: calc.custoFixo, color: "#a04050" },
    { label: "Lucro", value: Math.max(calc.lucro, 0), color: mc(calc.margem) },
  ] : [];

  // Styles
  const inp = {
    width: "100%", height: 44, background: "#141413", border: "1px solid #2a2a27",
    borderRadius: 10, color: "#e8e6df", padding: "0 14px", fontSize: 15,
    fontFamily: "'JetBrains Mono', monospace", outline: "none", boxSizing: "border-box",
    transition: "border-color 0.15s",
  };
  const inpFocus = { borderColor: "#c46b2e" };
  const lbl = { fontSize: 10, color: "#6a6860", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "block", fontWeight: 500 };
  const sel = {
    ...inp,
    appearance: "none",
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%236a6860' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat", backgroundPosition: "right 14px center", paddingRight: 36,
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0c0c0b", color: "#e8e6df", minHeight: "100vh" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ padding: "24px 24px 18px", borderBottom: "1px solid #1a1a18" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #c46b2e, #e8a040)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 13, fontWeight: 800, color: "#0c0c0b", letterSpacing: "-0.02em",
          }}>ML</div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>Precificador Mercado Livre</div>
            <div style={{ fontSize: 11, color: "#5a5850" }}>AMX Acessórios — 2026</div>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 24px 40px", maxWidth: 680, margin: "0 auto" }}>

        {/* ===== PRODUTO ===== */}
        <div style={{
          background: "#121211", borderRadius: 14, border: "1px solid #1e1e1c",
          padding: "18px 20px", marginBottom: 14,
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#8a8880", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 14 }}>
            Produto
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
            <div>
              <label style={lbl}>Nome do produto</label>
              <input
                type="text" value={nome} placeholder="Ex: Protetor de mão Wing"
                onChange={e => setNome(e.target.value)}
                style={{ ...inp, fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}
                onFocus={e => Object.assign(e.target.style, inpFocus)}
                onBlur={e => e.target.style.borderColor = "#2a2a27"}
              />
            </div>
            <div>
              <label style={lbl}>Valor unitário (R$)</label>
              <input
                type="number" value={custo} placeholder="0,00" min="0" step="0.01"
                onChange={e => setCusto(e.target.value)}
                style={inp}
                onFocus={e => Object.assign(e.target.style, inpFocus)}
                onBlur={e => e.target.style.borderColor = "#2a2a27"}
              />
            </div>
          </div>
        </div>

        {/* ===== CONFIGURAÇÕES ===== */}
        <div style={{
          background: "#121211", borderRadius: 14, border: "1px solid #1e1e1c",
          padding: "18px 20px", marginBottom: 14,
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#8a8880", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 14 }}>
            Configurações
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={lbl}>Tipo de anúncio</label>
              <select value={tipo} onChange={e => setTipo(e.target.value)} style={sel}>
                <option value="classico">Clássico (12%)</option>
                <option value="premium">Premium (17%)</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Região destino</label>
              <select value={regIdx} onChange={e => setRegIdx(Number(e.target.value))} style={sel}>
                {FRETE_REGIOES.map((r, i) => (
                  <option key={i} value={i}>{r.label} — R$ {r.base}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={lbl}>Reputação</label>
              <select value={repIdx} onChange={e => setRepIdx(Number(e.target.value))} style={sel}>
                {REPUTACAO.map((r, i) => (
                  <option key={i} value={i}>{r.label} ({Math.round(r.desconto * 100)}%)</option>
                ))}
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={lbl}>Impostos %</label>
                <input type="number" value={imposto} onChange={e => setImposto(Number(e.target.value))} style={inp} min="0" max="30" step="0.5" />
              </div>
              <div>
                <label style={lbl}>Embalagem R$</label>
                <input type="number" value={embalagem} onChange={e => setEmbalagem(e.target.value)} style={inp} min="0" step="0.5" />
              </div>
            </div>
          </div>
        </div>

        {/* ===== PREÇO SUGERIDO ===== */}
        {custoNum > 0 && (
          <div style={{
            background: "linear-gradient(145deg, #131a14 0%, #121211 100%)",
            borderRadius: 14, border: "1px solid #1e2e1e",
            padding: "20px", marginBottom: 14,
            transition: "all 0.3s ease",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#5DCA85", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Preço sugerido
              </div>
              <div style={{ fontSize: 11, color: "#4a5a48" }}>
                {nome || "Produto"} • Custo R$ {fmt(custoNum)}
              </div>
            </div>

            {/* Slider margem */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <span style={{ fontSize: 10, color: "#5a6a58", textTransform: "uppercase", letterSpacing: "0.08em" }}>Margem desejada</span>
                <span style={{ fontSize: 24, fontWeight: 700, color: "#5DCA85", fontFamily: "'JetBrains Mono', monospace" }}>{margemAlvo}%</span>
              </div>
              <input
                type="range" min="5" max="50" step="1" value={margemAlvo}
                onChange={e => setMargemAlvo(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#5DCA85", height: 6 }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#3a4a38", marginTop: 3 }}>
                <span>5%</span><span>25%</span><span>50%</span>
              </div>
            </div>

            {/* Preço grande */}
            <div style={{
              background: "#0c0c0b", borderRadius: 12, padding: "18px 20px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              marginBottom: 16,
            }}>
              <div>
                <div style={{ fontSize: 10, color: "#4a5a48", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
                  Venda por
                </div>
                <div style={{
                  fontSize: 40, fontWeight: 800, color: "#5DCA85",
                  fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-0.03em", lineHeight: 1,
                }}>
                  R$ {fmt(precoSugerido)}
                </div>
                <div style={{ fontSize: 11, color: "#4a5a48", marginTop: 6 }}>
                  Lucro estimado: R$ {fmt(precoSugerido > 0 ? precoSugerido * (margemAlvo / 100) : 0)} por unidade
                </div>
              </div>
              <button
                onClick={() => setPrecoManual(Math.ceil(precoSugerido).toString())}
                style={{
                  background: "#5DCA85", color: "#0c0c0b", border: "none", borderRadius: 10,
                  padding: "12px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                  whiteSpace: "nowrap", transition: "transform 0.1s",
                }}
                onMouseDown={e => e.currentTarget.style.transform = "scale(0.95)"}
                onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}
              >
                Usar preço ↓
              </button>
            </div>

            {/* Faixas rápidas */}
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${MARGENS.length}, 1fr)`, gap: 6 }}>
              {sugestoes.map(s => {
                const active = margemAlvo === s.margem;
                return (
                  <button key={s.margem}
                    onClick={() => { setMargemAlvo(s.margem); setPrecoManual(Math.ceil(s.preco).toString()); }}
                    style={{
                      background: active ? "#1a2a1a" : "#0e0e0d",
                      border: active ? "1px solid #2a4a2a" : "1px solid #1a1a18",
                      borderRadius: 10, padding: "10px 6px", cursor: "pointer", textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: active ? "#5DCA85" : "#6a6860" }}>{s.margem}%</div>
                    <div style={{
                      fontSize: 13, fontWeight: 700, color: active ? "#e8e6df" : "#8a8880",
                      fontFamily: "'JetBrains Mono', monospace", marginTop: 3,
                    }}>
                      {s.preco > 0 ? `R$ ${fmt(s.preco)}` : "—"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== PREÇO DE VENDA ===== */}
        <div style={{
          background: "#121211", borderRadius: 14, border: "1px solid #2a2a27",
          padding: "18px 20px", marginBottom: 14,
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#8a8880", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
            Preço de venda
          </div>
          <input
            type="number" value={precoManual} placeholder="Digite ou use o sugerido acima"
            onChange={e => setPrecoManual(e.target.value)}
            style={{ ...inp, fontSize: 22, height: 56, fontWeight: 700, borderColor: "#3a3a37", textAlign: "center" }}
            onFocus={e => Object.assign(e.target.style, { borderColor: "#c46b2e" })}
            onBlur={e => e.target.style.borderColor = "#3a3a37"}
            min="0" step="0.01"
          />
          {custoNum > 0 && precoFinal > 0 && (
            <div style={{ textAlign: "center", marginTop: 8, fontSize: 12, color: "#5a5850" }}>
              Markup: {((precoFinal / custoNum - 1) * 100).toFixed(0)}% sobre o custo
            </div>
          )}
        </div>

        {/* ===== RESULTADO ===== */}
        {calc && (
          <>
            <div style={{
              background: "#121211", borderRadius: 14, border: "1px solid #1e1e1c",
              padding: "20px", marginBottom: 14,
            }}>
              {/* Nome + lucro */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
                <div>
                  {nome && <div style={{ fontSize: 13, color: "#6a6860", marginBottom: 4 }}>{nome}</div>}
                  <div style={{ fontSize: 10, color: "#5a5850", textTransform: "uppercase", letterSpacing: "0.08em" }}>Lucro por unidade</div>
                  <div style={{
                    fontSize: 38, fontWeight: 800, color: mc(calc.margem),
                    fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-0.03em", lineHeight: 1.1,
                  }}>
                    R$ {fmt(calc.lucro)}
                  </div>
                </div>
                <div style={{ textAlign: "right", paddingTop: 8 }}>
                  <div style={{
                    fontSize: 32, fontWeight: 700, color: mc(calc.margem),
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    {calc.margem.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: 10, color: "#5a5850", textTransform: "uppercase" }}>margem</div>
                </div>
              </div>

              {/* Barra */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 10, color: "#5a5850", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Composição — R$ {fmt(precoFinal)}
                </div>
                <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", height: 32, background: "#0c0c0b" }}>
                  {segments.filter(s => s.value > 0).map((s, i) => {
                    const pct = (s.value / precoFinal) * 100;
                    return (
                      <div key={i} title={`${s.label}: R$ ${fmt(s.value)}`} style={{
                        width: `${pct}%`, background: s.color,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 9, fontWeight: 700, color: "#fff", transition: "width 0.3s",
                        overflow: "hidden", whiteSpace: "nowrap",
                      }}>
                        {pct > 9 ? `${s.label}` : ""}
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 8, fontSize: 11, color: "#6a6860" }}>
                  {segments.filter(s => s.value > 0).map((s, i) => (
                    <span key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 7, height: 7, borderRadius: 2, background: s.color }} />
                      {s.label}: <strong style={{ color: "#b0aea4" }}>R$ {fmt(s.value)}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Mini métricas */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                <div style={{ background: "#0e0e0d", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 9, color: "#5a5850", textTransform: "uppercase", letterSpacing: "0.06em" }}>Comissão</div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "#c46b2e", fontFamily: "'JetBrains Mono', monospace" }}>R$ {fmt(calc.comissao)}</div>
                </div>
                <div style={{ background: "#0e0e0d", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 9, color: "#5a5850", textTransform: "uppercase", letterSpacing: "0.06em" }}>Frete pago</div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "#7a5fbf", fontFamily: "'JetBrains Mono', monospace" }}>R$ {fmt(calc.fretePago)}</div>
                </div>
                <div style={{ background: "#0e0e0d", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 9, color: "#5a5850", textTransform: "uppercase", letterSpacing: "0.06em" }}>ML fica com</div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "#c46b2e", fontFamily: "'JetBrains Mono', monospace" }}>{calc.mlPct.toFixed(1)}%</div>
                </div>
                <div style={{ background: "#0e0e0d", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 9, color: "#5a5850", textTransform: "uppercase", letterSpacing: "0.06em" }}>Você recebe</div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "#e8e6df", fontFamily: "'JetBrains Mono', monospace" }}>R$ {fmt(precoFinal - calc.totalML)}</div>
                </div>
              </div>
            </div>

            {/* ===== TABELA REGIÕES ===== */}
            <div style={{
              background: "#121211", borderRadius: 14, border: "1px solid #1e1e1c",
              padding: "18px 20px", marginBottom: 14,
            }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#8a8880", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12 }}>
                Lucro por região — {tipo === "premium" ? "Premium" : "Clássico"}
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["Região", "Frete base", "Você paga", "Lucro", "Margem"].map(h => (
                        <th key={h} style={{
                          textAlign: "left", padding: "8px 10px", fontSize: 9, color: "#5a5850",
                          textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600,
                          borderBottom: "1px solid #1e1e1c",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {regioes.map((r, i) => (
                      <tr key={i} style={{
                        borderBottom: "1px solid #161614",
                        background: r.active ? "#181818" : "transparent",
                      }}>
                        <td style={{ padding: "10px", fontSize: 13, fontWeight: r.active ? 600 : 400 }}>{r.label}</td>
                        <td style={{ padding: "10px", fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: "#8a8880" }}>R$ {fmt(r.base)}</td>
                        <td style={{ padding: "10px", fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: "#8a8880" }}>R$ {fmt(r.fp)}</td>
                        <td style={{ padding: "10px", fontSize: 13, fontFamily: "'JetBrains Mono', monospace", color: mc(r.margem), fontWeight: 700 }}>R$ {fmt(r.lucro)}</td>
                        <td style={{ padding: "10px" }}>
                          <span style={{
                            background: mc(r.margem) + "18", color: mc(r.margem),
                            padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700,
                            fontFamily: "'JetBrains Mono', monospace",
                          }}>{r.margem.toFixed(1)}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ===== ALERTAS ===== */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {precoFinal < 79 && precoFinal > 0 && (
                <div style={{ background: "#1e1410", border: "1px solid #3a2518", borderRadius: 10, padding: "12px 16px", fontSize: 13, color: "#e0a080" }}>
                  ⚠ Preço abaixo de R$79 — custo fixo de R$6 ativo. Considere montar um kit para subir o ticket.
                </div>
              )}
              {precoFinal >= 79 && precoFinal <= 90 && (
                <div style={{ background: "#1a1810", border: "1px solid #302a18", borderRadius: 10, padding: "12px 16px", fontSize: 13, color: "#e0c880" }}>
                  💡 Faixa R$79-90: frete obrigatório. Se margem apertou, teste R$78,99 (ML paga 100% do frete).
                </div>
              )}
              {calc.margem < 0 && (
                <div style={{ background: "#1e1010", border: "1px solid #4a1818", borderRadius: 10, padding: "12px 16px", fontSize: 13, color: "#f09090" }}>
                  🚨 Prejuízo de R$ {fmt(Math.abs(calc.lucro))} por venda! Preço mínimo para {margemAlvo}%: <strong>R$ {fmt(precoSugerido)}</strong>
                </div>
              )}
              {calc.margem >= 0 && calc.margem < 10 && (
                <div style={{ background: "#1e1810", border: "1px solid #3a2a18", borderRadius: 10, padding: "12px 16px", fontSize: 13, color: "#e0b070" }}>
                  ⚠ Margem abaixo de 10%. Suba para R$ {fmt(precoSugerido)} para garantir {margemAlvo}%.
                </div>
              )}
            </div>
          </>
        )}

        {/* Estado vazio */}
        {custoNum <= 0 && (
          <div style={{
            textAlign: "center", padding: "48px 24px", color: "#3a3a37",
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
            <div style={{ fontSize: 15, color: "#5a5850" }}>Digite o nome e o valor unitário do produto</div>
            <div style={{ fontSize: 12, color: "#3a3a37", marginTop: 6 }}>Os cálculos aparecem automaticamente</div>
          </div>
        )}

        {custoNum > 0 && precoFinal <= 0 && (
          <div style={{
            textAlign: "center", padding: "32px 24px", color: "#3a3a37",
          }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>💰</div>
            <div style={{ fontSize: 14, color: "#5a5850" }}>Agora defina o preço de venda</div>
            <div style={{ fontSize: 12, color: "#3a3a37", marginTop: 4 }}>Use o sugerido acima ou digite manualmente</div>
          </div>
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", padding: "24px 0", fontSize: 10, color: "#2a2a27", marginTop: 20, borderTop: "1px solid #161614" }}>
          AMX Acessórios — Precificador ML 2026 • Valores de frete estimados
        </div>
      </div>
    </div>
  );
}
