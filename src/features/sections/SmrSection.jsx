import { motion } from "framer-motion";
import { fadeUp, staggerContainer } from "./animations.js";
import { SectionHeader } from "./shared.jsx";
import { SMR_PROJECTS, SMR_REVIEWED_AT, SMR_STATUS_ORDER, compareSmrProjects } from "../../data/smrProjects.js";

// Theme tokens (index.css): deeper on light, brighter on dark.
const SMR_STATUS_COLORS = {
  Operational: "var(--np-c-green)",
  Construction: "var(--np-c-amber)",
  Licensed: "var(--np-c-blue)",
  Licensing: "var(--np-c-violet)",
  Design: "var(--np-c-slate)",
};
const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

export default function SmrSection({ sectionRef }) {
  return (
    <section ref={sectionRef} style={{ padding: "var(--np-section-y) var(--np-section-x)", background: "var(--np-band-bg)", color: "var(--np-band-text)", scrollMarginTop: 80 }}>
      <div style={{ maxWidth: "var(--np-content-max)", margin: "0 auto" }}>
        <SectionHeader
          dark
          index="05"
          label="Buildout"
          meta={`${SMR_PROJECTS.length} tracked programmes`}
          title="Small modular reactors"
          lede="The next generation of nuclear — factory-built, faster to deploy, and designed for a decarbonised grid."
        />
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-60px" }} variants={staggerContainer}>
          {/* Status legend */}
          <motion.div variants={fadeUp} style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 36, marginTop: -16 }}>
            {SMR_STATUS_ORDER.map(s => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--np-band-text-muted)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: SMR_STATUS_COLORS[s], flexShrink: 0 }} />
                {s} <span style={{ color: "var(--np-band-text-faint)", marginLeft: 2 }}>({SMR_PROJECTS.filter(p => p.status === s).length})</span>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* SMR programmes as a table: one row per design, sorted by status */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.4 }}
          style={{ overflowX: "auto", borderTop: "1px solid var(--np-rule)", borderBottom: "1px solid var(--np-rule)" }}
        >
          <table className="np-smr-table">
            <thead>
              <tr>
                {["Design", "Country", "Status", "Capacity", "Type", "Target"].map((h, hi) => (
                  <th key={h} scope="col" style={{
                    textAlign: hi >= 3 ? "right" : "left", padding: "12px 16px", fontSize: 10, fontWeight: 700,
                    letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--np-band-text-faint)",
                    borderBottom: "1px solid var(--np-band-border)", whiteSpace: "nowrap",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...SMR_PROJECTS].sort(compareSmrProjects).map((project, i, rows) => {
                const cell = { padding: "14px 16px", borderBottom: i === rows.length - 1 ? "none" : "1px solid var(--np-band-border)", verticalAlign: "top" };
                const num = { ...cell, textAlign: "right", fontFamily: "var(--np-font-mono)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", color: "var(--np-band-text)" };
                return (
                  <tr key={project.name}>
                    <td className="np-smr-design" style={{ ...cell, maxWidth: 420 }}>
                      <div style={{ fontFamily: "var(--np-font-display)", fontSize: 16, fontWeight: 500, color: "var(--np-band-text)", lineHeight: 1.25 }}>
                        {project.name} <span style={{ fontFamily: "var(--np-font-sans)", fontSize: 12, fontWeight: 400, color: "var(--np-band-text-faint)" }}>· {project.company}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "var(--np-band-text-muted)", lineHeight: 1.5, marginTop: 3 }}>{project.desc}</div>
                    </td>
                    <td className="np-smr-fact" style={{ ...cell, whiteSpace: "nowrap", color: "var(--np-band-text-muted)" }}>
                      {project.country}
                    </td>
                    <td className="np-smr-status" style={cell}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
                        fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
                        color: SMR_STATUS_COLORS[project.status],
                        background: tint(SMR_STATUS_COLORS[project.status], 12),
                        padding: "3px 9px", borderRadius: "var(--np-r-sm)",
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: SMR_STATUS_COLORS[project.status] }} />
                        {project.status}
                      </span>
                    </td>
                    <td className="np-smr-fact" style={num}>{project.capacity} MW</td>
                    <td className="np-smr-fact np-smr-type" style={num}>{project.type}</td>
                    <td className="np-smr-fact np-smr-target" data-label={project.status === "Operational" ? "Since" : "Target"} style={num}>{project.year ?? "TBD"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          style={{ fontSize: 11, color: "var(--np-band-text-faint)", marginTop: 24, textAlign: "right" }}
        >
          Sources: regulators, developers and industry press. Last checked {SMR_REVIEWED_AT}.
        </motion.p>
      </div>
    </section>
  );
}
