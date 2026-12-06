import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, L10n, User } from '../data/types';
import { useDB } from '../data/store';
import { setActingAdmin } from '../data/api';
import { t as translate, type TKey } from './i18n';
import { pick } from './format';

interface Session {
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  setDark: (d: boolean) => void;
  user: User | null;
  login: (id: string) => void;
  logout: () => void;
  /** For patients managing family members: whose record is being viewed. */
  subjectId: string | null;
  setSubjectId: (id: string | null) => void;
  /** Set while an admin is acting as another user. */
  admin: User | null;
  actAs: (id: string) => void;
  stopActing: () => void;
}

const Ctx = createContext<Session | null>(null);

// Language and theme are remembered across visits; the logged-in user is per tab (sessionStorage),
// so one tab can be a patient and another the clinic staff.
export function SessionProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('dn-lang') as Lang) || 'fa');
  const [dark, setDarkState] = useState(() => localStorage.getItem('dn-dark') === '1');
  const [userId, setUserId] = useState<string | null>(() => sessionStorage.getItem('dn-user'));
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(() => sessionStorage.getItem('dn-admin'));
  const user = useDB((db) => db.users.find((u) => u.id === userId) ?? null);
  const admin = useDB((db) => (adminId ? db.users.find((u) => u.id === adminId && u.role === 'admin') ?? null : null));
  useEffect(() => { setActingAdmin(admin?.id ?? null); }, [admin]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = lang === 'fa' ? 'پرتال بیماران · کلینیک دندانپزشکی دریای نور' : 'Patient Portal · Daryaye Noor Dental Clinic';
  }, [lang]);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);

  const setLang = useCallback((l: Lang) => { localStorage.setItem('dn-lang', l); setLangState(l); }, []);
  const setDark = useCallback((d: boolean) => { localStorage.setItem('dn-dark', d ? '1' : '0'); setDarkState(d); }, []);
  const login = useCallback((id: string) => { sessionStorage.setItem('dn-user', id); setUserId(id); setSubjectId(null); }, []);
  const logout = useCallback(() => {
    sessionStorage.removeItem('dn-user'); sessionStorage.removeItem('dn-admin');
    setUserId(null); setAdminId(null); setSubjectId(null);
  }, []);
  const actAs = useCallback((id: string) => {
    if (!userId) return;
    const original = adminId ?? userId;
    sessionStorage.setItem('dn-admin', original); setAdminId(original);
    sessionStorage.setItem('dn-user', id); setUserId(id); setSubjectId(null);
  }, [userId, adminId]);
  const stopActing = useCallback(() => {
    if (!adminId) return;
    sessionStorage.setItem('dn-user', adminId); setUserId(adminId);
    sessionStorage.removeItem('dn-admin'); setAdminId(null); setSubjectId(null);
  }, [adminId]);

  const value = useMemo(() => ({ lang, setLang, dark, setDark, user, login, logout, subjectId, setSubjectId, admin, actAs, stopActing }),
    [lang, setLang, dark, setDark, user, login, logout, subjectId, admin, actAs, stopActing]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('SessionProvider missing');
  return s;
}

/** Translation helpers bound to the current language. */
export function useT() {
  const { lang } = useSession();
  return useMemo(() => ({
    lang,
    t: (k: TKey, v?: Record<string, string | number>) => translate(lang, k, v),
    L: (l?: L10n) => pick(l, lang),
  }), [lang]);
}

/** The patient whose data the current patient-side page shows (self, or a family member). */
export function usePatientId() {
  const { user, subjectId } = useSession();
  return subjectId ?? user?.id ?? '';
}
