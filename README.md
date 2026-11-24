# Memora — prototype

Plateforme éducative pour l'école obligatoire du canton de Genève (projet d'appel d'offres DIP).

En ligne : https://memora-geneve.vercel.app

## Ce qui fonctionne

- Connexion par rôle (élève primaire, élève CO, enseignant, parent, administrateur) avec des comptes de démonstration.
- Bibliothèque réelle : articles de Vikidia (8-13 ans) et Wikipédia chargés en direct, par matière et par niveau, plus une recherche.
- Lecteur : lecture à voix haute, texte agrandi, police adaptée aux élèves dys, attribution de licence CC BY-SA.
- Assistant IA de lecture (`/api/tuteur`) : répond sur le texte ouvert sans jamais donner la réponse finale.
- « Comprendre mes erreurs » (`/api/erreurs`) : texte ou photo d'un exercice, l'IA explique les erreurs sans corriger.
- Création d'activités pour l'enseignant (`/api/exercices`) : exercices, quiz, fiches, questions de lecture.

Pas encore branché (données d'exemple) : devoirs, suivi de progression, espace parent, gestion des comptes. Il faudra une base de données.

## Comptes de démonstration

Mot de passe : `memora2026` (ou boutons « entrer directement » sur la page de connexion).
`lea`, `noah`, `rochat`, `favre`, `dubois`, `admin`.

## Lancer en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

Pour l'IA en local, créer un fichier `.env.local` avec une clé Vercel AI Gateway :

```
AI_GATEWAY_API_KEY=...
SESSION_SECRET=une-longue-chaine-aleatoire
```

Sur Vercel, l'IA passe par AI Gateway sans clé (authentification OIDC du projet). Il faut que la facturation AI Gateway soit activée sur le compte Vercel.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `SESSION_SECRET` | Signe les cookies de connexion |
| `AI_MODEL` | Modèle IA (par défaut `anthropic/claude-haiku-5.5`) |
| `AI_GATEWAY_API_KEY` | Clé AI Gateway, seulement hors de Vercel |
| `DEMO_PASSWORD` | Mot de passe des comptes de démo (par défaut `memora2026`) |

## Structure

- `app/` : pages (Next.js App Router) et routes API (`app/api/...`)
- `components/` : composants (lecteur, chat, bibliothèque)
- `lib/sources.ts` : lecture des articles Vikidia / Wikipédia
- `lib/catalog.ts` : livres de la bibliothèque par matière et niveau
- `lib/ai.ts` : règles pédagogiques de l'assistant (à adapter ici)
- `lib/users.ts` : comptes de démonstration
