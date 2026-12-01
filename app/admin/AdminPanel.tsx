"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Role = "eleve" | "enseignant" | "parent" | "admin";
type Acc = { id: string; name: string; role: Role; classId?: string; classLabel?: string; childId?: string; active: boolean; hasOwnPassword: boolean; passwordChangedAt?: string };
type Cls = { id: string; label: string; level: "primaire" | "co"; teacherId: string };

const ROLE: Record<Role, string> = { eleve: "Élève", enseignant: "Enseignant·e", parent: "Parent", admin: "Administrateur" };

/** Mêmes règles que le serveur (lib/passwords.ts), pour guider pendant la saisie. */
function rules(pwd: string, id: string) {
  return [
    { ok: pwd.length >= 12, t: "12 caractères minimum" },
    { ok: /[A-Z]/.test(pwd) && /[a-z]/.test(pwd), t: "majuscule et minuscule" },
    { ok: /[0-9]/.test(pwd), t: "un chiffre" },
    { ok: /[^A-Za-z0-9]/.test(pwd), t: "un caractère spécial" },
    { ok: !id || !pwd.toLowerCase().includes(id.toLowerCase()), t: "sans l'identifiant" },
  ];
}

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error((await res.text()) || "Erreur");
  return res.json();
}

function PasswordField({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
        <input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Mot de passe" autoComplete="new-password" />
        <button type="button" className="btn ghost sm" onClick={() => setShow(!show)}>{show ? "Masquer" : "Afficher"}</button>
      </div>
      {value && (
        <ul className="pw-rules">
          {rules(value, id).map((r) => <li key={r.t} className={r.ok ? "ok-rule" : "ko-rule"}>{r.ok ? "✓" : "✗"} {r.t}</li>)}
        </ul>
      )}
    </div>
  );
}

function ShownPassword({ id, password, onClose }: { id: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="ok stack" role="status" style={{ gap: 8 }}>
      <strong>Identifiants à transmettre</strong>
      <div className="creds">
        <span>Identifiant : <code>{id}</code></span>
        <span>Mot de passe : <code>{password}</code></span>
      </div>
      <p className="small">Ce mot de passe ne sera plus affiché. Notez-le ou transmettez-le maintenant.</p>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn sm" onClick={async () => { await navigator.clipboard.writeText(`Identifiant : ${id}\nMot de passe : ${password}`); setCopied(true); }}>
          {copied ? "Copié ✓" : "Copier"}
        </button>
        <button type="button" className="btn ghost sm" onClick={onClose}>J'ai noté</button>
      </div>
    </div>
  );
}

export default function AdminPanel({ meId }: { meId: string }) {
  const [tab, setTab] = useState<"comptes" | "ajouter" | "classes">("comptes");
  const [accounts, setAccounts] = useState<Acc[]>([]);
  const [classes, setClasses] = useState<Cls[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const d = await api("/api/admin/comptes", "GET");
      setAccounts(d.accounts);
      setClasses(d.classes);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const students = accounts.filter((a) => a.role === "eleve");
  const teachers = accounts.filter((a) => a.role === "enseignant");

  return (
    <div className="stack">
      <div className="row" role="tablist" style={{ gap: 8 }}>
        {(["comptes", "ajouter", "classes"] as const).map((t) => (
          <button key={t} type="button" role="tab" className="pill" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "comptes" ? `Comptes (${accounts.length})` : t === "ajouter" ? "Ajouter un compte" : `Classes (${classes.length})`}
          </button>
        ))}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {loading ? <p className="muted">Chargement…</p> : tab === "comptes" ? (
        <Accounts accounts={accounts} classes={classes} students={students} meId={meId} onChange={reload} />
      ) : tab === "ajouter" ? (
        <AddAccount classes={classes} students={students} onDone={reload} />
      ) : (
        <Classes classes={classes} accounts={accounts} teachers={teachers} onChange={reload} />
      )}
    </div>
  );
}

function Attachment({ role, classes, students, classId, childId, setClassId, setChildId }: {
  role: Role; classes: Cls[]; students: Acc[]; classId: string; childId: string; setClassId: (v: string) => void; setChildId: (v: string) => void;
}) {
  if (role === "eleve" || role === "enseignant")
    return (
      <div className="field">
        <label>{role === "eleve" ? "Classe" : "Classe (titulaire)"}</label>
        <select value={classId} onChange={(e) => setClassId(e.target.value)}>
          {role === "enseignant" && <option value="">Aucune classe</option>}
          {role === "eleve" && !classId && <option value="">Choisir…</option>}
          {classes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
    );
  if (role === "parent")
    return (
      <div className="field">
        <label>Enfant</label>
        <select value={childId} onChange={(e) => setChildId(e.target.value)}>
          {!childId && <option value="">Choisir l'élève…</option>}
          {students.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.classLabel}</option>)}
        </select>
      </div>
    );
  return null;
}

function AddAccount({ classes, students, onDone }: { classes: Cls[]; students: Acc[]; onDone: () => void }) {
  const [role, setRole] = useState<Role>("eleve");
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [childId, setChildId] = useState("");
  const [manual, setManual] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ id: string; password: string; name: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api("/api/admin/comptes", "POST", {
        role, name, id: id || undefined, classId: role === "parent" ? undefined : classId, childId, titulaire: role === "enseignant" && !!classId,
        password: manual ? password : undefined,
      });
      setCreated({ id: d.account.id, password: d.password, name: d.account.name });
      setName(""); setId(""); setPassword("");
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="reader">
      <form className="card stack" style={{ flex: "1 1 380px" }} onSubmit={submit}>
        <h2 style={{ fontSize: 21 }}>Nouveau compte</h2>
        <div className="row" style={{ gap: 8 }}>
          {(["eleve", "enseignant", "parent", "admin"] as Role[]).map((r) => (
            <button key={r} type="button" className="pill" aria-pressed={role === r} onClick={() => setRole(r)}>{ROLE[r]}</button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="nom">Prénom et nom</label>
          <input id="nom" type="text" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </div>
        <div className="field">
          <label htmlFor="ident">Identifiant (facultatif)</label>
          <input id="ident" type="text" value={id} onChange={(e) => setId(e.target.value.toLowerCase())} placeholder="créé automatiquement : prenom.nom" />
        </div>
        <Attachment role={role} classes={classes} students={students} classId={classId} childId={childId} setClassId={setClassId} setChildId={setChildId} />
        <div className="field">
          <span style={{ fontWeight: 600, fontSize: 15 }}>Mot de passe</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={!manual} onClick={() => setManual(false)}>Générer automatiquement</button>
            <button type="button" className="pill" aria-pressed={manual} onClick={() => setManual(true)}>Le choisir</button>
          </div>
          {manual && <PasswordField value={password} onChange={setPassword} id={id} />}
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy || (manual && rules(password, id).some((r) => !r.ok))}>{busy ? "Création…" : "Créer le compte"}</button>
      </form>
      <div className="stack" style={{ flex: "1 1 320px" }}>
        {created && <ShownPassword id={created.id} password={created.password} onClose={() => setCreated(null)} />}
        <div className="card stack">
          <h3 style={{ fontSize: 18 }}>Règles des mots de passe</h3>
          <p className="small muted">12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial, sans l'identifiant. Les mots de passe sont enregistrés chiffrés (scrypt) : personne ne peut les relire, même l'administration.</p>
        </div>
      </div>
    </div>
  );
}

function Accounts({ accounts, classes, students, meId, onChange }: { accounts: Acc[]; classes: Cls[]; students: Acc[]; meId: string; onChange: () => void }) {
  const [filter, setFilter] = useState<Role | "tous">("tous");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Acc | null>(null);
  const shown = useMemo(
    () => accounts
      .filter((a) => filter === "tous" || a.role === filter)
      .filter((a) => !q || `${a.name} ${a.id} ${a.classLabel ?? ""}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name, "fr")),
    [accounts, filter, q],
  );
  const nameOf = (id?: string) => accounts.find((a) => a.id === id)?.name ?? id;
  return (
    <section className="card stack">
      <div className="row between">
        <div className="row" style={{ gap: 8 }}>
          {(["tous", "eleve", "enseignant", "parent", "admin"] as const).map((r) => (
            <button key={r} type="button" className="pill" aria-pressed={filter === r} onClick={() => setFilter(r)}>{r === "tous" ? "Tous" : ROLE[r]}</button>
          ))}
        </div>
        <input type="search" placeholder="Rechercher un nom, un identifiant…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} aria-label="Rechercher" />
      </div>
      <div className="scroll-x">
        <table className="data" style={{ minWidth: 720 }}>
          <thead><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th>Rattachement</th><th>Accès</th><th>Mot de passe</th><th></th></tr></thead>
          <tbody>
            {shown.map((a) => (
              <tr key={a.id} style={a.active ? undefined : { opacity: 0.6 }}>
                <td><strong>{a.name}</strong></td>
                <td><code>{a.id}</code></td>
                <td>{ROLE[a.role]}</td>
                <td>{a.role === "parent" ? `Parent de ${nameOf(a.childId)}` : a.classLabel ?? "—"}</td>
                <td><span className="badge" style={a.active ? { background: "var(--ok-bg)", color: "var(--ok-ink)" } : { background: "#fee2e2", color: "#991b1b" }}>{a.active ? "Actif" : "Désactivé"}</span></td>
                <td className="small muted">{a.hasOwnPassword ? `Personnel${a.passwordChangedAt ? ` · ${new Date(a.passwordChangedAt).toLocaleDateString("fr-CH")}` : ""}` : "Démo"}</td>
                <td><button type="button" className="btn ghost sm" onClick={() => setEditing(a)}>Modifier</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <EditAccount acc={editing} classes={classes} students={students} isMe={editing.id === meId} onClose={() => setEditing(null)} onSaved={onChange} />}
    </section>
  );
}

function EditAccount({ acc, classes, students, isMe, onClose, onSaved }: { acc: Acc; classes: Cls[]; students: Acc[]; isMe: boolean; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(acc.name);
  const [role, setRole] = useState<Role>(acc.role);
  const [classId, setClassId] = useState(acc.classId ?? (acc.role === "eleve" ? classes[0]?.id ?? "" : ""));
  const [childId, setChildId] = useState(acc.childId ?? "");
  const [active, setActive] = useState(acc.active);
  const [pwMode, setPwMode] = useState<"garder" | "generer" | "choisir">("garder");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<string | null>(null);

  async function save() {
    setError("");
    setBusy(true);
    try {
      const d = await api("/api/admin/comptes", "PATCH", {
        id: acc.id, name, role, active,
        classId: role === "eleve" || role === "enseignant" ? classId : undefined,
        childId: role === "parent" ? childId : undefined,
        generatePassword: pwMode === "generer",
        password: pwMode === "choisir" ? password : undefined,
      });
      onSaved();
      if (d.password) setShown(d.password);
      else onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal stack" role="dialog" aria-modal="true" aria-label={`Modifier ${acc.name}`} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2 style={{ fontSize: 21 }}>Modifier · <code>{acc.id}</code></h2>
          <button type="button" className="btn ghost sm" onClick={onClose}>Fermer</button>
        </div>
        {shown ? (
          <ShownPassword id={acc.id} password={shown} onClose={onClose} />
        ) : (
          <>
            <div className="field"><label>Prénom et nom</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field">
              <span style={{ fontWeight: 600, fontSize: 15 }}>Rôle (droits d'accès)</span>
              <div className="row" style={{ gap: 6 }}>
                {(["eleve", "enseignant", "parent", "admin"] as Role[]).map((r) => (
                  <button key={r} type="button" className="pill" aria-pressed={role === r} disabled={isMe && r !== "admin"} onClick={() => setRole(r)}>{ROLE[r]}</button>
                ))}
              </div>
            </div>
            <Attachment role={role} classes={classes} students={students.filter((s) => s.id !== acc.id)} classId={classId} childId={childId} setClassId={setClassId} setChildId={setChildId} />
            <div className="field">
              <span style={{ fontWeight: 600, fontSize: 15 }}>Accès à Memora</span>
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="pill" aria-pressed={active} onClick={() => setActive(true)}>Actif</button>
                <button type="button" className="pill" aria-pressed={!active} disabled={isMe} onClick={() => setActive(false)}>Désactivé</button>
              </div>
              {!active && <p className="small muted">Le compte ne peut plus se connecter ; une session ouverte est coupée.</p>}
            </div>
            <div className="field">
              <span style={{ fontWeight: 600, fontSize: 15 }}>Mot de passe</span>
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="pill" aria-pressed={pwMode === "garder"} onClick={() => setPwMode("garder")}>Ne pas changer</button>
                <button type="button" className="pill" aria-pressed={pwMode === "generer"} onClick={() => setPwMode("generer")}>Générer un nouveau</button>
                <button type="button" className="pill" aria-pressed={pwMode === "choisir"} onClick={() => setPwMode("choisir")}>Le choisir</button>
              </div>
              {pwMode === "choisir" && <PasswordField value={password} onChange={setPassword} id={acc.id} />}
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            <button type="button" className="btn" onClick={save} disabled={busy || (pwMode === "choisir" && rules(password, acc.id).some((r) => !r.ok))}>
              {busy ? "Enregistrement…" : "Enregistrer"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Classes({ classes, accounts, teachers, onChange }: { classes: Cls[]; accounts: Acc[]; teachers: Acc[]; onChange: () => void }) {
  const [label, setLabel] = useState("");
  const [level, setLevel] = useState<"primaire" | "co">("primaire");
  const [teacherId, setTeacherId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/api/admin/classes", "POST", { label, level, teacherId });
      setLabel(""); setTeacherId("");
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="reader">
      <section className="card stack" style={{ flex: "2 1 420px" }}>
        <h2 style={{ fontSize: 21 }}>Classes</h2>
        <table className="data">
          <thead><tr><th>Classe</th><th>Niveau</th><th>Titulaire</th><th>Élèves</th></tr></thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.label}</strong></td>
                <td>{c.level === "primaire" ? "Primaire" : "CO"}</td>
                <td>{accounts.find((a) => a.id === c.teacherId)?.name ?? "—"}</td>
                <td>{accounts.filter((a) => a.role === "eleve" && a.classId === c.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <form className="card stack" style={{ flex: "1 1 300px" }} onSubmit={create}>
        <h2 style={{ fontSize: 21 }}>Nouvelle classe</h2>
        <div className="field"><label htmlFor="cl">Nom</label><input id="cl" type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="ex. 7P · M. Keller" required /></div>
        <div className="field">
          <span style={{ fontWeight: 600, fontSize: 15 }}>Niveau</span>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="pill" aria-pressed={level === "primaire"} onClick={() => setLevel("primaire")}>Primaire</button>
            <button type="button" className="pill" aria-pressed={level === "co"} onClick={() => setLevel("co")}>Cycle d'orientation</button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="tit">Titulaire</label>
          <select id="tit" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
            <option value="">Plus tard</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Création…" : "Créer la classe"}</button>
      </form>
    </div>
  );
}
