# Millennial Decoded

The blog behind [millennialdecodes.com](https://millennialdecodes.com): everyday tech, explained with a short reel and a full article for every topic.

One app serves two hostnames: the public site, and an admin panel with an MCP server on `admin.`. Everything the panel can do with content, an AI client can do over MCP too.

## What is inside

- **Site**: Astro with server rendering, TypeScript, MongoDB. Reels feed, own video player with chapters and an outro, topics, tags, related posts, search, RSS, sitemap, structured data.
- **Community**: likes, shares and comments. Comments pass reCAPTCHA and an AI check before they appear.
- **Newsletter**: double opt-in, a mail for every new post, a weekly mail with random posts, preferences, unsubscribe with a reason, delivery logs. Templates in MJML, and the owner can change every word of them under **Settings > Email templates**.
- **Short links**: every live article has a link such as `/post/gps-works`, used by its share buttons. Clicks are counted with place, device, source and reading time, and shown under **Short links** in the admin panel. Places come from the free [DB-IP lite](https://db-ip.com) databases on the server (`npm run geo` fetches them on your computer; the deployment does it by itself).
- **Reports**: visitors can report content or ask to have it taken down (`/report`, `/takedown`). Every request is logged and announced. Nothing goes offline by itself: the owner decides, with one button to take it down or bring it back.
- **Admin**: a React app in `src/admin`, built with MUI, React Hook Form and Yup. It holds the blog (posts, categories, tags, authors, comments, newsletter), videos, media and disk space, reports, connections (integrations with a test, Slack, MCP), settings, redirects, an activity log and the profile. It calls the same actions as the MCP server, from `src/lib/actions.ts`.
- **Accessibility**: checked against WCAG 2.2 AA with axe, plus a reading menu for text size, contrast, motion and spacing.

Service keys (OpenAI, reCAPTCHA, Google Analytics, ImageKit, SMTP, Slack) are not environment variables. They are added in **Admin > Integrations**, tested, and stored in the database.

## Run it on your computer

Needs Node 22.24 or newer and ffmpeg. The tests also need Google Chrome.

```bash
npm ci
cp .env.example .env
npm run dev:db     # a local MongoDB, leave it running
npm run dev        # in a second terminal: http://localhost:4321, admin on http://127.0.0.1:4321
```

| Command | What it does |
| --- | --- |
| `npm run check` | Type check |
| `npm run build` | Production build in `dist` |
| `npm test` | Starts the build with a test database and fake services, and checks it from the outside. Then it clicks through the admin panel in Chrome and checks every page with axe. `ONLY=chrome npm test` runs only that part |
| `npm run publish:video` | Publishes the articles in `content` with their pictures and videos (English and Hindi) over MCP. Run it again to update. Add `-- ready` to publish only what changed and has both languages. |
| `node scripts/read-reel.mjs <folder>` | Fills in the transcripts and chapter times of an article from the source folder of its reel |

## Deployment

A push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml):

1. It checks the types, builds the site and runs all tests against a real MongoDB.
2. It puts the built site into a Docker image and pushes it to Docker Hub.
3. It connects to the server and calls [`release.sh`](deploy/release.sh), which pulls that exact image and starts it next to the live one. If it is not healthy, the live site is not touched and the run fails. If it is, it takes over without a pause for visitors.
4. It checks the live site, and the result goes to Slack when a channel is chosen in the admin panel.

A push that only changes `content` or texts deploys nothing, because articles are published over MCP.

The deploy key can do nothing on the server except start an image of this repository.

| Repository secret | Value |
| --- | --- |
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | Docker Hub login that may push the image |
| `VPS_HOST`, `VPS_HOST_KEY` | Address of the server, and its public SSH key (`ssh-ed25519 AAAA...`) |
| `VPS_SSH_KEY` | Private deploy key. Its public half is in `authorized_keys`, limited to `release.sh` |
| `DEPLOY_HOOK_SECRET` | The same value as in the `.env` on the server |

Files on the server, in `/opt/millennialdecodes`: `docker-compose.yml`, `release.sh` and `backup.sh` from [`deploy`](deploy), plus `.env` and `mongo.env`. Uploads are in `/srv/millennialdecodes/media`, nightly database backups in `/srv/millennialdecodes/backups`. A change to a file in `deploy` has to be copied to the server by hand.
