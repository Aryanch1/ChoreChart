# ChoreChart backend

Spring Boot 3.3.5 (Java 17) service that suggests a fair split of household chores and gives step-by-step how-to guides. Copyright (c) Aryanmouli Cherupalli.

Endpoints:

- `GET /health` — `{ "status": "ok", "app": "chorechart" }` (`/api/health` also works).
- `POST /api/split` — fair-split suggestion:
  ```json
  {
    "members": [{"id": "aryan", "name": "Aryan"}, {"id": "priya", "name": "Priya"}],
    "chores": [{"id": "dishes", "name": "Wash the dishes", "minutes": 15, "effort": 2, "difficulty": "easy"}],
    "history": [{"memberId": "aryan", "minutes": 30}]
  }
  ```
  → `{ "assignments": [{"choreId": "dishes", "memberId": "priya", "reason": "Priya takes Wash the dishes — lightest total load so far (0 min)."}], "fairnessScore": 89, "mode": "demo" | "live" }`.
  Chores go heaviest first to the member with the lowest total load so far (history minutes plus minutes already assigned this round), weighted by effort (1-5) and difficulty (easy 1, medium 1.5, hard 2). `fairnessScore` is 100 when every member ends with exactly the same total load and falls as the spread grows.
  Edge cases: no members → empty assignments, score 0; no chores → empty assignments, score 100; one member → all chores to them, score 100.
- `POST /api/steps` — how-to guide for a chore:
  ```json
  {"choreId": "dishes", "choreName": "Wash the dishes", "difficulty": "easy", "minutes": 15}
  ```
  → `{ "choreId": "dishes", "choreName": "Wash the dishes", "steps": [{"title": "...", "detail": "..."}], "tools": ["Dish soap", "Sponge", "Dish rack", "Drying towel"], "minutes": 15, "difficulty": "easy", "mode": "demo" | "live" }`.
  Full written guides exist for the 8 known chores (`dishes`, `vacuum-living-room`, `clean-bathroom`, `laundry`, `take-out-bins`, `cook-dinner`, `wipe-kitchen`, `water-plants`). Any other chore gets a generic guide built from its name, difficulty and minutes, so steps and tools are never empty. Minutes and difficulty are echoed back; an unknown or missing difficulty becomes `"medium"`, and missing minutes fall back to the chore's default.

## Live vs demo

- **Live** (`mode: "live"`): when `GEMINI_API_KEY` is set, the request goes to Google Gemini (`gemini-3.5-flash-lite`) through the OpenAI-compatible endpoint `https://generativelanguage.googleapis.com/v1beta/openai/`. The key comes from the environment only — never from code or the repo, and it is never logged. Optional overrides: `CHORECHART_GEMINI_MODEL`, `CHORECHART_GEMINI_BASE_URL` (also see `application.properties`).
- **Demo** (`mode: "demo"`): when no key is set, or the AI call fails, the endpoint still answers from the built-in rules in `FairSplit` and `ChoreSteps`. The app always says which mode the answer came from.

`FairSplit` and `ChoreSteps` are pure Java classes with no Spring dependencies, so the app's on-device demo logic can mirror these exact rules.

## Run

```sh
cd backend
./mvnw spring-boot:run        # serves on http://localhost:8080
```

With a key, start with `GEMINI_API_KEY=... ./mvnw spring-boot:run` (or set it in the environment another way — never put it in a file in this repo).

Example calls (demo mode, no key needed):

```sh
curl http://localhost:8080/health
curl -X POST http://localhost:8080/api/split -H 'Content-Type: application/json' -d \
  '{"members":[{"id":"aryan","name":"Aryan"},{"id":"priya","name":"Priya"},{"id":"rahul","name":"Rahul"},{"id":"meera","name":"Meera"}],"chores":[{"id":"dishes","name":"Wash the dishes","minutes":15,"effort":2,"difficulty":"easy"},{"id":"vacuum-living-room","name":"Vacuum the living room","minutes":20,"effort":3,"difficulty":"medium"},{"id":"clean-bathroom","name":"Clean the bathroom","minutes":25,"effort":4,"difficulty":"hard"},{"id":"laundry","name":"Do the laundry","minutes":10,"effort":2,"difficulty":"easy"},{"id":"take-out-bins","name":"Take out the bins","minutes":5,"effort":1,"difficulty":"easy"},{"id":"cook-dinner","name":"Cook dinner","minutes":45,"effort":4,"difficulty":"hard"},{"id":"wipe-kitchen","name":"Wipe the kitchen","minutes":10,"effort":2,"difficulty":"easy"},{"id":"water-plants","name":"Water the plants","minutes":5,"effort":1,"difficulty":"easy"}],"history":[{"memberId":"aryan","minutes":30}]}'
curl -X POST http://localhost:8080/api/steps -H 'Content-Type: application/json' -d \
  '{"choreId":"dishes","choreName":"Wash the dishes","difficulty":"easy","minutes":15}'
```

## Tests

```sh
./mvnw test   # 26 tests: FairSplit (9), ChoreSteps (7), ChoreChartController (9), context load (1)
```

`ChoreChartApplicationTests` boots the whole context with no API key set, so a wiring mistake (e.g. an ambiguous `GeminiClient` constructor) fails the suite instead of failing at first real boot.

## Offline build in this sandbox

This VM blocks all TCP from Java processes, so plain `mvn` cannot reach Maven Central — even through the egress proxy, and even to localhost. Dependencies are therefore resolved by a Python helper that downloads them with `curl` (which does go through the proxy) into the local repo:

```sh
python3 ~/tools/mvn-resolve.py backend/pom.xml \
  commons-io:commons-io:2.15.1 \
  org.apache.maven.surefire:surefire-junit-platform:3.2.5 \
  org.junit.platform:junit-platform-launcher:1.10.5 \
  org.apache.maven.plugins:maven-wrapper-plugin:3.2.0 \
  org.apache.maven.plugins:maven-jar-plugin:3.4.2 \
  org.tomlj:tomlj:1.0.0 \
  org.apache.maven.plugins:maven-shade-plugin:3.5.0
JAVA_HOME=/home/hatch/tools/jdk-17.0.21+9 ./mvnw -o -Dmaven.repo.local=/home/hatch/.m2/repository test
```

The extra roots are artifacts Maven resolves at runtime rather than from a POM edge: the Surefire JUnit Platform provider + launcher, the Maven-core 3.9.9 transitive `commons-io`, the wrapper/jar plugins, and the `repackage` goal's `tomlj` + `maven-shade-plugin`. The resolver applies the nearest dependencyManagement per tree (app BOM first, then each plugin's own), inherits parent `<dependencies>`, and skips test-scoped transitive deps. On a normal machine none of this is needed.

Three environment notes:

- The wrapper needs its Maven distribution zip pre-seeded here, because the Java downloader cannot use the network: `~/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/apache-maven-3.9.9-bin.zip`. On a normal machine the wrapper downloads it on first run. This shell runs as root, so Java's `user.home` is `/root` — copy the zip there too if it is missing: `mkdir -p /root/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/ && cp /home/hatch/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/apache-maven-3.9.9-bin.zip /root/.m2/wrapper/dists/apache-maven-3.9.9-bin/<hash>/`.
- This shell runs as root, so Java's `user.home` is `/root` and the wrapper's default local repo would be `/root/.m2/repository` (which does not hold the resolved artifacts). Pass the repo explicitly: `./mvnw -o -Dmaven.repo.local=/home/hatch/.m2/repository test`. On a normal machine none of this is needed.
- The default `java` in this VM is a JRE-only install, so the compiler plugin fails with "release version 17 not supported" unless the Temurin 17 JDK is used: prefix every `./mvnw` call with `JAVA_HOME=/home/hatch/tools/jdk-17.0.21+9` (and run the jar with that JDK's `java` too). On a normal machine with a JDK 17 on PATH none of this is needed.

## Status

Build-verified only, not hosted. The jar boots and answers all three endpoints in demo mode (verified Dec 1, 2026 with the curls above); no deployment to Vercel or any host has been done.
