APP_URL ?= http://localhost:3001
COMPOSE ?= docker compose

.PHONY: help build up run open logs down restart ps clean

help:
	@echo "Targets:"
	@echo "  make run      Build, start in Docker, and open the app"
	@echo "  make up       Build and start in Docker"
	@echo "  make open     Open the app URL"
	@echo "  make logs     Follow container logs"
	@echo "  make down     Stop and remove the container"
	@echo "  make restart  Restart the container"
	@echo "  make ps       Show compose status"
	@echo "  make clean    Stop container and remove local Next cache"

build:
	$(COMPOSE) build

up:
	$(COMPOSE) up --build -d
	@echo "S3 CSV Visualizer is running at $(APP_URL)"

run: up open

open:
	@command -v xdg-open >/dev/null 2>&1 && xdg-open "$(APP_URL)" >/dev/null 2>&1 || \
	command -v open >/dev/null 2>&1 && open "$(APP_URL)" || \
	echo "Open $(APP_URL)"

logs:
	$(COMPOSE) logs -f

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) restart

ps:
	$(COMPOSE) ps

clean:
	$(COMPOSE) down --remove-orphans
	rm -rf .next
