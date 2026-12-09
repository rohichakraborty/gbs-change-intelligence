// "Rationale" tab shared by every matrix page: one row per matrix cell with the
// outcome, why (each reason linked to the change that produced it) and links back
// to the Change Library / Change Register where the source can be edited.
import { useMemo, useState, type ReactNode } from 'react';
import { BookOpen, ExternalLink, Search, Settings2 } from 'lucide-react';
import { useApp } from '../store/store';
import type { EngagementState } from '../domain/types';
import { derive } from '../engine/derive';
import { relationLabel } from '../engine/templateImpact';
import { roleName } from '../engine/communicator';
import { milestoneLabel } from '../engine/matrixText';
import { REASON_LABELS } from '../domain/library';
import { Badge, Btn, Empty, Section, Select } from './kit';

export type RStatus = 'confirmed' | 'proposed' | 'review' | 'override' | 'conflict' | 'pending' | 'none';
const STATUS: Record<RStatus, { label: string; tone: 'ok' | 'info' | 'warn' | 'crit' | 'muted' | 'ai' }> = {
  confirmed: { label: 'Confirmed', tone: 'ok' }, proposed: { label: 'Rule proposed', tone: 'info' }, review: { label: 'Requires review', tone: 'warn' },
  override: { label: 'Consultant override', tone: 'ok' }, conflict: { label: 'Override conflicts with rules', tone: 'crit' }, pending: { label: 'Recommended — not yet accepted', tone: 'ai' },
  none: { label: 'No relationship', tone: 'muted' },
};

export interface RLine { text: string; label?: string; changeId?: string; changeIds?: string[]; tone?: 'gap' | 'note' }
export interface RRow {
  key: string;
  rowLabel: string;
  colLabel: string;
  outcome: ReactNode;
  status: RStatus;
  lines: RLine[];
  changeIds: string[];
  onOpen: () => void;
}

/** Link to the change's source: library template (details open) or register record. */
export function ChangeLink({ changeId, compact }: { changeId: string; compact?: boolean }) {
  const s = useApp((x) => x.current)!;
  const openChange = useApp((x) => x.openChange);
  const c = s.changes.find((x) => x.id === changeId);
  if (!c) return null;
  const lib = c.source === 'template' && !!c.templateId && !/^(AI|PK)-/.test(c.templateId);
  return (
    <button className={`chg-link ${c.active ? '' : 'inactive'}`} onClick={() => openChange(changeId)}
      title={`${c.code} — ${c.title}\n${lib ? `Open template ${c.templateId} in the Change Library` : 'Open the record in the Change Register'}${c.active ? '' : '\n(removed from scope)'}`}>
      <BookOpen size={11} /><span className="mono">{c.code}</span>{!compact && <span className="t">{c.title}</span>}
    </button>
  );
}

export function RationaleView({ rows, rowHeader, colHeader, intro, groupOptions, statusFilterDefault = 'attention' }: {
  rows: RRow[]; rowHeader: string; colHeader: string; intro: ReactNode;
  groupOptions?: { value: 'row' | 'col'; label: string }[]; statusFilterDefault?: 'all' | 'attention' | 'with_changes';
}) {
  const s = useApp((x) => x.current)!;
  const openChange = useApp((x) => x.openChange);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<string>(statusFilterDefault);
  const [groupBy, setGroupBy] = useState<'row' | 'col'>('row');
  const [limit, setLimit] = useState(150);
  const [changeFilter, setChangeFilter] = useState('');

  const usedChanges = useMemo(() => {
    const ids = new Set(rows.flatMap((r) => r.changeIds));
    return s.changes.filter((c) => ids.has(c.id));
  }, [rows, s.changes]);
  const shown = rows.filter((r) => {
    if (filter === 'attention' && r.status === 'none') return false;
    if (filter === 'with_changes' && !r.changeIds.length) return false;
    if (filter === 'review' && !['review', 'conflict', 'pending'].includes(r.status)) return false;
    if (filter === 'overrides' && !['override', 'conflict'].includes(r.status)) return false;
    if (changeFilter && !r.changeIds.includes(changeFilter)) return false;
    const ql = q.trim().toLowerCase();
    return !ql || `${r.rowLabel} ${r.colLabel} ${r.lines.map((l) => l.text).join(' ')}`.toLowerCase().includes(ql);
  });
  const groups = new Map<string, RRow[]>();
  for (const r of shown) { const k = groupBy === 'row' ? r.rowLabel : r.colLabel; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(r); }
  let n = 0;
  const changeObj = changeFilter ? s.changes.find((c) => c.id === changeFilter) : null;

  return (
    <Section flush title="Rationale" hint={`${shown.length} of ${rows.length} cell(s)`}>
      <div className="small muted" style={{ padding: '10px 14px 0' }}>{intro}</div>
      <div className="mx-toolbar">
        <div className="row" style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 8, color: 'var(--text-2)' }} />
          <input className="input" style={{ paddingLeft: 28, width: 240 }} placeholder="Search rationale…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search rationale" />
        </div>
        <Select value={filter} options={[
          { value: 'attention', label: 'Cells with a relationship' }, { value: 'all', label: 'All cells' }, { value: 'with_changes', label: 'Driven by a change' },
          { value: 'review', label: 'Needs review / pending' }, { value: 'overrides', label: 'Consultant overrides' },
        ]} onChange={setFilter} />
        <Select value={changeFilter} placeholder="All source changes" options={usedChanges.map((c) => ({ value: c.id, label: `${c.code} · ${c.title.slice(0, 60)}` }))} onChange={setChangeFilter} />
        {groupOptions && <Select value={groupBy} options={groupOptions} onChange={(v) => setGroupBy(v as 'row' | 'col')} />}
      </div>
      {changeObj && (
        <div className="banner info small" style={{ margin: '0 14px 10px' }}>
          <div className="grow">Showing cells driven by <strong>{changeObj.code} — {changeObj.title}</strong>. To change what this change does, edit it at its source.</div>
          <Btn size="sm" icon={<ExternalLink size={13} />} onClick={() => openChange(changeObj.id)}>Open in Change Library</Btn>
          {changeObj.source === 'template' && changeObj.templateId && !/^(AI|PK)-/.test(changeObj.templateId) && <Btn size="sm" icon={<Settings2 size={13} />} onClick={() => openChange(changeObj.id, 'maintain')}>Edit template rules</Btn>}
          <Btn size="sm" onClick={() => openChange(changeObj.id, 'register')}>Edit engagement record</Btn>
        </div>
      )}
      {!shown.length ? <Empty title="Nothing to show">Adjust the search or filters.</Empty> : (
        <div className="tbl-wrap rationale">
          <table className="tbl">
            <thead><tr><th style={{ width: 200 }}>{groupBy === 'row' ? colHeader : rowHeader}</th><th style={{ width: 170 }}>Outcome</th><th>Why</th><th style={{ width: 200 }}>Source change(s)</th><th style={{ width: 70 }} /></tr></thead>
            <tbody>
              {[...groups.entries()].map(([g, list]) => {
                if (n >= limit) return null;
                const visible = list.slice(0, Math.max(0, limit - n));
                n += visible.length;
                return [
                  <tr key={`g:${g}`} className="grp-row"><td colSpan={5}>{g} <span className="tiny muted">· {list.length}</span></td></tr>,
                  ...visible.map((r) => (
                    <tr key={r.key}>
                      <td className="small strong">{groupBy === 'row' ? r.colLabel : r.rowLabel}</td>
                      <td><div className="small">{r.outcome}</div><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td>
                      <td>
                        {r.lines.length ? <ul className="clean small rat-lines">{r.lines.map((l, i) => (
                          <li key={i} className={l.tone ?? ''}>{l.label && <strong>{l.label}: </strong>}{l.text}{[...(l.changeId ? [l.changeId] : []), ...(l.changeIds ?? [])].map((id) => <span key={id}> <ChangeLink changeId={id} compact /></span>)}</li>
                        ))}</ul> : <span className="small muted">No change in scope establishes a relationship.</span>}
                      </td>
                      <td><SourceList ids={r.changeIds} /></td>
                      <td><Btn size="sm" variant="ghost" onClick={r.onOpen} title="Open this cell in the inspector to review or override">Open</Btn></td>
                    </tr>
                  )),
                ];
              })}
            </tbody>
          </table>
          {shown.length > limit && <div style={{ padding: 10, textAlign: 'center' }}><Btn size="sm" onClick={() => setLimit(limit + 300)}>Show more ({shown.length - limit} remaining)</Btn></div>}
        </div>
      )}
      <div className="mx-legend"><span><BookOpen size={11} /> Opens the change at its source: library changes open in the Change Library with details (edit template rules from there); custom and AI-generated changes open in the Change Register.</span></div>
    </Section>
  );
}

function SourceList({ ids }: { ids: string[] }) {
  const [all, setAll] = useState(false);
  if (!ids.length) return <span className="tiny muted">—</span>;
  const shown = all ? ids : ids.slice(0, 3);
  return (
    <div className="chg-links">
      {shown.map((id) => <ChangeLink key={id} changeId={id} />)}
      {ids.length > 3 && <button className="btn ghost sm" style={{ padding: '0 4px' }} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `+${ids.length - 3} more`}</button>}
    </div>
  );
}

// ----------------------------- Row builders -----------------------------------

const RANK: Record<string, number> = { direct: 0, indirect: 1, unknown: 2, governance: 3, awareness: 4, none: 5 };

export function impactRationaleRows(s: EngagementState, d: ReturnType<typeof derive>, inspect: (k: { kind: 'impact'; stakeholderId: string; dimensionId: string }) => void): RRow[] {
  const rows: RRow[] = [];
  for (const st of d.selectedStakeholders) for (const dim of d.selectedDims) {
    const k = `${st.id}|${dim.id}`;
    const rec = d.impactRecs.get(k); const e = d.impacts.get(k);
    if (!rec || !e) continue;
    const a = s.assessments[k];
    const lines: RLine[] = [];
    if (a?.decision) lines.push({ label: 'Consultant decision', text: a.decision.rationale || 'No rationale recorded.', tone: 'note' });
    const hits = rec.pairs.filter((p) => p.hit !== 'none').sort((x, y) => RANK[x.hit] - RANK[y.hit]);
    // Same reason from several changes → one line with several change links. The label and the
    // "Source: …" tail are dropped from the text because the label and the change link show them.
    const merged = new Map<string, RLine>();
    for (const p of hits) {
      const label = relationLabel(p.hit);
      const text = p.text.replace(/^[^:]{3,60}:\s*/, (m) => (label.toLowerCase().startsWith(m.slice(0, 12).toLowerCase()) || m.toLowerCase().startsWith(label.slice(0, 12).toLowerCase()) ? '' : m)).replace(/\s*Source:.*$/s, '').trim();
      const key = `${label}|${text}`;
      const ex = merged.get(key);
      if (ex) ex.changeIds!.push(p.changeId); else merged.set(key, { label, text, changeIds: [p.changeId] });
    }
    lines.push(...merged.values());
    for (const g of rec.gaps) lines.push({ label: 'Missing information', text: g, tone: 'gap' });
    if (!hits.length && !a?.decision && rec.classification !== 'not_impacted') for (const r of rec.rationale) lines.push({ text: r });
    const status: RStatus = e.conflict ? 'conflict' : e.source === 'consultant' ? 'override' : e.classification === 'review' || e.status === 'needs_review' ? 'review'
      : e.confirmed ? 'confirmed' : e.classification === 'not_impacted' && !hits.length ? 'none' : 'proposed';
    const outcome = e.classification === 'impacted' ? `✓ Impacted${e.directness ? ` (${e.directness})` : ''}` : e.classification === 'review' ? '? Requires review'
      : e.governanceChangeIds.length ? '× Not impacted · governance' : e.awarenessChangeIds.length ? '× Not impacted · awareness' : '× Not impacted';
    rows.push({ key: k, rowLabel: st.roleName, colLabel: dim.label, outcome, status, lines,
      changeIds: Array.from(new Set([...rec.changeIds, ...rec.governanceChangeIds, ...rec.awarenessChangeIds, ...hits.map((p) => p.changeId)])),
      onOpen: () => inspect({ kind: 'impact', stakeholderId: st.id, dimensionId: dim.id }) });
  }
  return rows;
}

type CommInspect = (i: { kind: 'comm'; commId: string; tab: 'audience' | 'communicator' | 'channel' } | { kind: 'cell'; milestoneId: string; stakeholderId: string }) => void;

export function commRationaleRows(s: EngagementState, d: ReturnType<typeof derive>, aspect: 'audience' | 'communicator' | 'channel', inspect: CommInspect): RRow[] {
  const rows: RRow[] = [];
  const chName = (id: string | null) => (id ? s.channels.find((c) => c.id === id)?.name ?? id : null);
  for (const c of d.activeComms) {
    const lines: RLine[] = [];
    let outcome: ReactNode; let status: RStatus;
    const reviewish = ['proposed', 'needs_review'].includes(c.rec.status);
    if (aspect === 'audience') {
      if (c.rec.origin === 'consultant') lines.push({ label: 'Added by consultant', text: c.rec.manualReason || 'No reason recorded.', tone: 'note' });
      for (const r of c.audienceRec?.reasons ?? []) lines.push({ label: REASON_LABELS[r.kind], text: r.text });
      if (c.upstreamChanged) lines.push({ label: 'Upstream change', text: 'Inputs behind this recommendation changed since it was accepted — review it.', tone: 'gap' });
      outcome = <>✓ Communicated to <span className="muted">· {c.rec.code}</span></>;
      status = c.upstreamChanged ? 'conflict' : c.rec.origin === 'consultant' ? 'override' : reviewish ? 'proposed' : 'confirmed';
    } else if (aspect === 'communicator') {
      if (c.rolesOverridden) lines.push({ label: 'Consultant assignment', text: 'Communicator set by the consultant; the rule recommendation is shown below for comparison.', tone: 'note' });
      for (const r of c.rolesRec.rationale) lines.push({ text: r });
      if (c.rolesRec.authority) lines.push({ label: 'Authority', text: c.rolesRec.authority });
      for (const g of c.rolesRec.gaps) lines.push({ label: 'Gap', text: g, tone: 'gap' });
      outcome = c.roles.primary ? <>{roleName(s, c.roles.primary)}{c.roles.supporting.length ? <span className="muted"> + {c.roles.supporting.map((x) => roleName(s, x)).join(', ')}</span> : null}</> : <span className="cell-text missing">No communicator</span>;
      status = c.rolesConflict ? 'conflict' : c.rolesOverridden ? 'override' : !c.roles.primary || c.rolesRec.needsReview ? 'review' : reviewish ? 'proposed' : 'confirmed';
    } else {
      if (c.channelsOverridden) lines.push({ label: 'Consultant choice', text: 'Channels set by the consultant; the rule recommendation is shown below for comparison.', tone: 'note' });
      for (const r of c.channelRec.rationale) lines.push({ text: r });
      for (const g of c.channelRec.gaps) lines.push({ label: 'Gap', text: g, tone: 'gap' });
      for (const id of c.disabledInUse) lines.push({ label: 'Disabled channel', text: `${chName(id)} is disabled in the channel framework but still used here.`, tone: 'gap' });
      const seq = [c.channels.primary, ...c.channels.secondary, c.channels.reinforcement, c.channels.followUp].filter(Boolean).map((x) => chName(x as string));
      outcome = seq.length ? <>{seq[0]}{seq.length > 1 && <span className="muted"> → {seq.slice(1).join(' → ')}</span>}</> : <span className="cell-text missing">No channel</span>;
      status = c.channelsConflict || c.disabledInUse.length ? 'conflict' : c.channelsOverridden ? 'override' : !c.channels.primary ? 'review' : reviewish ? 'proposed' : 'confirmed';
    }
    rows.push({ key: c.rec.id, rowLabel: milestoneLabel(s, c.milestone), colLabel: c.audience.roleName, outcome, status, lines, changeIds: c.changeIds,
      onOpen: () => inspect({ kind: 'comm', commId: c.rec.id, tab: aspect }) });
  }
  if (aspect === 'audience') {
    for (const sg of d.suggestions.filter((x) => x.kind === 'add')) {
      const ar = d.audienceRecs.get(`${sg.milestoneId}|${sg.stakeholderId}`);
      const m = s.milestones.find((x) => x.id === sg.milestoneId); const st = s.stakeholders.find((x) => x.id === sg.stakeholderId);
      if (!m || !st) continue;
      rows.push({ key: sg.key, rowLabel: milestoneLabel(s, m), colLabel: st.roleName, outcome: '? Recommended audience', status: 'pending',
        lines: (ar?.reasons ?? []).map((r) => ({ label: REASON_LABELS[r.kind], text: r.text })), changeIds: ar?.changeIds ?? [],
        onOpen: () => inspect({ kind: 'cell', milestoneId: sg.milestoneId, stakeholderId: sg.stakeholderId }) });
    }
  }
  return rows;
}
