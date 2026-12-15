"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";

/**
 * Suivi de classe interactif (données d'exemple) :
 * - erreurs fréquentes du dernier quiz (vue élèves × questions, détail par question) ;
 * - tableau des élèves cliquable avec une fiche détaillée.
 */

type Question = { q: string; ok: string; theme: string };
// true = juste ; texte = réponse fausse donnée ; null = pas répondu
type Answer = true | string | null;
type Student = {
  n: string;
  p: number;
  d: string;
  h: "Remis" | "À faire" | "En retard";
  answers: Answer[];
  weeks: number[]; // progression des 4 dernières semaines (%)
  minutes: number; // temps de lecture cette semaine
  last: string; // dernière activité
  books: string[]; // livres ouverts récemment
};

const QUIZ = {
  title: "La révolution industrielle",
  page: "Révolution industrielle",
  questions: [
    { q: "Dans quel pays commence la révolution industrielle ?", ok: "Le Royaume-Uni", theme: "Chronologie" },
    { q: "Quelle machine James Watt améliore-t-il ?", ok: "La machine à vapeur", theme: "Inventions" },
    { q: "Quelle source d'énergie fait tourner les nouvelles machines ?", ok: "Le charbon", theme: "Causes et conséquences" },
    { q: "Pourquoi beaucoup de gens quittent-ils les campagnes ?", ok: "Pour travailler dans les usines des villes", theme: "Causes et conséquences" },
    { q: "À quelle époque commence la révolution industrielle ?", ok: "Au XVIIIe siècle", theme: "Chronologie" },
    { q: "Que montre la gravure du document 2 ?", ok: "Des enfants qui travaillent dans une usine", theme: "Lecture de documents" },
    { q: "Que deviennent les villes industrielles ?", ok: "Elles grandissent très vite", theme: "Causes et conséquences" },
    { q: "Quel nouveau moyen de transport apparaît ?", ok: "Le chemin de fer", theme: "Inventions" },
  ] as Question[],
};

const STUDENTS: Student[] = [
  { n: "Noah M.", p: 74, d: "Causes et conséquences", h: "Remis", answers: [true, true, "Le pétrole", true, "Au XXe siècle", true, true, true], weeks: [58, 63, 70, 74], minutes: 85, last: "Hier, 18:20", books: ["La révolution industrielle", "Le cycle de l'eau"] },
  { n: "Elias K.", p: 48, d: "Lecture de documents", h: "À faire", answers: [true, true, "Le pétrole", "Pour aller à l'école en ville", "Au XXe siècle", "Une ferme avec des animaux", true, true], weeks: [52, 50, 45, 48], minutes: 25, last: "Il y a 4 jours", books: ["La révolution industrielle"] },
  { n: "Sofia R.", p: 91, d: "—", h: "Remis", answers: [true, true, true, true, true, true, true, true], weeks: [80, 84, 88, 91], minutes: 140, last: "Aujourd'hui, 08:05", books: ["La révolution industrielle", "Le système solaire", "Les volcans"] },
  { n: "Lina B.", p: 63, d: "Chronologie", h: "En retard", answers: ["La France", true, true, true, "Au XXe siècle", "Une ferme avec des animaux", true, true], weeks: [55, 60, 62, 63], minutes: 50, last: "Avant-hier, 17:40", books: ["La révolution industrielle", "Les dinosaures"] },
  { n: "Tom G.", p: 80, d: "—", h: "Remis", answers: [true, true, true, true, true, true, true, null], weeks: [70, 72, 77, 80], minutes: 95, last: "Hier, 16:10", books: ["La révolution industrielle", "Les abeilles"] },
];

type QStat = { i: number; wrong: { s: Student; a: string }[]; missing: Student[]; common?: { a: string; n: number } };

function questionStats(): QStat[] {
  return QUIZ.questions.map((_, i) => {
    const wrong: QStat["wrong"] = [];
    const missing: Student[] = [];
    for (const s of STUDENTS) {
      const a = s.answers[i];
      if (a === null) missing.push(s);
      else if (a !== true) wrong.push({ s, a });
    }
    const counts = new Map<string, number>();
    for (const w of wrong) counts.set(w.a, (counts.get(w.a) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return { i, wrong, missing, common: top && top[1] >= 2 ? { a: top[0], n: top[1] } : undefined };
  });
}

function themeScores(s: Student) {
  const by = new Map<string, { ok: number; total: number }>();
  QUIZ.questions.forEach((q, i) => {
    const t = by.get(q.theme) ?? { ok: 0, total: 0 };
    t.total++;
    if (s.answers[i] === true) t.ok++;
    by.set(q.theme, t);
  });
  return [...by.entries()].map(([theme, v]) => ({ theme, pct: Math.round((v.ok / v.total) * 100) }));
}

const remediation = (consigne: string) => `/enseignant/creer?livre=${encodeURIComponent(QUIZ.page)}&type=exercices&consigne=${encodeURIComponent(consigne.slice(0, 290))}`;

type Filter = "tous" | "aider" | "devoir";

export default function ClassProgress() {
  const stats = useMemo(questionStats, []);
  const [openQ, setOpenQ] = useState<number | null>(null);
  const [openS, setOpenS] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("tous");
  const [sort, setSort] = useState<"nom" | "prog">("nom");

  const ranked = [...stats].filter((q) => q.wrong.length).sort((a, b) => b.wrong.length - a.wrong.length);
  const worst = ranked[0];
  const list = STUDENTS.filter((s) => (filter === "aider" ? s.p < 65 : filter === "devoir" ? s.h !== "Remis" : true)).sort((a, b) => (sort === "prog" ? a.p - b.p : a.n.localeCompare(b.n)));

  const showStudent = (n: string) => {
    setFilter("tous");
    setOpenS(n);
    setTimeout(() => document.getElementById(`cp-row-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  return (
    <>
      {worst?.common && (
        <button type="button" className="cp-alert" onClick={() => setOpenQ(worst.i)}>
          <span className="cp-alert-ico" aria-hidden="true">!</span>
          <span>
            <strong>À retenir :</strong> {worst.common.n} élèves sur {STUDENTS.length} ont donné la même mauvaise réponse à la question {worst.i + 1} (« {worst.common.a} »). Voir le détail
          </span>
        </button>
      )}

      <section className="card stack">
        <div className="row between">
          <div>
            <h2>Erreurs fréquentes</h2>
            <p className="small muted">Quiz « {QUIZ.title} » · {STUDENTS.length} élèves · cliquez sur une question ou un élève</p>
          </div>
        </div>

        {/* Vue d'ensemble : élèves × questions */}
        <div className="scroll-x">
          <table className="cp-grid">
            <thead>
              <tr>
                <th />
                {QUIZ.questions.map((q, i) => (
                  <th key={i}>
                    <button type="button" className={`cp-qhead${openQ === i ? " on" : ""}`} onClick={() => setOpenQ(openQ === i ? null : i)} title={q.q} aria-pressed={openQ === i}>
                      Q{i + 1}
                    </button>
                  </th>
                ))}
                <th className="cp-score-h">Score</th>
              </tr>
            </thead>
            <tbody>
              {STUDENTS.map((s) => {
                const ok = s.answers.filter((a) => a === true).length;
                return (
                  <tr key={s.n}>
                    <th scope="row">
                      <button type="button" className="cp-name" onClick={() => showStudent(s.n)}>
                        {s.n}
                      </button>
                    </th>
                    {s.answers.map((a, i) => (
                      <td key={i}>
                        <button
                          type="button"
                          className={`cp-cell ${a === true ? "ok" : a === null ? "none" : "ko"}${openQ === i ? " col" : ""}`}
                          onClick={() => setOpenQ(i)}
                          title={a === true ? "Juste" : a === null ? "Pas répondu" : `Faux : « ${a} »`}
                          aria-label={`${s.n}, question ${i + 1} : ${a === true ? "juste" : a === null ? "pas répondu" : "faux"}`}
                        >
                          {a === true ? "✓" : a === null ? "–" : "✗"}
                        </button>
                      </td>
                    ))}
                    <td className="cp-score">
                      {ok}/{QUIZ.questions.length}
                    </td>
                  </tr>
                );
              })}
              <tr className="cp-total">
                <th scope="row">Erreurs</th>
                {stats.map((q) => (
                  <td key={q.i} className={q.wrong.length >= 3 ? "hot" : q.wrong.length ? "warm" : ""}>
                    {q.wrong.length}
                  </td>
                ))}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="small muted cp-legend">
          <span className="cp-cell ok sm">✓</span> juste <span className="cp-cell ko sm">✗</span> faux <span className="cp-cell none sm">–</span> pas répondu
        </p>

        {/* Questions qui posent problème */}
        <div className="cp-qlist">
          {ranked.map((q) => {
            const qq = QUIZ.questions[q.i];
            const open = openQ === q.i;
            return (
              <div key={q.i} className={`cp-q${open ? " open" : ""}`}>
                <button type="button" className="cp-q-head" onClick={() => setOpenQ(open ? null : q.i)} aria-expanded={open}>
                  <span className="cp-q-num">Q{q.i + 1}</span>
                  <span className="cp-q-text">
                    {qq.q}
                    {q.common && <em className="cp-chip">Même erreur × {q.common.n}</em>}
                  </span>
                  <span className="cp-q-bar" aria-hidden="true">
                    <span style={{ width: `${(q.wrong.length / STUDENTS.length) * 100}%` }} />
                  </span>
                  <span className="cp-q-count">
                    {q.wrong.length}/{STUDENTS.length} faux
                  </span>
                  <span className="cp-chev" aria-hidden="true">
                    ›
                  </span>
                </button>
                {open && (
                  <div className="cp-q-body">
                    <div className="cp-q-cols">
                      <div>
                        <p className="small muted">Bonne réponse</p>
                        <p className="cp-good">{qq.ok}</p>
                        <p className="small muted" style={{ marginTop: 10 }}>
                          Thème : {qq.theme}
                        </p>
                      </div>
                      <div>
                        <p className="small muted">Réponses fausses</p>
                        <ul className="cp-wrong">
                          {q.wrong.map((w) => (
                            <li key={w.s.n}>
                              <button type="button" className="cp-link" onClick={() => showStudent(w.s.n)}>
                                {w.s.n}
                              </button>{" "}
                              : « {w.a} »
                            </li>
                          ))}
                          {q.missing.map((s) => (
                            <li key={s.n} className="muted">
                              {s.n} : pas répondu
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    {q.common && (
                      <p className="cp-tip">
                        <strong>Piste :</strong> {q.common.n} élèves ont répondu « {q.common.a} ». C'est sans doute la même confusion
                        {qq.theme === "Chronologie" ? " sur les siècles : un rappel rapide en classe (XVIIIe = années 1700) peut aider." : qq.theme === "Lecture de documents" ? " en lisant le document : montrez comment observer les détails d'une image." : " : reprenez cette notion avec un exemple concret."}
                      </p>
                    )}
                    <div className="row" style={{ gap: 8 }}>
                      <Link className="btn sm" href={remediation(`Remédiation : ${qq.q} (bonne réponse : ${qq.ok}). Erreur fréquente : ${q.common?.a ?? q.wrong[0]?.a}.`)}>
                        Créer une activité de remédiation
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card stack">
        <div className="row between">
          <h2>Progression et difficultés</h2>
          <div className="row" style={{ gap: 6 }}>
            {(
              [
                ["tous", "Tous"],
                ["aider", "À aider"],
                ["devoir", "Devoir pas remis"],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button key={id} type="button" className="pill" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="scroll-x">
          <table className="data cp-table" style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th>
                  <button type="button" className="cp-sort" onClick={() => setSort("nom")} aria-pressed={sort === "nom"}>
                    Élève {sort === "nom" ? "↓" : ""}
                  </button>
                </th>
                <th>
                  <button type="button" className="cp-sort" onClick={() => setSort("prog")} aria-pressed={sort === "prog"}>
                    Progression {sort === "prog" ? "↑" : ""}
                  </button>
                </th>
                <th>Difficulté repérée</th>
                <th>Devoir en cours</th>
                <th aria-label="Détail" />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const open = openS === s.n;
                return (
                  <Fragment key={s.n}>
                    <tr id={`cp-row-${s.n}`} className={`cp-row${open ? " open" : ""}`} onClick={() => setOpenS(open ? null : s.n)}>
                      <td>
                        <button type="button" className="cp-rowbtn" aria-expanded={open} onClick={(e) => (e.stopPropagation(), setOpenS(open ? null : s.n))}>
                          {s.n}
                        </button>
                      </td>
                      <td>
                        <div className="row" style={{ flexWrap: "nowrap", gap: 8 }}>
                          <div className="bar" style={{ width: 100 }}>
                            <span style={{ width: `${s.p}%`, background: s.p < 55 ? "#d97706" : undefined }} />
                          </div>
                          {s.p} %
                        </div>
                      </td>
                      <td>{s.d}</td>
                      <td>
                        <span className={`cp-status ${s.h === "Remis" ? "ok" : s.h === "En retard" ? "late" : "todo"}`}>{s.h}</span>
                      </td>
                      <td className="cp-chev-cell">
                        <span className="cp-chev" aria-hidden="true">
                          ›
                        </span>
                      </td>
                    </tr>
                    {open && (
                      <tr className="cp-detail-row">
                        <td colSpan={5}>
                          <StudentDetail s={s} onQuestion={(i) => setOpenQ(i)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {!list.length && (
                <tr>
                  <td colSpan={5} className="muted">
                    Aucun élève dans ce filtre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function StudentDetail({ s, onQuestion }: { s: Student; onQuestion: (i: number) => void }) {
  const themes = themeScores(s);
  const weakest = [...themes].sort((a, b) => a.pct - b.pct)[0];
  const ok = s.answers.filter((a) => a === true).length;
  const trend = s.weeks[s.weeks.length - 1] - s.weeks[0];
  const mistakes = s.answers.map((a, i) => ({ a, i })).filter((x) => x.a !== true);
  const advice =
    weakest.pct === 100
      ? `${s.n} maîtrise bien le sujet. Vous pouvez lui proposer un livre plus difficile ou un défi.`
      : trend < 0
        ? `La progression de ${s.n} baisse depuis 4 semaines et le temps de lecture est faible (${s.minutes} min). Un petit échange avec l'élève ou les parents peut aider.`
        : `Point à travailler : « ${weakest.theme} » (${weakest.pct} % de réussite). Une activité courte sur ce thème est conseillée.`;
  return (
    <div className="cp-detail">
      <div className="cp-detail-col">
        <h3>
          Quiz « {QUIZ.title} » · {ok}/{QUIZ.questions.length}
        </h3>
        <ol className="cp-answers">
          {QUIZ.questions.map((q, i) => {
            const a = s.answers[i];
            return (
              <li key={i} className={a === true ? "ok" : a === null ? "none" : "ko"}>
                <button type="button" className="cp-link" onClick={() => onQuestion(i)} title="Voir cette question pour toute la classe">
                  Q{i + 1}
                </button>{" "}
                <span className="cp-ans-q">{q.q}</span>
                {a !== true && (
                  <span className="cp-ans-a">
                    {a === null ? "Pas répondu" : `A répondu « ${a} »`} · bonne réponse : {q.ok}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="cp-detail-col">
        <h3>Par thème</h3>
        <div className="stack" style={{ gap: 8 }}>
          {themes.map((t) => (
            <div key={t.theme} className="cp-theme">
              <span>{t.theme}</span>
              <div className="bar">
                <span style={{ width: `${t.pct}%`, background: t.pct < 60 ? "#d97706" : undefined }} />
              </div>
              <b>{t.pct} %</b>
            </div>
          ))}
        </div>
        <h3 style={{ marginTop: 16 }}>Évolution (4 semaines)</h3>
        <div className="cp-weeks" aria-label={`Progression : ${s.weeks.join(", ")} %`}>
          {s.weeks.map((w, i) => (
            <div key={i} className="cp-week">
              <span style={{ height: `${w}%` }} className={i === s.weeks.length - 1 ? "now" : undefined} />
              <small>{i === s.weeks.length - 1 ? "Cette sem." : `S-${s.weeks.length - 1 - i}`}</small>
            </div>
          ))}
          <p className={`cp-trend ${trend >= 0 ? "up" : "down"}`}>
            {trend >= 0 ? "▲" : "▼"} {trend >= 0 ? "+" : ""}
            {trend} pts
          </p>
        </div>
        <dl className="cp-facts">
          <div>
            <dt>Temps de lecture</dt>
            <dd>{s.minutes} min cette semaine</dd>
          </div>
          <div>
            <dt>Dernière activité</dt>
            <dd>{s.last}</dd>
          </div>
          <div>
            <dt>Livres ouverts</dt>
            <dd>{s.books.join(", ")}</dd>
          </div>
          <div>
            <dt>Erreurs au quiz</dt>
            <dd>{mistakes.length ? mistakes.map((m) => `Q${m.i + 1}`).join(", ") : "Aucune"}</dd>
          </div>
        </dl>
        <p className="cp-tip">
          <strong>Suggestion :</strong> {advice}
        </p>
        <div className="row" style={{ gap: 8 }}>
          {weakest.pct < 100 && (
            <Link className="btn sm" href={remediation(`Pour ${s.n} : travailler « ${weakest.theme} ». Erreurs au quiz : ${mistakes.map((m) => QUIZ.questions[m.i].q).join(" / ")}`)}>
              Créer une activité adaptée
            </Link>
          )}
          <Link className="btn ghost sm" href="/messages">
            Écrire aux parents
          </Link>
        </div>
      </div>
    </div>
  );
}
