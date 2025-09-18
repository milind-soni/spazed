import * as vscode from 'vscode';

let panel: vscode.WebviewPanel | undefined;

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand('spazed.startDemo', async () => {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Spazed demo wait',
        cancellable: false
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        showFlashcardPanel(context);
      }
    );
  });

  context.subscriptions.push(disposable);
}

export function deactivate() {
  panel?.dispose();
}

function showFlashcardPanel(context: vscode.ExtensionContext) {
  if (panel) {
    panel.webview.html = getWebviewContent(panel.webview);
    panel.reveal(vscode.ViewColumn.Beside);
    return;
  }

  panel = vscode.window.createWebviewPanel(
    'spazedDemo',
    'Spazed Stream Preview',
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  panel.onDidDispose(() => {
    panel = undefined;
  }, null, context.subscriptions);

  panel.webview.html = getWebviewContent(panel.webview);
}

function getWebviewContent(webview: vscode.Webview): string {
  const nonce = getNonce();
  const sentences = [
    'Spazed is designed to use the downtime created by long-running tasks.',
    'When a wait starts, the panel nudges you with a focused learning snippet.',
    'Each snippet can morph into code examples, diagram callouts, or reminders.',
    'The flow keeps you engaged without stealing attention from the main task.',
    'Once the task wraps, the panel gracefully steps aside until the next wait.'
  ];

  const inlineStyles = [
    ':root { color-scheme: light dark; }',
    'body { font-family: var(--vscode-font-family); margin: 0; padding: clamp(16px, 5vw, 36px); background: transparent; display: flex; justify-content: center; align-items: flex-start; color: var(--vscode-editor-foreground); box-sizing: border-box; min-height: 100vh; }',
    '.window { width: min(480px, 100%); border-radius: 12px; border: 1px solid var(--vscode-editorWidget-border); background: var(--vscode-editor-background); display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; }',
    '.title-bar { height: 36px; display: flex; align-items: center; gap: 8px; padding: 0 16px; background: color-mix(in srgb, var(--vscode-editor-background) 82%, var(--vscode-editor-foreground) 18%); color: var(--vscode-descriptionForeground); letter-spacing: 0.02em; font-size: 12px; text-transform: uppercase; }',
    '.dots { display: flex; gap: 6px; margin-right: 8px; }',
    '.dot { width: 8px; height: 8px; border-radius: 50%; opacity: 0.45; }',
    '.dot.red { background: var(--vscode-errorForeground); }',
    '.dot.yellow { background: var(--vscode-editorLightBulb-foreground, #d7ba7d); }',
    '.dot.green { background: #8dc891; }',
    '.content { padding: clamp(16px, 4vw, 28px); display: flex; flex-direction: column; gap: clamp(14px, 3vw, 20px); box-sizing: border-box; }',
    '.header { font-size: clamp(16px, 1.2rem, 20px); font-weight: 600; letter-spacing: 0.01em; }',
    '.stream { display: flex; flex-direction: column; gap: clamp(8px, 2.2vw, 12px); min-height: clamp(120px, 25vh, 220px); }',
    '.sentence { margin: 0; font-size: clamp(14px, 1rem, 16px); line-height: 1.6; opacity: 0; transform: translateY(4px); transition: opacity 180ms ease, transform 180ms ease; }',
    '.sentence.visible { opacity: 1; transform: translateY(0); }',
    '.cursor { align-self: flex-start; width: clamp(0.75ch, 1ch, 1.1ch); height: 1em; background: var(--vscode-editor-foreground); animation: blink 1s steps(1, start) infinite; opacity: 0.55; border-radius: 1px; }',
    '@keyframes blink { 50% { opacity: 0.1; } }',
    '@media (max-width: 520px) { body { align-items: stretch; } .window { width: 100%; border-radius: 0; border-left: none; border-right: none; } .title-bar { justify-content: space-between; } }'
  ].join(' ');

  const scriptContent = `const sentences = ${JSON.stringify(sentences)};
const container = document.getElementById('feed');
const cursor = document.getElementById('cursor');
let index = 0;

function revealSentence(text) {
  const paragraph = document.createElement('p');
  paragraph.className = 'sentence';
  container.appendChild(paragraph);

  requestAnimationFrame(() => paragraph.classList.add('visible'));

  let current = 0;
  const typingInterval = setInterval(() => {
    paragraph.textContent = text.slice(0, current + 1);
    current += 1;

    if (current > text.length) {
      clearInterval(typingInterval);
      setTimeout(showNext, 600);
    }
  }, 26);
}

function showNext() {
  if (index >= sentences.length) {
    cursor.style.visibility = 'hidden';
    return;
  }
  revealSentence(sentences[index]);
  index += 1;
}

setTimeout(showNext, 320);
`;

  return `<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>${inlineStyles}</style>
    </head>
    <body>
      <section class="window">
        <div class="title-bar">
          <div class="dots">
            <span class="dot red"></span>
            <span class="dot yellow"></span>
            <span class="dot green"></span>
          </div>
          Spazed Preview
        </div>
        <div class="content">
          <div class="header">Streamed focus notes</div>
          <div class="stream" id="feed"></div>
          <span id="cursor" class="cursor"></span>
        </div>
      </section>
      <script nonce="${nonce}">${scriptContent}</script>
    </body>
  </html>`;
}

function getNonce(): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 16 })
    .map(() => possible.charAt(Math.floor(Math.random() * possible.length)))
    .join('');
}
