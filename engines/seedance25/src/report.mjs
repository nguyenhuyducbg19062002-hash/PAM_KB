// REPORT.md for the Owner (code). Prints the content of open decisions, AI choices and
// director-origin reactions; it never says "0 open decisions" when one is open.
export function buildReport({ film, sceneResults, state, pending }) {
  const out = [`# REPORT — ${film.title}`, '', `Generated ${state.updated}. Prompts only: nothing was rendered, no API was called.`, ''];
  out.push('## Segments', '', '| Segment | Beats | Duration | Shots | Chars | Lint warnings | Status |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const r of sceneResults) for (const s of r.segs) {
    const p = r.plans.find((x) => x.seg.segment === s.segment);
    const st = state.segments.find((x) => x.segment === s.segment);
    const ex = r.exported.find((e) => e.spec.segment === s.segment);
    out.push(`| ${s.segment} | ${s.beats[0]}–${s.beats[1]} | ${s.duration_s} s | ${p ? p.plan.shots.length : '—'} | ${ex ? ex.spec.prompt_chars : '—'} | ${p ? p.lint.warnings.length : '—'} | ${st.status} |`);
  }
  out.push('');
  for (const r of sceneResults) {
    const c = r.contract;
    out.push(`## ${r.key} — ${r.scene.heading}`, '');
    const open = (c.open_decisions || []).filter((d) => d.status === 'open');
    out.push(`### Open decisions for the Owner (${open.length})`, '');
    if (!open.length) out.push('None.', '');
    for (const d of open) {
      out.push(`**${d.id}** — ${d.what}. Status: OPEN. Blocks render of: ${r.exported.filter((e) => e.spec.render_blocked_by.includes(d.id)).map((e) => e.spec.segment).filter((v, i, a) => a.indexOf(v) === i).join(', ') || '—'}. Prompt export is not blocked.`, '');
      for (const o of d.options) out.push(`- ${o.key}. ${o.text} — adds an event: ${o.adds_event ? 'yes' : 'no'}; effect: ${o.changes_meaning}`);
      const deps = r.plans.flatMap((p) => p.lint.deps.filter((x) => x.decision === d.id).map((x) => `${p.seg.segment} shot ${x.shot} (shows ${x.prop} with ${x.shows}; valid for ${x.compatible.join(', ')})`));
      if (deps.length) out.push('', `Shots whose content depends on ${d.id}: ${deps.join('; ')}.`);
      const assum = r.plans.flatMap((p) => (p.plan.assumptions || []).filter((a) => a.decision === d.id).map((a) => `${p.seg.segment}: ${a.why}`));
      if (assum.length) out.push('', ...assum.map((a) => `- Plan note — ${a}`));
      out.push('', 'Leaving the handover out of frame is one of these options, not a resolution.', '');
    }
    for (const d of (c.open_decisions || []).filter((x) => x.status === 'chosen')) {
      const o = d.options.find((x) => x.key === d.chosen);
      out.push(`**${d.id}** — ${d.what}. CHOSEN by the Owner (${d.chosen_at || 'date not recorded'}): ${d.chosen}. ${o ? o.text : ''}`);
      if (d.staging_of_choice) out.push('', `How it is staged (${d.staging_of_choice.origin}, beat ${d.staging_of_choice.beat}): ${d.staging_of_choice.how} Why: ${d.staging_of_choice.why}`);
      out.push('');
    }
    const st = c.staging;
    out.push('### Staging chosen by AI (listed, not guessed per shot)', '', `origin: ${st.origin}. Why: ${st.why}`, '', ...st.positions.map((p) => `- ${p.who}: ${p.text}`), '');
    const dir = r.plans.flatMap((p) => (p.rhythm.beats || []).filter((b) => b.origin === 'director').map((b) => `- ${p.seg.segment} ${b.id} (${b.who}): ${b.function}`));
    out.push('### Reactions read by the director (not scripted events; they change faces, never actions or results)', '', ...(dir.length ? dir : ['None.']), '');
    out.push('### Turns (four kinds kept apart)', '', ...(c.emotional_turns || []).map((t) => `- beat ${t.beat} ${t.type}: ${t.what}`), '');
    out.push('### Continuity between segments', '', ...(r.continuity.length ? r.continuity.map((f) => `- [${f.level}] ${f.boundary}: ${f.msg}`) : ['No findings (or not all segments planned yet).']), '');
    if (r.world) {
      // World state (film.json "world_state"): undecided or unshown changes across scenes; never resolved here.
      out.push('### World state across scenes', '', ...(r.world.length ? r.world.map((f) => `- [${f.level}] ${f.prop || ''} ${f.blocker ? `(${f.blocker}) ` : ''}${f.msg}`) : ['No findings.']));
      const ls = r.exported.filter((e, i, a) => a.findIndex((x) => x.spec.segment === e.spec.segment) === i).map((e) => `- ${e.spec.segment}: location image "${e.spec.world?.location_state?.key ?? 'own'}"${e.spec.world?.fallback?.length ? `; not in the image, bound as props: ${e.spec.world.fallback.join(', ')}` : ''}${e.spec.world?.blockers?.length ? `; render waits for ${e.spec.world.blockers.join(', ')}` : ''}`);
      if (ls.length) out.push('', ...ls);
      out.push('');
    }
    out.push('### Knowledge cards per segment', '', ...r.plans.map((p) => `- ${p.seg.segment}: loaded ${p.klog.loaded.join(', ')}; dropped ${p.klog.dropped.map((d) => d.card).join(', ') || 'none'}; not matched ${p.klog.not_matched.join(', ')}`), '');
    out.push('### Lint warnings', '');
    for (const p of r.plans) for (const w of p.lint.warnings) out.push(`- ${p.seg.segment} [${w.rule}] ${w.where}: ${w.msg.split('\n')[0]}`);
    if (r.warnings.length) out.push(...r.warnings.map((w) => `- contract [${w.rule}] ${w.where}: ${w.msg}`));
    out.push('');
  }
  if (pending.owed.length || pending.errors.length) out.push('## Not finished', '', 'See PENDING.md.', '');
  out.push('## Export', '', ...film.export.platforms.map((p) => `- \`export/${p}/\` — one folder per segment: prompt.txt, refs/ (upload in slot order), renderspec.json, QC-REVIEW.md; plus FINAL_VIDEO_PROMPTS.txt`), '');
  return out.join('\n') + '\n';
}

// REPORT.md of a Continuity V1.1 film (P5). The old buildReport() above reads staging, which scene-contract/2
// does not have; this one reports what V1.1 adds: boards per segment, images turned into text or dropped,
// looks still to be made, W warnings, I information, and the prompt budget measured on the compiler's IR.
export function buildReportV11({ film, sceneResults, state, pending }) {
  const out = [`# REPORT — ${film.title} (Continuity V1.1)`, '', `Generated ${state.updated}. Prompts only: nothing was rendered, no API was called.`, ''];
  out.push('## Segments', '', '| Segment | Beats | Duration | Shots | Chars | Continuity | G3 data | Render | Status |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of sceneResults) for (const s of r.segs) {
    const p = r.plans.find((x) => x.seg.segment === s.segment);
    const st = state.segments.find((x) => x.segment === s.segment);
    const ir = p?.ir;
    out.push(`| ${s.segment} | ${s.beats[0]}–${s.beats[1]} | ${s.duration_s} s | ${p ? p.plan.shots.length : '—'} | ${ir ? ir.chars : '—'} | ${ir ? `${ir.continuity_chars} (${((ir.continuity_chars / ir.chars) * 100).toFixed(1)} %)` : '—'} | ${st.g3_ready ? 'yes' : 'no'} | ${st.render_ready ? 'READY' : 'blocked'} | ${st.status} |`);
  }
  out.push('', '"G3 data" = prompt and IR compiled with no blocking finding (enough to check on paper). "Render" READY only when no blocker is left (boards present, decisions taken, export current).', '');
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
    out.push('### Warnings (W, do not block) and information (I)', '');
    for (const p of r.plans) for (const w of p.lint.warnings) out.push(`- ${p.seg.segment} [${w.rule}] ${w.where}: ${String(w.msg).split('\n')[0]}`);
    for (const p of r.plans) for (const w of p.lint.info) out.push(`- ${p.seg.segment} [${w.rule}] ${w.where}: ${String(w.msg).split('\n')[0]}`);
    if (r.warnings.length) out.push(...r.warnings.map((w) => `- contract [${w.rule}] ${w.where}: ${w.msg}`));
    out.push('', '### Knowledge cards per segment', '', ...r.plans.map((p) => `- ${p.seg.segment}: loaded ${p.klog.loaded.join(', ')}`), '');
  }
  if (pending.owed.length || pending.errors.length) out.push('## Not finished', '', 'See PENDING.md.', '');
  out.push('## Export', '', ...film.export.platforms.map((p) => `- \`export/${p}/\` — one folder per segment: prompt.txt, refs/ (upload in slot order), renderspec.json (renderspec/2, image sha256), QC-REVIEW.md; plus FINAL_VIDEO_PROMPTS.txt. A folder with NOT-CURRENT.md must not be rendered.`), '');
  return out.join('\n') + '\n';
}
