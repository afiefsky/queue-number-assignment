.PHONY: help up down logs migrate test test-integration test-concurrency

help:
	@echo "Targets:"
	@echo "  up                 Start MySQL + Redis"
	@echo "  down               Stop containers"
	@echo "  migrate            Apply SQL schema"
	@echo "  test               Unit tests"
	@echo "  test-integration   Integration tests (needs MySQL + Redis)"
	@echo "  test-concurrency   Race tests (needs MySQL + Redis)"

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f mysql

migrate:
	mysql -h127.0.0.1 -P3307 -uroot -proot queue_number_assignment < migrations/001_schema.sql
	mysql -h127.0.0.1 -P3307 -uroot -proot queue_number_assignment < migrations/002_seed.sql

test:
	npm test

test-integration:
	npm run test:integration

test-concurrency:
	npm run test:concurrency
