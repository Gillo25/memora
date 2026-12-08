import Link from "next/link";
import Shell from "@/components/Shell";
import ChatThread from "@/components/ChatThread";
import { requireUser } from "@/lib/session";
import { contactsFor, readMessages, markSeen, seenBy, unreadFor } from "@/lib/messages";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const user = await requireUser(["parent", "enseignant"]);
  const { c } = await searchParams;
  const contacts = await contactsFor(user);
  // Parent : une seule conversation, ouverte directement
  const current = contacts.find((x) => x.conv === c) ?? (user.role === "parent" || contacts.length === 1 ? contacts[0] : undefined);
  const unread = await unreadFor(user, contacts).catch(() => new Map<string, number>());

  let initial = { messages: [] as Awaited<ReturnType<typeof readMessages>>["messages"], total: 0, rev: 0, otherSeen: 0 };
  if (current) {
    const [r, otherSeen] = await Promise.all([readMessages(current.conv), seenBy(current.otherId, current.conv)]);
    initial = { ...r, otherSeen };
    await markSeen(user.id, current.conv, r.total);
    unread.set(current.conv, 0);
  }

  return (
    <Shell user={user} active="/messages">
      <div className="stack" style={{ gap: 4 }}>
        <h1>Messages</h1>
        <p className="muted">
          {user.role === "parent"
            ? "Écrivez à l'enseignant·e de votre enfant sans échanger de numéro personnel."
            : "Les parents de vos élèves vous écrivent ici, sans échanger de numéro personnel."}
        </p>
      </div>
      {!contacts.length ? (
        <p className="info">
          {user.role === "parent"
            ? "Aucun enseignant n'est encore rattaché à la classe de votre enfant."
            : "Aucun parent d'élève n'a encore de compte Memora."}
        </p>
      ) : (
        <div className={`chat-layout${current ? " has-current" : ""}`}>
          {user.role === "enseignant" && (
            <nav className="card chat-list" aria-label="Conversations">
              {contacts.map((x) => (
                <Link key={x.conv} href={`/messages?c=${encodeURIComponent(x.conv)}`} className={x.conv === current?.conv ? "chat-contact active" : "chat-contact"}>
                  <span className="avatar">{x.otherName.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
                  <span className="stack" style={{ gap: 0, minWidth: 0 }}>
                    <strong>{x.otherName}</strong>
                    <span className="small muted">Parent de {x.childName.split(" ")[0]}</span>
                  </span>
                  {!!unread.get(x.conv) && <span className="nav-badge">{unread.get(x.conv)}</span>}
                </Link>
              ))}
            </nav>
          )}
          {current ? (
            <ChatThread
              key={current.conv}
              conv={current.conv}
              me={user.id}
              title={current.otherName}
              subtitle={user.role === "parent" ? `Enseignant·e de ${current.childName.split(" ")[0]} · ${current.classLabel}` : `Parent de ${current.childName} · ${current.classLabel}`}
              initial={initial}
              backHref={user.role === "enseignant" ? "/messages" : undefined}
            />
          ) : (
            <p className="muted chat-empty">Choisissez une conversation.</p>
          )}
        </div>
      )}
    </Shell>
  );
}
