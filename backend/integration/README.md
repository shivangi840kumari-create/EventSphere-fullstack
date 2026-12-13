Contract check that runs the **real, unmodified frontend service layer** against the running backend.
Not part of `npm test` because it needs the frontend sources and a running server.

```bash
mkdir /tmp/fe-contract && cd /tmp/fe-contract
cp -r <path>/eventsphere-frontend/src ./src
cp <path>/eventsphere-backend/integration/* .   # frontend-contract.test.ts, vitest.config.ts
mv frontend-contract.test.ts contract.test.ts
echo '{"type":"module","private":true}' > package.json && npm i axios@1 vitest@3
# backend running on :8080 and seeded (npm run seed)
npx vitest run
```
