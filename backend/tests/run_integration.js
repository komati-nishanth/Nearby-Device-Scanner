const { start, shutdown } = require('../src/server');
const { spawn } = require('child_process');
const path = require('path');

async function run() {
  console.log('[Test Runner] Starting server...');
  await start();

  console.log('[Test Runner] Running integration tests...');
  const child = spawn(process.execPath, ['--test', path.resolve(__dirname, 'integration.test.js')], {
    stdio: 'inherit'
  });

  child.on('exit', async (code) => {
    console.log(`[Test Runner] Tests exited with code ${code}`);
    await shutdown();
    process.exit(code || 0);
  });
}

run().catch((err) => {
  console.error('[Test Runner Error]', err);
  process.exit(1);
});
