// REPORT.md for the Owner (code): segments, open decisions, staged events, boards per segment, warnings, export.
// It never says "0 open decisions" when one is open.
export function buildReportV11({ film, sceneResults, state, pending }) {
  const out = [`# REPORT — ${film.title}`, '', `Generated ${state.updated}. Prompts only: nothing was rendered, no API was called.`, ''];
  out.push('## Segments', '', '| Segment | Beats | Duration | Shots | Chars | Continuity | Data | Render | Status |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of sceneResults) for (const s of r.segs) {
    const p = r.plans.find((x) => x.seg.segment === s.segment);
    const st = state.segments.find((x) => x.segment === s.segment);
    const ir = p?.ir;
    out.push(`| ${s.segment} | ${s.beats[0]}–${s.beats[1]} | ${s.duration_s} s | ${p ? p.plan.shots.length : '—'} | ${ir ? ir.chars : '—'} | ${ir ? `${ir.continuity_chars} (${((ir.continuity_chars / ir.chars) * 100).toFixed(1)} %)` : '—'} | ${st.g3_ready ? 'yes' : 'no'} | ${st.render_ready ? 'READY' : 'blocked'} | ${st.status} |`);
  }
  out.push('', '"Data" = prompt and IR compiled with no blocking finding (enough to check on paper). "Render" READY only when no blocker is left (boards present, decisions taken, export current).', '');
  for (const r of sceneResults) {
    const c = r.contract;
    out.push(`## ${r.key} — ${r.scene.heading}`, '');
    const open = (c.open_decisions || []).filter((d) => d.status === 'open');
    out.push(`### Open decisions for the Owner (${open.length})`, '');
    if (!open.length) out.push('None.', '');
    for (const d of open) {
      out.push(`**${d.id}** — ${d.what}. Status: OPEN. Blocks render of: ${r.exported.filter((e) => e.spec.render_blocked_by?.includes(d.id)).map((e) => e.spec.segment).filter((v, i, a) => a.indexOf(v) === i).join(', ') || '—'}.`, '');
      for (const o of d.options) out.push(`- ${o.key}. ${o.text} — adds an event: ${o.adds_event ? 'yes' : 'no'}; effect: ${o.changes_meaning}`);
      out.push('');
    }
    out.push('### State events (contract) and origin', '', ...((c.state_events || []).length ? c.state_events.map((e) => `- beat ${e.beat ?? 'start'}${e.order ? `.${e.order}` : ''} ${e.who} ${e.attr} -> ${e.to} (${e.cause?.origin}${e.cause?.decision ? ` ${e.cause.decision}` : ''})`) : ['None.']), '');
    const dir = r.plans.flatMap((p) => (p.rhythm.beats || []).filter((b) => b.origin === 'director').map((b) => `- ${p.seg.segment} ${b.id} (${b.who}): ${b.function}`));
    out.push('### Reactions read by the director (not scripted events)', '', ...(dir.length ? dir : ['None.']), '');
    out.push('### Boards and images per segment (Reference Resolver)', '');
    for (const p of r.plans) {
      const res = p.resolution;
      out.push(`- ${p.seg.segment}: ${res.images.map((i) => `${i.slot}=${i.image_id ?? `${i.entity}@? (board needed)`}`).join(', ')} (${res.count}/${res.max_images})${res.converted_to_text.length ? `; to text: ${res.converted_to_text.map((x) => `${x.id} (${x.reason})`).join(', ')}` : ''}${res.dropped.length ? `; dropped: ${res.dropped.map((x) => x.id).join(', ')}` : ''}${res.transitions.length ? `; transition: ${res.transitions.map((t) => `${t.entity} ${t.start ?? '?'} -> ${t.target ?? 'needed'}`).join(', ')}` : ''}${res.blockers.length ? `; render blocked by ${res.blockers.join(', ')}` : ''}`);
    }
    out.push('');
    if (r.world?.length) out.push('### World state across scenes', '', ...r.world.map((f) => `- [${f.level}] ${f.kind}: ${f.msg}`), '');
    out.push('### Warnings (do not block; what each board shows or leaves to words is in renderspec.json `info`)', '');
    for (const p of r.plans) for (const w of p.lint.warnings) out.push(`- ${p.seg.segment} [${w.rule}] ${w.where}: ${String(w.msg).split('\n')[0]}`);
    if (r.warnings.length) out.push(...r.warnings.map((w) => `- contract [${w.rule}] ${w.where}: ${w.msg}`));
    out.push('');
  }
  if (pending.owed.length || pending.errors.length) out.push('## Not finished', '', 'See PENDING.md.', '');
  out.push('## Export', '', ...film.export.platforms.map((p) => `- \`export/${p}/\` — one folder per segment: prompt.txt, refs/ (upload in slot order), renderspec.json (renderspec/2, image sha256), QC-REVIEW.md; plus FINAL_VIDEO_PROMPTS.txt. A folder with NOT-CURRENT.md must not be rendered.`), '');
  return out.join('\n') + '\n';
}
