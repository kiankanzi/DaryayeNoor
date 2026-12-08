import { useState } from 'react';
import { ExternalLink, Link2, Plus } from 'lucide-react';
import { safeUrl } from '../data/api';
import { useT } from '../lib/session';
import { fmtDate } from '../lib/format';
import { docKindLabel } from '../lib/i18n';
import { Button, Field, Input, Modal, cx } from './ui';
import type { DocItem } from '../data/types';

export type LinkInput = { url: string; source?: string; takenOn?: string };

/** The fields for a link to an X-ray taken at another practice. The link must be http(s). */
export function XrayLinkFields({ onAdd, withDate, compact }: { onAdd: (v: LinkInput) => void; withDate?: boolean; compact?: boolean }) {
  const { t } = useT();
  const [url, setUrl] = useState('');
  const [source, setSource] = useState('');
  const [takenOn, setTakenOn] = useState('');
  const bad = url.trim() !== '' && !safeUrl(url);
  const add = () => {
    const ok = safeUrl(url);
    if (!ok) return;
    onAdd({ url: ok, source: source.trim() || undefined, takenOn: takenOn || undefined });
    setUrl(''); setSource(''); setTakenOn('');
  };
  return (
    <div className={cx('space-y-3', compact && 'space-y-2')} data-testid="xray-link-form">
      <Field label={t('linkUrl')} hint={bad ? <span className="text-rose-600">{t('linkInvalid')}</span> : undefined}>
        <Input dir="ltr" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} data-testid="xray-link-url" />
      </Field>
      <div className={cx('grid gap-3', withDate && 'sm:grid-cols-2')}>
        <Field label={t('linkSource')}><Input placeholder={t('linkSourcePh')} value={source} onChange={(e) => setSource(e.target.value)} /></Field>
        {withDate && <Field label={t('linkTaken')}><Input type="date" dir="ltr" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} /></Field>}
      </div>
      <Button size="sm" variant="soft" icon={<Plus size={14} />} disabled={!safeUrl(url)} onClick={add} data-testid="xray-link-add">{t('addLink')}</Button>
    </div>
  );
}

/** A modal around the fields, for the X-rays and documents page. */
export function XrayLinkModal({ onAdd, onClose }: { onAdd: (v: LinkInput) => void; onClose: () => void }) {
  const { t } = useT();
  return (
    <Modal open onClose={onClose} title={t('addXrayLink')}>
      <p className="text-sm text-ink-600 dark:text-ink-300 leading-relaxed mb-4">{t('xrayLinkHint')}</p>
      <XrayLinkFields withDate onAdd={(v) => { onAdd(v); onClose(); }} />
    </Modal>
  );
}

/** Opens an X-ray link in a new tab. The page it opens gets no access to the portal (noopener, noreferrer). */
export function OpenLink({ doc, className, children }: { doc: DocItem; className?: string; children?: React.ReactNode }) {
  const { t } = useT();
  const href = doc.url && safeUrl(doc.url);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} data-testid="open-xray-link">
      {children ?? <><ExternalLink size={14} />{t('openLink')}</>}
    </a>
  );
}

/** A card for an X-ray link, on the X-rays tab. */
export function XrayLinkCard({ doc }: { doc: DocItem }) {
  const { L, lang } = useT();
  const host = doc.url ? new URL(doc.url).host : '';
  return (
    <div className="rounded-3xl overflow-hidden bg-white dark:bg-ink-900 ring-1 ring-ink-100 dark:ring-ink-800 shadow-soft flex flex-col" data-testid="xray-link-card">
      <div className="aspect-[16/9] bg-gradient-to-br from-ink-900 to-brand-950 grid place-items-center text-white/80">
        <div className="text-center px-4">
          <Link2 size={30} className="mx-auto" />
          <p className="text-xs mt-2 font-en truncate max-w-[14rem]" dir="ltr">{host}</p>
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <p className="font-medium text-sm">{L(doc.title)}</p>
        <p className="text-xs text-ink-500 mt-0.5">{fmtDate(doc.date, lang)} · {docKindLabel('link', lang)}</p>
        <OpenLink doc={doc} className="mt-3 self-start inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline" />
      </div>
    </div>
  );
}
