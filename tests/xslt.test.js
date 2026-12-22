const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '../cloudapp/src/app/xslt.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS }
}).outputText;

function createEnvironment(native) {
  const scripts = [];
  class Processor {
    importStylesheet(xsl) { this.xsl = xsl; }
    transformToFragment(xml) { return xml.text + this.xsl.text; }
  }
  const context = {
    exports: {},
    require: () => 'assets/xslt-polyfill.js',
    Promise,
    DOMParser: class { parseFromString(text) { return { text }; } },
    XMLSerializer: class { serializeToString(fragment) { return fragment; } },
    document: {
      createElement: () => ({ remove() { this.removed = true; } }),
      head: { appendChild: script => scripts.push(script) }
    }
  };
  context.window = context;
  if (native) context.XSLTProcessor = Processor;
  vm.runInNewContext(compiled, context);
  return { context, scripts, Processor, transform: context.exports.transformXslt };
}

async function test() {
  const native = createEnvironment(true);
  assert.strictEqual(await native.transform('xml', 'xsl'), 'xmlxsl');
  assert.strictEqual(native.scripts.length, 0);

  const fallback = createEnvironment(false);
  const first = fallback.transform('first', 'xsl');
  const second = fallback.transform('second', 'xsl');
  assert.strictEqual(fallback.scripts.length, 1);
  fallback.context.XSLTProcessor = fallback.Processor;
  fallback.scripts[0].onload();
  assert.deepStrictEqual(await Promise.all([first, second]), ['firstxsl', 'secondxsl']);

  const retry = createEnvironment(false);
  const failed = retry.transform('xml', 'xsl');
  retry.scripts[0].onerror();
  await assert.rejects(failed, /Could not load the XSLT polyfill/);
  const next = retry.transform('xml', 'xsl');
  assert.strictEqual(retry.scripts.length, 2);
  retry.context.XSLTProcessor = retry.Processor;
  retry.scripts[1].onload();
  assert.strictEqual(await next, 'xmlxsl');
}

test().then(() => console.log('XSLT loader tests passed.'), err => {
  console.error(err);
  process.exitCode = 1;
});
