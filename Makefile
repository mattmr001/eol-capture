# ABOUTME: Development commands for the co-design capture system.
# ABOUTME: Run both server and app, install deps, clean up.

.PHONY: server app install install-server install-app clean dev test-server kill-ports

# Start the Python server (activates venv automatically)
server:
	cd server && ./venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Start the Expo app (iOS simulator, localhost)
app:
	cd app && npx expo start --localhost --clear

# Start the Expo app with demo mode enabled (simulator-friendly capture
# screen using bundled test image instead of the camera)
app-demo:
	cd app && EXPO_PUBLIC_DEMO_MODE=true npx expo start --localhost --clear

# Install all dependencies
install: install-server install-app

install-server:
	cd server && python3 -m venv venv && ./venv/bin/pip install -r requirements.txt

install-app:
	cd app && npm install

# Reset server database (requires server running)
reset:
	cd server && ./venv/bin/python3 -c "import httpx; r = httpx.post('http://localhost:8000/dev/reset'); print(r.json())"

# Seed test data (study + participant + session + capture with results)
seed:
	cd server && ./venv/bin/python3 -c "import httpx; r = httpx.post('http://localhost:8000/dev/seed'); print(r.json())"

# Seed realistic demo data (3 participants, mixed capture states)
demo:
	cd server && ./venv/bin/python3 -c "import httpx; r = httpx.post('http://localhost:8000/dev/demo'); print(r.json())"

# Run all Maestro e2e tests (each with correct data setup)
test-e2e:
	$(MAKE) reset && ~/.maestro/bin/maestro test app/maestro/e2e-study-flow.yaml
	$(MAKE) reset && $(MAKE) demo && ~/.maestro/bin/maestro test app/maestro/e2e-camera-burst-flow.yaml
	$(MAKE) seed && ~/.maestro/bin/maestro test app/maestro/e2e-review-flow.yaml
	$(MAKE) reset && $(MAKE) demo && ~/.maestro/bin/maestro test app/maestro/e2e-retake-flow.yaml
	$(MAKE) reset && $(MAKE) demo && ~/.maestro/bin/maestro test app/maestro/e2e-reassign-flow.yaml
	$(MAKE) resize-screenshots

# Run a specific Maestro flow
test-flow:
	~/.maestro/bin/maestro test app/maestro/$(FLOW).yaml
	$(MAKE) resize-screenshots

# Downsize Maestro screenshots to stay under Claude Code's 2000px limit.
# Uses macOS `sips` — resizes in-place, longest edge becomes 1920, aspect preserved.
resize-screenshots:
	@find screenshots app/maestro/screenshots -name "*.png" 2>/dev/null \
	  -exec sips -Z 1920 {} \; >/dev/null 2>&1 || true

# Run server tests
test-server:
	cd server && ./venv/bin/pytest -v

# Clean generated files
clean:
	rm -f server/codesign.db server/codesign.db-wal server/codesign.db-shm
	rm -rf server/uploads

# Kill any processes bound to server (8000) and Metro/Expo (8081) ports.
# Useful when an uvicorn or expo start process got orphaned and blocks the next run.
kill-ports:
	@lsof -ti:8000,8081 2>/dev/null | xargs kill -9 2>/dev/null; \
	 echo "ports 8000, 8081 freed"
