import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';

const paths = [
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

const scratchDir = 'C:\\Users\\SADIMALLA LAHARI\\.gemini\\antigravity\\scratch';
if (!fs.existsSync(scratchDir)) fs.mkdirSync(scratchDir, { recursive: true });

let browserProcess;

function startBrowser() {
  return new Promise((resolve) => {
    for (const p of paths) {
      if (!fs.existsSync(p)) continue;
      console.log('Trying browser path:', p);
      browserProcess = spawn(p, [
        '--headless',
        '--disable-gpu',
        '--remote-debugging-port=9222',
        '--remote-allow-origins=*',
        '--window-size=1280,900',
        '--no-first-run',
        '--no-default-browser-check',
        '--user-data-dir=' + process.env.TEMP + '\\browser-profile-' + Math.random()
      ]);
      browserProcess.stderr.on('data', (d) => process.stdout.write('BROWSER: ' + d));
      break;
    }
    setTimeout(resolve, 6000);
  });
}

function getDebuggingTarget() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json/list', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const list = JSON.parse(data);
          const page = list.find(t => t.type === 'page');
          if (page) resolve(page.webSocketDebuggerUrl);
          else reject(new Error('No page target'));
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

async function run() {
  await startBrowser();
  const wsUrl = await getDebuggingTarget();
  console.log('Connecting:', wsUrl);
  const ws = new WebSocket(wsUrl);
  const pending = {};
  let msgId = 1;

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      pending[id] = resolve;
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending[msg.id]) {
      pending[msg.id](msg);
      delete pending[msg.id];
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const e = msg.params.exceptionDetails;
      console.error('JS EXCEPTION:', e.text, e.exception?.description || '');
      fs.appendFileSync(scratchDir + '\\exceptions.txt', JSON.stringify(e, null, 2) + '\n---\n');
    }
    if (msg.method === 'Console.messageAdded') {
      const m = msg.params.message;
      if (m.level === 'error' || m.level === 'warning') {
        console.log(`CONSOLE [${m.level}]:`, m.text);
      }
    }
  };

  await new Promise(r => { ws.onopen = r; });

  await send('Console.enable');
  await send('Runtime.enable');
  await send('Page.enable');

  console.log('Navigating to http://localhost:5173/...');
  await send('Page.navigate', { url: 'http://localhost:5173/' });

  // Wait for page load
  await new Promise(r => setTimeout(r, 5000));

  // Take screenshot
  console.log('Taking screenshot...');
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (shot.result && shot.result.data) {
    const imgPath = scratchDir + '\\screenshot.png';
    fs.writeFileSync(imgPath, Buffer.from(shot.result.data, 'base64'));
    console.log('Screenshot saved to:', imgPath);
  } else {
    console.error('Screenshot failed:', JSON.stringify(shot));
  }

  // Grab console errors
  const errResult = await send('Runtime.evaluate', {
    expression: `
      (function() {
        var errors = window.__sakhiErrors || [];
        var onboardingDiv = document.querySelector('.fixed.inset-0.bg-\\\\[\\\\#FFFDF8\\\\]');
        var rect = onboardingDiv ? onboardingDiv.getBoundingClientRect() : null;
        var style = onboardingDiv ? window.getComputedStyle(onboardingDiv) : null;
        var innerCard = onboardingDiv ? onboardingDiv.querySelector('.bg-white') : null;
        var innerRect = innerCard ? innerCard.getBoundingClientRect() : null;
        var innerStyle = innerCard ? window.getComputedStyle(innerCard) : null;
        return JSON.stringify({
          rootChildren: document.getElementById('root') ? document.getElementById('root').children.length : -1,
          rootHTML: document.getElementById('root') ? document.getElementById('root').innerHTML.substring(0, 500) : 'NO ROOT',
          errors: errors,
          onboarding: {
            exists: !!onboardingDiv,
            rect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
            display: style ? style.display : null,
            opacity: style ? style.opacity : null,
            zIndex: style ? style.zIndex : null
          },
          innerCard: {
            exists: !!innerCard,
            rect: innerRect ? { x: innerRect.x, y: innerRect.y, width: innerRect.width, height: innerRect.height } : null,
            display: innerStyle ? innerStyle.display : null,
            opacity: innerStyle ? innerStyle.opacity : null,
            visibility: innerStyle ? innerStyle.visibility : null
          }
        });
      })()
    `
  });

  const info = JSON.parse(errResult.result?.result?.value || '{}');
  console.log('Root children count:', info.rootChildren);
  console.log('Root HTML (first 500):', info.rootHTML);
  fs.writeFileSync(scratchDir + '\\page_info.json', JSON.stringify(info, null, 2));
  fs.writeFileSync(scratchDir + '\\dom_content.txt', info.fullHTML || '');

  ws.close();
  if (browserProcess) browserProcess.kill();
  console.log('Done.');
  process.exit(0);
}

run().catch(e => {
  console.error('Fatal:', e);
  if (browserProcess) browserProcess.kill();
  process.exit(1);
});
