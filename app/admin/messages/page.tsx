import Link from "next/link";
import Shell from "@/components/Shell";
import ChatThread from "@/components/ChatThread";
import { requireUser } from "@/lib/session";
import { allAccounts } from "@/lib/directory";
import { allConversations, convParts, readMessages } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** Administration de la messagerie parents ↔ enseignants. */
export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const user = await requireUser(["admin"]);
  const { c } = await searchParams;
  const [convs, accounts] = await Promise.all([allConversations().catch(() => []), allAccounts()]);
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const name = (id: string) => byId.get(id)?.name ?? id;
  const rows = convs
    .map((x) => {
      const { parentId, teacherId } = convParts(x.conv);
      const child = byId.get(byId.get(parentId)?.childId ?? "");
      return { ...x, parent: name(parentId), teacher: name(teacherId), child: child?.name ?? "", classLabel: child?.classLabel ?? "" };
    })
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""));
  const current = rows.find((r) => r.conv === c);
  const initial = current ? { ...(await readMessages(current.conv)), otherSeen: 0 } : null;

  return (
    <Shell user={user} active="/admin/messages">
      <div className="stack" style={{ gap: 4 }}>
        <h1>Messages parents ↔ enseignants</h1>
        <p className="muted">Consultez les conversations, supprimez un message inapproprié ou une conversation entière.</p>
      </div>
      <div className="stats">
        <div className="soft"><strong style={{ fontSize: 26 }}>{rows.length}</strong><p className="small muted">conversations</p></div>
        <div className="soft"><strong style={{ fontSize: 26 }}>{rows.reduce((t, r) => t + r.total, 0)}</strong><p className="small muted">messages</p></div>
      </div>
      {!rows.length ? (
        <p className="info">Aucune conversation pour l'instant.</p>
      ) : (
        <div className={`chat-layout${current ? " has-current" : ""}`}>
          <nav className="card chat-list" aria-label="Conversations">
            {rows.map((r) => (
              <Link key={r.conv} href={`/admin/messages?c=${encodeURIComponent(r.conv)}`} className={r.conv === current?.conv ? "chat-contact active" : "chat-contact"}>
                <span className="stack" style={{ gap: 0, minWidth: 0 }}>
                  <strong>{r.parent} ↔ {r.teacher}</strong>
                  <span className="small muted">
                    {r.child && `Élève : ${r.child} · `}{r.total} message{r.total > 1 ? "s" : ""}
                  </span>
                  {r.last && (
                    <span className="small muted chat-preview">
                      {r.last.deleted ? "Message supprimé" : r.last.text}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </nav>
          {current && initial ? (
            <ChatThread
              key={current.conv}
              conv={current.conv}
              me={user.id}
              title={`${current.parent} ↔ ${current.teacher}`}
              subtitle={current.child ? `Parent de ${current.child} · ${current.classLabel}` : "Conversation"}
              initial={initial}
              backHref="/admin/messages"
              admin
            />
          ) : (
            <p className="muted chat-empty">Choisissez une conversation à consulter.</p>
          )}
        </div>
      )}
    </Shell>
  );
}
