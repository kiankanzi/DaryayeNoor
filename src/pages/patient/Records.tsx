import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ScanLine, FileText, Upload, Link2, Download, ZoomIn, ZoomOut, RotateCcw, Printer, Pill, FileSignature, FlaskConical, Receipt, File, PenLine } from 'lucide-react';
import { useDB } from '../../data/store';
import { addDocument, addXrayLink } from '../../data/api';
import { XrayLinkCard, XrayLinkModal } from '../../components/XrayLink';
import { usePatientId, useT } from '../../lib/session';
import { Badge, Button, Card, Empty, Modal, PageHeader, Tabs, Toggle, cx, toast } from '../../components/ui';
import { XRay } from '../../components/teeth/XRay';
import { DocStage, MarksOverlay } from '../../components/AnnotatedDoc';
import { download, fmtDate, toDigits } from '../../lib/format';
import { docKindLabel } from '../../lib/i18n';
import type { DocItem, DocMark, ToothRecord } from '../../data/types';

export function Records({ patientId: forced, staffView }: { patientId?: string; staffView?: boolean }) {
  const self = usePatientId();
  const pid = forced ?? self;
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const [params] = useSearchParams();
  const toothFilter = params.get('tooth') ? Number(params.get('tooth')) : null;
  const [tab, setTab] = useState<'xray' | 'docs'>('xray');
  const [open, setOpen] = useState<DocItem | null>(null);
  const docs = db.documents.filter((d) => d.patientId === pid).sort((a, b) => b.date.localeCompare(a.date));
  // Links to X-rays held by other practices sit with the X-rays.
  const xrays = docs.filter((d) => d.kind.startsWith('xray') || d.kind === 'link');
  const others = docs.filter((d) => !d.kind.startsWith('xray') && d.kind !== 'link');
  const [linking, setLinking] = useState(false);
  const saveLink = (v: { url: string; source?: string; takenOn?: string }) => {
    if (addXrayLink({ patientId: pid, ...v, by: staffView ? 'staff' : 'patient' })) { toast(t('linkAdded')); setTab('xray'); }
  };
  const formsAsDocs = db.forms.filter((f) => f.patientId === pid);
  const records = db.toothRecords.filter((r) => r.patientId === pid);
  const dentition = db.patients.find((p) => p.id === pid)?.dentition ?? 'adult';
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = (f: File) => {
    if (f.size > 1_000_000) { toast(t('tooLarge'), 'warn'); return; }
    const r = new FileReader();
    r.onload = () => {
      addDocument({ patientId: pid, kind: 'upload', title: { fa: f.name, en: f.name }, date: new Date().toISOString(), dataUrl: String(r.result), mime: f.type, uploadedBy: staffView ? 'staff' : 'patient' });
      toast(t('saved')); setTab('docs');
    };
    r.readAsDataURL(f);
  };

  return (
    <div>
      {!staffView && <PageHeader title={t('recordsTitle')} icon={<ScanLine size={22} />}
        action={<span className="flex flex-wrap gap-2"><Button variant="secondary" icon={<Link2 size={16} />} onClick={() => setLinking(true)}>{t('addXrayLink')}</Button><Button icon={<Upload size={16} />} onClick={() => fileRef.current?.click()}>{t('uploadDoc')}</Button></span>} />}
      <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'xray', label: t('xrays'), count: xrays.length }, { value: 'docs', label: t('documents'), count: others.length + formsAsDocs.length }]} />
        {staffView && <span className="flex gap-2"><Button size="sm" variant="secondary" icon={<Link2 size={14} />} onClick={() => setLinking(true)}>{t('addXrayLink')}</Button><Button size="sm" variant="soft" icon={<Upload size={14} />} onClick={() => fileRef.current?.click()}>{t('uploadDoc')}</Button></span>}
        {toothFilter && <Badge tone="brand">{t('tooth')} {toDigits(toothFilter, lang)}</Badge>}
      </div>

      {tab === 'xray' ? (
        xrays.length === 0 ? <Card><Empty /></Card> : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {xrays.map((x) => {
              if (x.kind === 'link') return <XrayLinkCard key={x.id} doc={x} />;
              const hl = toothFilter && x.teeth?.includes(toothFilter);
              return (
                <button key={x.id} onClick={() => setOpen(x)} className={cx('text-start rounded-3xl overflow-hidden bg-white dark:bg-ink-900 ring-1 shadow-soft hover:-translate-y-0.5 transition', hl ? 'ring-2 ring-brand-500' : 'ring-ink-100 dark:ring-ink-800')}>
                  <div className="aspect-[16/9] bg-black"><XRay kind={x.kind} records={records} asOf={x.date} teeth={x.teeth} dentition={dentition} /></div>
                  <div className="p-4">
                    <div className="flex items-center gap-2"><Badge tone="slate">{docKindLabel(x.kind, lang)}</Badge>{x.teeth && <span className="text-xs text-ink-500">{x.teeth.map((n) => toDigits(n, lang)).join('، ')}</span>}{db.marks.some((m) => m.docId === x.id) && <Badge tone="brand" className="ms-auto"><PenLine size={11} /></Badge>}</div>
                    <p className="font-medium text-sm mt-2">{L(x.title)}</p>
                    <p className="text-xs text-ink-500 mt-0.5">{fmtDate(x.date, lang)} · {L(db.users.find((u) => u.id === x.dentistId)?.name)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <Card className="divide-y divide-ink-100 dark:divide-ink-800">
          {others.length + formsAsDocs.length === 0 && <Empty />}
          {others.map((d) => (
            <button key={d.id} onClick={() => setOpen(d)} className="w-full flex items-center gap-4 p-4 text-start hover:bg-ink-50/60 dark:hover:bg-ink-800/40">
              <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600"><DocIcon kind={d.kind} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-medium text-sm truncate">{L(d.title)}</span>
                <span className="block text-xs text-ink-500">{fmtDate(d.date, lang)}{d.dentistId ? ` · ${L(db.users.find((u) => u.id === d.dentistId)?.name)}` : ''}</span>
              </span>
              {db.marks.some((m) => m.docId === d.id) && <PenLine size={14} className="text-brand-500" />}
              <Badge>{docKindLabel(d.kind, lang)}</Badge>
            </button>
          ))}
          {formsAsDocs.map((f) => (
            <div key={f.id} className="flex items-center gap-4 p-4">
              <span className="grid place-items-center h-11 w-11 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600"><FileSignature size={18} /></span>
              <span className="flex-1 min-w-0"><span className="block font-medium text-sm">{L(f.title)}</span><span className="block text-xs text-ink-500">{fmtDate(f.at, lang)}</span></span>
              <Badge tone="green">{t('submitted')}</Badge>
            </div>
          ))}
        </Card>
      )}

      {linking && <XrayLinkModal onAdd={saveLink} onClose={() => setLinking(false)} />}
      {open && (open.kind.startsWith('xray')
        ? <XRayViewer doc={open} onClose={() => setOpen(null)} records={records} dentition={dentition} />
        : <DocViewer doc={open} onClose={() => setOpen(null)} />)}
    </div>
  );
}

function DocIcon({ kind }: { kind: DocItem['kind'] }) {
  const s = 18;
  if (kind === 'prescription') return <Pill size={s} />;
  if (kind === 'consent' || kind === 'form') return <FileSignature size={s} />;
  if (kind === 'lab') return <FlaskConical size={s} />;
  if (kind === 'invoice') return <Receipt size={s} />;
  if (kind === 'upload') return <File size={s} />;
  return <FileText size={s} />;
}

function XRayViewer({ doc, onClose, records, dentition }: { doc: DocItem; onClose: () => void; records: ToothRecord[]; dentition: 'adult' | 'primary' }) {
  const { t, L, lang } = useT();
  const [zoom, setZoom] = useState(1);
  const [b, setB] = useState(100);
  const [c, setC] = useState(100);
  const [inv, setInv] = useState(false);
  const marks = useDB((d) => d.marks.filter((m) => m.docId === doc.id));
  const [showMarks, setShowMarks] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const filter = `brightness(${b}%) contrast(${c}%)${inv ? ' invert(1)' : ''}`;
  return (
    <Modal open onClose={onClose} title={L(doc.title)} wide="xl">
      <div className="grid lg:grid-cols-[1fr_220px] gap-5">
        <div ref={wrap} className="rounded-3xl overflow-auto bg-black aspect-[16/9]" onWheel={(e) => { if (e.ctrlKey) { e.preventDefault(); setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY / 400))); } }}>
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', width: '100%', height: '100%', transition: 'transform .15s' }}>
            <div className="relative w-full h-full">
              <XRay kind={doc.kind} records={records} asOf={doc.date} teeth={doc.teeth} dentition={dentition} filter={filter} />
              {showMarks && <MarksOverlay marks={marks} />}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-ink-500 mb-1">{t('zoom')}</p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.max(1, z - 0.25))}><ZoomOut size={14} /></Button>
              <span className="text-sm tabular-nums w-12 text-center">{toDigits(Math.round(zoom * 100), lang)}{lang === 'fa' ? '٪' : '%'}</span>
              <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.min(4, z + 0.25))}><ZoomIn size={14} /></Button>
            </div>
          </div>
          <label className="block"><span className="text-xs text-ink-500">{t('brightness')}</span><input type="range" min={50} max={180} value={b} onChange={(e) => setB(+e.target.value)} className="w-full accent-brand-600" /></label>
          <label className="block"><span className="text-xs text-ink-500">{t('contrast')}</span><input type="range" min={50} max={220} value={c} onChange={(e) => setC(+e.target.value)} className="w-full accent-brand-600" /></label>
          <Toggle checked={inv} onChange={setInv} label={t('invert')} />
          {marks.length > 0 && <MarksNote marks={marks} show={showMarks} setShow={setShowMarks} />}
          <div className="flex gap-2 pt-2">
            <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => { setZoom(1); setB(100); setC(100); setInv(false); }}>{t('resetView')}</Button>
            <Button size="sm" variant="soft" icon={<Download size={14} />} onClick={() => {
              const svg = wrap.current?.querySelector('svg');
              if (svg) download(`${doc.id}.svg`, new XMLSerializer().serializeToString(svg), 'image/svg+xml');
            }}>{t('download')}</Button>
          </div>
          <p className="text-[11px] text-ink-400 leading-relaxed">{fmtDate(doc.date, lang)}<br />{t('sampleImage')}</p>
        </div>
      </div>
    </Modal>
  );
}

function DocViewer({ doc, onClose }: { doc: DocItem; onClose: () => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const dentist = db.users.find((u) => u.id === doc.dentistId);
  const isImage = doc.mime?.startsWith('image/') && doc.kind === 'upload';
  const marks = db.marks.filter((m) => m.docId === doc.id);
  const [showMarks, setShowMarks] = useState(true);
  const html = `<!doctype html><html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><title>${L(doc.title)}</title><body style="font-family:Vazirmatn,Tahoma,sans-serif;max-width:720px;margin:40px auto;line-height:1.9"><h2>${L(db.settings.clinicName)}</h2><p>${L(db.settings.address)}</p><hr><h3>${L(doc.title)}</h3><p>${fmtDate(doc.date, lang)} — ${L(dentist?.name)}</p><pre style="font-family:inherit;white-space:pre-wrap">${L(doc.body)}</pre></body></html>`;
  return (
    <Modal open onClose={onClose} title={L(doc.title)} wide
      footer={<>
        <Button variant="secondary" icon={<Printer size={14} />} onClick={() => { const w = window.open('', '_blank'); w?.document.write(html); w?.document.close(); w?.print(); }}>{t('print')}</Button>
        <Button icon={<Download size={14} />} onClick={() => doc.dataUrl && doc.kind === 'upload' ? (() => { const a = document.createElement('a'); a.href = doc.dataUrl!; a.download = L(doc.title); a.click(); })() : download(`${doc.id}.html`, html, 'text/html')}>{t('download')}</Button>
      </>}>
      {marks.length > 0 && (
        <div className="mb-5 space-y-3">
          <MarksNote marks={marks} show={showMarks} setShow={setShowMarks} />
          {showMarks && <DocStage doc={doc} marks={marks} />}
        </div>
      )}
      {marks.length > 0 && showMarks ? null : isImage ? <img src={doc.dataUrl} alt="" className="rounded-2xl max-h-[60vh] mx-auto" /> : doc.kind === 'upload' ? (
        <p className="text-sm text-ink-500">{L(doc.title)}</p>
      ) : (
        <div className="rounded-3xl ring-1 ring-ink-100 dark:ring-ink-800 p-6 bg-white dark:bg-ink-950">
          <div className="flex items-center gap-3 pb-4 border-b border-ink-100 dark:border-ink-800">
            <img src="./brand/logo.svg" className="h-10 w-10 rounded-xl" alt="" />
            <div><p className="font-bold">{L(db.settings.clinicName)}</p><p className="text-[11px] text-ink-500">{L(db.settings.address)}</p></div>
          </div>
          <div className="flex justify-between text-xs text-ink-500 mt-4"><span>{docKindLabel(doc.kind, lang)}</span><span>{fmtDate(doc.date, lang)}</span></div>
          <p className="whitespace-pre-wrap leading-8 text-sm mt-4">{L(doc.body)}</p>
          {doc.dataUrl && doc.kind === 'consent' && <img src={doc.dataUrl} alt="signature" className="h-20 mt-4 bg-white rounded-xl" />}
          {dentist && <p className="text-sm mt-6 text-end">{L(dentist.name)}</p>}
        </div>
      )}
    </Modal>
  );
}

function MarksNote({ marks, show, setShow }: { marks: DocMark[]; show: boolean; setShow: (v: boolean) => void }) {
  const { t, L, lang } = useT();
  const db = useDB((d) => d);
  const last = marks[marks.length - 1];
  const by = db.users.find((u) => u.id === last.byUserId);
  return (
    <div className="rounded-2xl bg-brand-50 dark:bg-brand-900/30 p-3 text-xs space-y-2">
      <p className="flex items-center gap-1.5 font-medium text-brand-700 dark:text-brand-200"><PenLine size={13} />{t('marksFromVisit')}</p>
      <p className="text-ink-500">{L(by?.name)} · {fmtDate(last.at, lang)}</p>
      <Toggle checked={show} onChange={setShow} label={t('showMarks')} />
    </div>
  );
}
