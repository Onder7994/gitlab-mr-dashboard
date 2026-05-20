# gitlab-mr-dashboard

A web application for tracking open and pending merged projects in GitLab in one place.

By default, it sends notifications via a universal HTTP post request to the target application (Mattermost, Slack, etc.).

![gitlab-mr-dashboard UI](app_screen.png)

### Logic of work

Application receives a request from the built-int Gitlab webhook mechanism to the endpoinnt
`/api/webhooks/gitlab` with information about current MR.

After that obtained data stored to postgres DB. Application is requesting new data from DB every 
`GITLAB_POLL_INTERVAL` seconds, `15 seconds` by default.

If gitlab request some new data from MR, application stored that data in DB and MR card UI component rerender after `GITLAB_POLL_INTERVAL`.

After MR merged, app deleted all information about this MR from database.

Thus only opened (not merged) MR are visible in UI and store in database.

Application has only one (admin) user. JWT auth.

### Installation and run
Recommend way is usage `docker-compose.yml` in root directory.

```bash
docker compose up -d # run app + postgres

docker compose --profile with-gitlab up -d # run app + postgres + gitlab-ce instance

docker compose --profile with-gitlab up -d gitlab # run gitlab only
```

### Configure gitlab project
Go to `settings/webhooks`.
Fill up fiels
1. Name - name of webhook. gitlab-mr-dashboard for example.
2. URL. <ip||domain>/api/webhooks/gitlab.
3. Secret token - must be eq with env `GITLAB_WEBHOOK_SECRET`.
4. Click only `merge request events`.

### Notification

App provide universal `src/lib/notification.ts` for different messanger.
Add to `.env` file:
1. NOTIFY_BODY_TEMPLATE. 
For mattermost/slack:
```json
'{"text":"{{message}}","username":"GitLab MR Dashboard","icon_emoji":":gitlab:"}'
```

For discord:
```json
'{"content":"{{message}}"}'
```

For telegram:
```json
'{"chat_id":"-100123456789","text":"{{message}}","parse_mode":"Markdown"}'
```
2. NOTIFY_HEADERS. If needs custom headers. `application/json` usage by default.
3. NOTIFY_WEBHOOK_URL. URL where app send POST request.

### Usage environments
```env
# postgres creds
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=postgres

# Database
DATABASE_URL="postgresql://gitlab_mr_bot:gitlab_mr_bot@localhost:5432/gitlab_mr_bot"

# UI creds
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123

# Database creds
APP_DATABASE_USER=gitlab_mr_bot
APP_DATABASE_PASSWORD=gitlab_mr_bot
APP_DATABASE_NAME=gitlab_mr_bot

# NextAuth
AUTH_SECRET="secret"
AUTH_URL="http://localhost:3000"

# Notifications
NOTIFY_WEBHOOK_URL=
NOTIFY_BODY_TEMPLATE='{"text":"{{message}}","username":"GitLab Bot","icon_emoji":":gitlab:"}'

# GITLAB
GITLAB_WEBHOOK_SECRET="secret"
```

### Local development

```
# 1. Install dependencies
npm install

# 2. Make .env file and edit
cp .env.example .env

# 3. Generate prisma client and apply migrations and seed
npm run db:generate
npm run db:migrate
npm run db:seed

# 5. Run dev server
npm run dev
```