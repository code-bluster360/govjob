# GovJob: common commands. Everything runs inside Docker (no PHP/Node on the host).
DEV  := docker compose -f compose.yaml -f compose.dev.yaml
PROD := docker compose -f compose.yaml -f compose.prod.yaml

s ?=
c ?=

.DEFAULT_GOAL := help
.PHONY: help env setup up down build logs ps sh artisan composer npm migrate fresh seed test test-db pint lint prod-build prod-up prod-down backup restore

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

fresh: ## Drop all tables, migrate and seed (also clears uploaded media)
	rm -rf backend/storage/app/public/courses backend/storage/app/public/teachers \
		backend/storage/app/public/syllabi backend/storage/app/public/payment-methods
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

prod-build: ## Build production images
	$(PROD) build

prod-up: ## Start the production stack
	$(PROD) up -d

prod-down: ## Stop the production stack
	$(PROD) down

backup: ## Run automated database and storage backup
	./scripts/backup.sh

restore: ## Restore backup: make restore f=backups/govjob_backup_*.tar.gz
	./scripts/restore.sh $(f)
