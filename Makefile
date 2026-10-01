# GovJob: common commands. Everything runs inside Docker (no PHP/Node on the host).
DEV  := docker compose -f compose.yaml -f compose.dev.yaml
PROD := docker compose -f compose.yaml -f compose.prod.yaml
# The production build on this machine: separate stack, settings from backend/.env.production
LOCAL_PROD := COMPOSE_PROJECT_NAME=govjob-local-prod BACKEND_ENV_FILE=./backend/.env.production $(PROD)

s ?=
c ?=

.DEFAULT_GOAL := help
.PHONY: help env setup up down build logs ps sh artisan composer npm migrate fresh seed test test-db pint lint prod-env deploy prod-seed prod-build prod-up prod-down prod-ps prod-logs prod-artisan backup restore local-prod local-prod-seed local-prod-logs local-prod-down

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-z-]+:.*## / {printf "  \033[32m%-11s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

env: ## Create .env files from the examples (never overwrites)
	@test -f .env || { cp .env.example .env && sed -i "s/^UID=.*/UID=$$(id -u)/; s/^GID=.*/GID=$$(id -g)/" .env && echo "created .env"; }
	@test -f backend/.env || { cp backend/.env.example backend/.env && echo "created backend/.env"; }
	@test -f frontend/.env || { cp frontend/.env.example frontend/.env && echo "created frontend/.env"; }

setup: env ## First run: build, install dependencies, app key, migrations
	$(DEV) build
	$(DEV) run --rm --no-deps app composer install
	$(DEV) run --rm --no-deps vite npm install
	$(DEV) up -d
	@grep -q '^APP_KEY=base64:' backend/.env || $(DEV) exec app php artisan key:generate
	$(DEV) exec app php artisan migrate --force
	@echo "Ready: app http://localhost:5173 | API http://localhost:8080 | Adminer http://localhost:8081"

up: ## Start the dev stack
	$(DEV) up -d

down: ## Stop the dev stack
	$(DEV) down

build: ## Rebuild dev images
	$(DEV) build

logs: ## Follow logs (one service: s=app)
	$(DEV) logs -f $(s)

ps: ## Show service status
	$(DEV) ps

sh: ## Shell inside the app container
	$(DEV) exec app sh

artisan: ## Run artisan: make artisan c="migrate:status"
	$(DEV) exec app php artisan $(c)

composer: ## Run composer: make composer c="require vendor/pkg"
	$(DEV) exec app composer $(c)

npm: ## Run npm in the frontend: make npm c="install pkg"
	$(DEV) run --rm --no-deps vite npm $(c)

migrate: ## Run database migrations
	$(DEV) exec app php artisan migrate

fresh: ## Drop all tables, migrate and seed (also clears uploads and payment screenshots)
	rm -rf backend/storage/app/public/courses backend/storage/app/public/teachers \
		backend/storage/app/public/syllabi backend/storage/app/public/payment-methods \
		backend/storage/app/private/payments
	$(DEV) exec app php artisan migrate:fresh --seed

seed: ## Run database seeders
	$(DEV) exec app php artisan db:seed

test: test-db ## Run backend (Pest) and frontend tests
	$(DEV) exec app php artisan test
	$(DEV) run --rm --no-deps vite npm test --if-present

test-db: ## Create the MariaDB test database if missing
	@$(DEV) exec -T db sh -c 'mariadb -uroot -p"$$MARIADB_ROOT_PASSWORD" -e "CREATE DATABASE IF NOT EXISTS govjob_test; GRANT ALL PRIVILEGES ON govjob_test.* TO \"$$MARIADB_USER\"@\"%\";"'

pint: ## Format PHP code with Laravel Pint
	$(DEV) exec app ./vendor/bin/pint

lint: ## Lint the frontend (oxlint)
	$(DEV) run --rm --no-deps vite npm run lint

# ---- Production server (DigitalOcean): see DEPLOYMENT.md ----

prod-env: ## Server: create production .env files (domain, random DB passwords, APP_KEY)
	./scripts/prod-env.sh $(domain)

deploy: ## Server: pull, build, migrate, restart and health-check production
	./scripts/deploy.sh

prod-seed: ## Server, first deploy only: admin account, core categories, default settings
	$(PROD) exec app php artisan db:seed --force

prod-build: ## Build production images
	$(PROD) build

prod-up: ## Start the production stack
	$(PROD) up -d

prod-down: ## Stop the production stack
	$(PROD) down

prod-ps: ## Show production service status
	$(PROD) ps

prod-logs: ## Follow production logs (one service: s=app)
	$(PROD) logs -f --tail=100 $(s)

prod-artisan: ## Production artisan: make prod-artisan c="migrate:status"
	$(PROD) exec app php artisan $(c)

backup: ## Back up database + uploads to backups/ (stack chosen by COMPOSE_FILE in .env)
	./scripts/backup.sh

restore: ## Restore a backup: make restore f=backups/govjob_backup_*.tar.gz
	./scripts/restore.sh $(f)

# ---- Production build on this machine (https://localhost) ----

local-prod: ## Run the production build locally at https://localhost (uses backend/.env.production)
	$(LOCAL_PROD) build
	$(LOCAL_PROD) run --rm app php artisan migrate --force --no-interaction
	$(LOCAL_PROD) up -d --remove-orphans

local-prod-seed: ## First run only: admin, categories, default settings in the local production stack
	$(LOCAL_PROD) exec app php artisan db:seed --force

local-prod-logs: ## Follow local production logs (one service: s=app)
	$(LOCAL_PROD) logs -f --tail=100 $(s)

local-prod-down: ## Stop the local production stack (keeps its data)
	$(LOCAL_PROD) down
